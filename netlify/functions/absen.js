import { getDatabase, inMemoryDB, isServerlessProduction } from './utils/db.js';
import { verifyToken } from './utils/auth.js';
import { calculateHaversineDistance } from './utils/geofence.js';

function getJakartaNow() {
  const now = new Date();
  const wibTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return {
    now,
    todayStr: wibTime.toISOString().split('T')[0],
    wibHour: wibTime.getUTCHours(),
    wibMinute: wibTime.getUTCMinutes(),
  };
}

export const handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  const user = verifyToken(event);
  if (!user) {
    return { statusCode: 401, headers, body: JSON.stringify({ error: 'Sesi tidak valid.' }) };
  }

  const { isPostgres, sql, dbError } = getDatabase();
  if (!isPostgres && isServerlessProduction()) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: dbError || 'Database Neon tidak terhubung di Netlify Functions.' }) };
  }

  try {
    const { now, todayStr, wibHour, wibMinute } = getJakartaNow();

    // 1. GET STATUS ABSENSI HARI INI
    if (event.httpMethod === 'GET') {
      let record = null;
      let pengaturan = null;
      let shift = null;

      if (isPostgres) {
        const rows = await sql`
          SELECT a.id, a.user_id, a.shift_id, TO_CHAR(a.tanggal, 'YYYY-MM-DD') as tanggal,
                 a.jam_masuk, a.jam_pulang, a.status, a.jarak_meter, a.skor_wajah,
                 a.lat, a.lng, a.is_simulated_gps, a.keterangan, a.created_at,
                 s.nama_shift, s.jam_masuk as shift_masuk, s.jam_pulang as shift_pulang 
          FROM absensi a
          LEFT JOIN shifts s ON a.shift_id = s.id
          WHERE a.user_id = ${user.id} AND a.tanggal = ${todayStr}::date
          ORDER BY a.id DESC LIMIT 1
        `;
        record = rows[0] || null;

        const pRows = await sql`SELECT * FROM pengaturan ORDER BY id LIMIT 1`;
        pengaturan = pRows[0];

        const sRows = await sql`SELECT * FROM shifts ORDER BY id ASC LIMIT 1`;
        shift = sRows[0] || null;
      } else {
        record = inMemoryDB.absensi.find(a => a.user_id === user.id && a.tanggal === todayStr) || null;
        pengaturan = inMemoryDB.pengaturan;
        shift = inMemoryDB.shifts[0];
      }

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          record,
          pengaturan,
          shift,
          serverTime: new Date().toISOString(),
        }),
      };
    }

    // 2. POST ABSEN (MASUK / PULANG)
    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      const {
        tipe, // 'masuk' | 'pulang'
        lat,
        lng,
        is_simulated_gps,
        skor_wajah = 0,
        liveness_passed = false,
        foto_base64,
        shift_id = 1,
      } = body;

      // Ambil pengaturan
      let settings = null;
      if (isPostgres) {
        const pRows = await sql`SELECT * FROM pengaturan ORDER BY id LIMIT 1`;
        settings = pRows[0];
      } else {
        settings = inMemoryDB.pengaturan;
      }

      const centerLat = Number(settings?.pusat_lat ?? -6.3642);
      const centerLng = Number(settings?.pusat_lng ?? 106.8285);
      const maxRadius = Number(settings?.radius_meter ?? 100);
      const faceThreshold = Number(settings?.ambang_wajah_persen ?? 85);
      const lateTolerance = Number(settings?.toleransi_telat_menit ?? 15);
      const allowSimulation = Boolean(settings?.allow_gps_simulation ?? true);

      // Cek Simulasi GPS
      if (is_simulated_gps && !allowSimulation) {
        const reason = 'Simulasi GPS tidak diizinkan oleh sistem rumah sakit.';
        await recordAuditLog({
          user_id: user.id,
          user_nama: user.nama,
          action: `Pindai Wajah (${tipe}) Ditolak`,
          status: 'REJECTED',
          alasan: reason,
          jarak_meter: 0,
          skor_wajah,
        });
        return { statusCode: 400, headers, body: JSON.stringify({ error: reason }) };
      }

      // 1. Verifikasi Geofence (Haversine)
      if (lat === undefined || lng === undefined) {
        const reason = 'Koordinat GPS tidak terdeteksi. Aktifkan GPS pada perangkat.';
        await recordAuditLog({
          user_id: user.id,
          user_nama: user.nama,
          action: `Absen ${tipe} Gagal`,
          status: 'REJECTED',
          alasan: reason,
          jarak_meter: null,
          skor_wajah,
        });
        return { statusCode: 400, headers, body: JSON.stringify({ error: reason }) };
      }

      const distance = calculateHaversineDistance(lat, lng, centerLat, centerLng);

      if (distance > maxRadius) {
        const reason = `Di luar radius geofencing (${Math.round(distance)} m > batas ${maxRadius} m). Anda harus berada di area RS / Vokasi UI.`;
        await recordAuditLog({
          user_id: user.id,
          user_nama: user.nama,
          action: `Absen ${tipe} Ditolak (Radius)`,
          status: 'REJECTED',
          alasan: reason,
          jarak_meter: distance,
          skor_wajah,
        });
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            error: reason,
            distance,
            maxRadius,
          }),
        };
      }

      // 2. Verifikasi Liveness
      if (!liveness_passed) {
        const reason = 'Verifikasi liveness gagal (tidak ada kedipan / gerakan terdeteksi).';
        await recordAuditLog({
          user_id: user.id,
          user_nama: user.nama,
          action: `Absen ${tipe} Ditolak (Liveness)`,
          status: 'REJECTED',
          alasan: reason,
          jarak_meter: distance,
          skor_wajah,
        });
        return { statusCode: 400, headers, body: JSON.stringify({ error: reason }) };
      }

      // 3. Verifikasi Skor Wajah
      if (skor_wajah < faceThreshold) {
        const reason = `Kemiripan wajah tidak mencukupi (${Math.round(skor_wajah)}% < ambang ${faceThreshold}%).`;
        await recordAuditLog({
          user_id: user.id,
          user_nama: user.nama,
          action: `Absen ${tipe} Ditolak (Wajah)`,
          status: 'REJECTED',
          alasan: reason,
          jarak_meter: distance,
          skor_wajah,
        });
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({
            error: reason,
            skor_wajah,
            faceThreshold,
          }),
        };
      }

      // Cek Shift & Status Keterlambatan (menggunakan jam WIB Asia/Jakarta)
      let shiftObj = inMemoryDB.shifts.find(s => s.id === Number(shift_id)) || inMemoryDB.shifts[0];
      let resolvedShiftId = Number(shift_id) || 1;
      if (isPostgres) {
        const sRows = await sql`SELECT * FROM shifts WHERE id = ${resolvedShiftId} LIMIT 1`;
        if (sRows[0]) {
          shiftObj = sRows[0];
          resolvedShiftId = sRows[0].id;
        } else {
          const fallbackShift = await sql`SELECT * FROM shifts ORDER BY id ASC LIMIT 1`;
          if (fallbackShift[0]) {
            shiftObj = fallbackShift[0];
            resolvedShiftId = fallbackShift[0].id;
          } else {
            resolvedShiftId = null;
          }
        }
      }

      const [shiftHour, shiftMin] = String(shiftObj?.jam_masuk || '08:00').split(':').map(Number);
      const nowMinutes = wibHour * 60 + wibMinute;
      const shiftMinutes = shiftHour * 60 + shiftMin;
      const diffMinutes = nowMinutes - shiftMinutes;
      const isLate = diffMinutes > lateTolerance;
      const statusAbsen = isLate ? 'Telat' : 'Hadir';
      const keteranganText = isLate ? `Terlambat ${diffMinutes} menit` : 'Tepat waktu';

      // Simpan data absensi
      let resultRecord = null;
      if (tipe === 'masuk') {
        if (isPostgres) {
          const existingRows = await sql`
            SELECT id, user_id, shift_id, TO_CHAR(tanggal, 'YYYY-MM-DD') as tanggal,
                   jam_masuk, jam_pulang, status, jarak_meter, skor_wajah,
                   lat, lng, is_simulated_gps, keterangan, created_at
            FROM absensi
            WHERE user_id = ${user.id} AND tanggal = ${todayStr}::date
            ORDER BY id DESC LIMIT 1
          `;

          if (existingRows[0] && existingRows[0].jam_masuk) {
            resultRecord = existingRows[0];
          } else if (existingRows[0]) {
            const updated = await sql`
              UPDATE absensi
              SET shift_id = ${resolvedShiftId},
                  jam_masuk = NOW(),
                  status = ${statusAbsen},
                  jarak_meter = ${distance},
                  skor_wajah = ${skor_wajah},
                  foto_masuk = ${foto_base64 || ''},
                  lat = ${lat},
                  lng = ${lng},
                  is_simulated_gps = ${!!is_simulated_gps},
                  keterangan = ${keteranganText}
              WHERE id = ${existingRows[0].id}
              RETURNING id, user_id, shift_id, TO_CHAR(tanggal, 'YYYY-MM-DD') as tanggal,
                        jam_masuk, jam_pulang, status, jarak_meter, skor_wajah,
                        lat, lng, is_simulated_gps, keterangan, created_at
            `;
            resultRecord = updated[0];
          } else {
            const inserted = await sql`
              INSERT INTO absensi (
                user_id, shift_id, tanggal, jam_masuk, status, jarak_meter, skor_wajah, 
                foto_masuk, lat, lng, is_simulated_gps, keterangan
              ) VALUES (
                ${user.id}, ${resolvedShiftId}, ${todayStr}::date, NOW(), ${statusAbsen}, ${distance}, 
                ${skor_wajah}, ${foto_base64 || ''}, ${lat}, ${lng}, ${!!is_simulated_gps}, 
                ${keteranganText}
              )
              RETURNING id, user_id, shift_id, TO_CHAR(tanggal, 'YYYY-MM-DD') as tanggal,
                        jam_masuk, jam_pulang, status, jarak_meter, skor_wajah,
                        lat, lng, is_simulated_gps, keterangan, created_at
            `;
            resultRecord = inserted[0];
          }
        } else {
          // Cari record hari ini atau buat baru
          let existing = inMemoryDB.absensi.find(a => a.user_id === user.id && a.tanggal === todayStr);
          if (existing) {
            existing.jam_masuk = now.toISOString();
            existing.status = statusAbsen;
            existing.jarak_meter = distance;
            existing.skor_wajah = skor_wajah;
            existing.foto_masuk = foto_base64 || existing.foto_masuk;
            existing.lat = lat;
            existing.lng = lng;
            existing.is_simulated_gps = !!is_simulated_gps;
            existing.keterangan = keteranganText;
            resultRecord = existing;
          } else {
            resultRecord = {
              id: inMemoryDB.absensi.length + 1,
              user_id: user.id,
              shift_id: Number(shift_id),
              tanggal: todayStr,
              jam_masuk: now.toISOString(),
              jam_pulang: null,
              status: statusAbsen,
              jarak_meter: distance,
              skor_wajah: skor_wajah,
              foto_masuk: foto_base64 || '',
              foto_pulang: null,
              lat,
              lng,
              is_simulated_gps: !!is_simulated_gps,
              keterangan: keteranganText,
              created_at: now.toISOString(),
            };
            inMemoryDB.absensi.push(resultRecord);
          }
        }
      } else {
        // Pulang
        if (isPostgres) {
          const updated = await sql`
            UPDATE absensi 
            SET jam_pulang = NOW(), foto_pulang = ${foto_base64 || ''}
            WHERE user_id = ${user.id} AND tanggal = ${todayStr}::date
            RETURNING id, user_id, shift_id, TO_CHAR(tanggal, 'YYYY-MM-DD') as tanggal,
                      jam_masuk, jam_pulang, status, jarak_meter, skor_wajah,
                      lat, lng, is_simulated_gps, keterangan, created_at
          `;
          if (updated[0]) {
            resultRecord = updated[0];
          } else {
            const inserted = await sql`
              INSERT INTO absensi (
                user_id, shift_id, tanggal, jam_masuk, jam_pulang, status, jarak_meter, skor_wajah,
                foto_pulang, lat, lng, is_simulated_gps, keterangan
              ) VALUES (
                ${user.id}, ${resolvedShiftId}, ${todayStr}::date, NOW(), NOW(), 'Hadir', ${distance},
                ${skor_wajah}, ${foto_base64 || ''}, ${lat}, ${lng}, ${!!is_simulated_gps}, 'Absen pulang tercatat'
              )
              RETURNING id, user_id, shift_id, TO_CHAR(tanggal, 'YYYY-MM-DD') as tanggal,
                        jam_masuk, jam_pulang, status, jarak_meter, skor_wajah,
                        lat, lng, is_simulated_gps, keterangan, created_at
            `;
            resultRecord = inserted[0];
          }
        } else {
          let existing = inMemoryDB.absensi.find(a => a.user_id === user.id && a.tanggal === todayStr);
          if (!existing) {
            existing = {
              id: inMemoryDB.absensi.length + 1,
              user_id: user.id,
              shift_id: Number(shift_id),
              tanggal: todayStr,
              jam_masuk: now.toISOString(),
              jam_pulang: now.toISOString(),
              status: 'Hadir',
              jarak_meter: distance,
              skor_wajah: skor_wajah,
              foto_masuk: '',
              foto_pulang: foto_base64 || '',
              lat,
              lng,
              is_simulated_gps: !!is_simulated_gps,
              keterangan: 'Absen pulang selesai',
              created_at: now.toISOString(),
            };
            inMemoryDB.absensi.push(existing);
          } else {
            existing.jam_pulang = now.toISOString();
            existing.foto_pulang = foto_base64 || existing.foto_pulang;
          }
          resultRecord = existing;
        }
      }

      // Catat audit log sukses
      await recordAuditLog({
        user_id: user.id,
        user_nama: user.nama,
        action: `Absen ${tipe === 'masuk' ? 'Masuk' : 'Pulang'}`,
        status: 'SUCCESS',
        alasan: `Verifikasi wajah ${Math.round(skor_wajah)}% & Geofencing ${Math.round(distance)}m valid (${statusAbsen})`,
        jarak_meter: distance,
        skor_wajah,
      });

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          message: `Absen ${tipe} berhasil!`,
          record: resultRecord,
        }),
      };
    }

    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Metode tidak didukung.' }) };
  } catch (err) {
    console.error('Absen function error:', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Terjadi kesalahan sistem: ' + err.message }),
    };
  }

  async function recordAuditLog(logData) {
    try {
      const jarakVal =
        logData.jarak_meter !== null && logData.jarak_meter !== undefined
          ? Number(logData.jarak_meter)
          : null;
      const skorVal =
        logData.skor_wajah !== null && logData.skor_wajah !== undefined
          ? Number(logData.skor_wajah)
          : null;

      if (isPostgres) {
        await sql`
          INSERT INTO audit_log (user_id, action, status, alasan, jarak_meter, skor_wajah)
          VALUES (${logData.user_id}, ${logData.action}, ${logData.status}, ${logData.alasan}, ${jarakVal}, ${skorVal})
        `;
      } else {
        inMemoryDB.audit_log.unshift({
          id: inMemoryDB.audit_log.length + 1,
          ...logData,
          created_at: new Date().toISOString(),
        });
      }
    } catch (e) {
      console.warn('Failed recording audit log:', e);
    }
  }
};
