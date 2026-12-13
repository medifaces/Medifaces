import { getDatabase, inMemoryDB, isServerlessProduction } from './utils/db.js';
import { verifyToken } from './utils/auth.js';

function getJakartaTodayStr() {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().split('T')[0];
}

function getCurrentWeekDaysWIB() {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const dayOfWeek = wib.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(wib);
  monday.setUTCDate(wib.getUTCDate() + diffToMonday);

  const labels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  return labels.map((label, idx) => {
    const d = new Date(monday);
    d.setUTCDate(monday.getUTCDate() + idx);
    return {
      day: label,
      dateStr: d.toISOString().split('T')[0],
      isFriday: idx === 4,
    };
  });
}

function normalizeDateStr(val) {
  if (!val) return '';
  if (val instanceof Date) {
    const wib = new Date(val.getTime() + 7 * 60 * 60 * 1000);
    return wib.toISOString().slice(0, 10);
  }
  return String(val).slice(0, 10);
}

export const handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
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
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: dbError || 'Database Neon tidak terhubung di Netlify Functions.' }),
    };
  }

  try {
    const params = event.queryStringParameters || {};
    const unitFilter = params.unit || '';
    const statusFilter = params.status || '';
    const startDate = params.start_date || '';
    const endDate = params.end_date || '';
    const monthFilter = params.month || ''; // 'YYYY-MM' atau 'all'
    const includePhotos = params.include_photos === '1';

    // 1. GET RIWAYAT & LAPORAN & DASHBOARD
    if (event.httpMethod === 'GET') {
      let allRecords = [];
      let allStaff = [];
      let pendingIzin = [];

      if (isPostgres) {
        if (user.role === 'sdm') {
          if (includePhotos) {
            allRecords = await sql`
              SELECT a.id, a.user_id, a.shift_id,
                     TO_CHAR(a.tanggal, 'YYYY-MM-DD') as tanggal,
                     a.jam_masuk, a.jam_pulang, a.status, a.jarak_meter, a.skor_wajah,
                     a.foto_masuk, a.foto_pulang,
                     a.lat, a.lng, a.is_simulated_gps, a.keterangan, a.created_at,
                     u.nama as user_nama, u.nip as user_nip, u.unit as user_unit, s.nama_shift
              FROM absensi a
              JOIN users u ON a.user_id = u.id
              LEFT JOIN shifts s ON a.shift_id = s.id
              ORDER BY a.tanggal DESC, a.id DESC
            `;
          } else {
            allRecords = await sql`
              SELECT a.id, a.user_id, a.shift_id,
                     TO_CHAR(a.tanggal, 'YYYY-MM-DD') as tanggal,
                     a.jam_masuk, a.jam_pulang, a.status, a.jarak_meter, a.skor_wajah,
                     a.lat, a.lng, a.is_simulated_gps, a.keterangan, a.created_at,
                     u.nama as user_nama, u.nip as user_nip, u.unit as user_unit, s.nama_shift
              FROM absensi a
              JOIN users u ON a.user_id = u.id
              LEFT JOIN shifts s ON a.shift_id = s.id
              ORDER BY a.tanggal DESC, a.id DESC
            `;
          }

          allStaff = await sql`
            SELECT id, nip, nama, unit, jabatan, face_descriptor, is_active
            FROM users
            WHERE role = 'karyawan' AND is_active = TRUE
          `;

          pendingIzin = await sql`
            SELECT p.id, p.user_id, p.jenis, p.keterangan, p.status,
                   TO_CHAR(p.tanggal_mulai, 'YYYY-MM-DD') as tanggal_mulai,
                   TO_CHAR(p.tanggal_selesai, 'YYYY-MM-DD') as tanggal_selesai,
                   u.nama as user_nama, u.unit as user_unit, u.nip as user_nip
            FROM pengajuan_izin p
            JOIN users u ON p.user_id = u.id
            WHERE p.status = 'Menunggu'
            ORDER BY p.id DESC
            LIMIT 10
          `;
        } else {
          allRecords = await sql`
            SELECT a.id, a.user_id, a.shift_id,
                   TO_CHAR(a.tanggal, 'YYYY-MM-DD') as tanggal,
                   a.jam_masuk, a.jam_pulang, a.status, a.jarak_meter, a.skor_wajah,
                   a.lat, a.lng, a.is_simulated_gps, a.keterangan, a.created_at,
                   u.nama as user_nama, u.nip as user_nip, u.unit as user_unit, s.nama_shift
            FROM absensi a
            JOIN users u ON a.user_id = u.id
            LEFT JOIN shifts s ON a.shift_id = s.id
            WHERE a.user_id = ${user.id}
            ORDER BY a.tanggal DESC, a.id DESC
          `;
        }
      } else {
        const source = user.role === 'sdm'
          ? inMemoryDB.absensi
          : inMemoryDB.absensi.filter(a => a.user_id === user.id);

        allRecords = source.map(a => {
          const u = inMemoryDB.users.find(usr => usr.id === a.user_id);
          const s = inMemoryDB.shifts.find(sh => sh.id === a.shift_id);
          return {
            ...a,
            tanggal: normalizeDateStr(a.tanggal),
            user_nama: u?.nama,
            user_nip: u?.nip,
            user_unit: u?.unit,
            nama_shift: s?.nama_shift,
          };
        }).reverse();

        if (user.role === 'sdm') {
          allStaff = inMemoryDB.users.filter(u => u.role === 'karyawan' && u.is_active !== false);
          pendingIzin = inMemoryDB.pengajuan_izin
            .filter(p => p.status === 'Menunggu')
            .map(p => {
              const u = inMemoryDB.users.find(usr => usr.id === p.user_id);
              return { ...p, user_nama: u?.nama, user_unit: u?.unit, user_nip: u?.nip };
            });
        }
      }

      // Normalize tanggal strings cleanly
      allRecords = allRecords.map(r => ({
        ...r,
        tanggal: normalizeDateStr(r.tanggal),
      }));

      // Apply filters to create filtered records
      let records = [...allRecords];
      if (unitFilter && unitFilter !== 'Semua Unit') {
        const uLower = unitFilter.toLowerCase();
        records = records.filter(r => {
          const rUnit = (r.user_unit || '').toLowerCase();
          return rUnit === uLower || rUnit.includes(uLower);
        });
      }
      if (statusFilter && statusFilter !== 'Semua Status') {
        records = records.filter(r => r.status === statusFilter);
      }
      if (monthFilter && monthFilter !== 'all') {
        records = records.filter(r => r.tanggal && r.tanggal.startsWith(monthFilter));
      }
      if (startDate) {
        records = records.filter(r => r.tanggal >= startDate);
      }
      if (endDate) {
        records = records.filter(r => r.tanggal <= endDate);
      }

      // Hitung ringkasan dari records hasil filter (tanpa angka dummy)
      const totalRecords = records.length;
      const countHadir = records.filter(r => r.status === 'Hadir').length;
      const countTelat = records.filter(r => r.status === 'Telat').length;
      const countSakit = records.filter(r => r.status === 'Sakit').length;
      const countIzin = records.filter(r => r.status === 'Izin').length;

      // Hitung rekap per unit dari allStaff DB
      const unitGroups = {};
      allStaff.forEach(staf => {
        const uName = staf.unit || 'Lainnya';
        if (!unitGroups[uName]) {
          unitGroups[uName] = { unit: uName, totalPegawai: 0, hadir: 0, telat: 0, sakit: 0, izin: 0 };
        }
        unitGroups[uName].totalPegawai += 1;
      });

      records.forEach(r => {
        const uName = r.user_unit || 'Lainnya';
        if (!unitGroups[uName]) {
          unitGroups[uName] = { unit: uName, totalPegawai: 0, hadir: 0, telat: 0, sakit: 0, izin: 0 };
        }
        if (r.status === 'Hadir') unitGroups[uName].hadir += 1;
        else if (r.status === 'Telat') unitGroups[uName].telat += 1;
        else if (r.status === 'Sakit') unitGroups[uName].sakit += 1;
        else if (r.status === 'Izin') unitGroups[uName].izin += 1;
      });

      const rekapUnit = Object.values(unitGroups).map(u => {
        const checkedTotal = u.hadir + u.telat;
        const pct = checkedTotal > 0 ? Math.round((u.hadir / checkedTotal) * 100) : 0;
        return {
          unit: u.unit,
          total: u.totalPegawai,
          hadir: u.hadir,
          telat: u.telat,
          sakit: u.sakit,
          izin: u.izin,
          pct,
          persentase: pct,
        };
      });

      // Dashboard metrics khusus MSDM (data asli hari ini & minggu ini)
      let dashboard = null;
      if (user.role === 'sdm') {
        const todayStr = getJakartaTodayStr();
        const todayRecords = allRecords.filter(r => r.tanggal === todayStr);
        const presentUserIds = new Set(
          todayRecords
            .filter(r => r.status === 'Hadir' || r.status === 'Telat')
            .map(r => r.user_id)
        );
        const totalPegawai = allStaff.length;
        const sudahAbsen = presentUserIds.size;
        const belumAbsen = Math.max(0, totalPegawai - sudahAbsen);
        const terlambatHariIni = todayRecords.filter(r => r.status === 'Telat');
        const unEnrolledCount = allStaff.filter(u => !u.face_descriptor).length;

        const weekDays = getCurrentWeekDaysWIB();
        const weeklyTrend = weekDays.map(wd => {
          const dayRecs = allRecords.filter(
            r => r.tanggal === wd.dateStr && (r.status === 'Hadir' || r.status === 'Telat')
          );
          const uniquePresent = new Set(dayRecs.map(r => r.user_id)).size;
          const rate = totalPegawai > 0 ? Math.min(100, Math.round((uniquePresent / totalPegawai) * 100)) : 0;
          return {
            day: wd.day,
            dateStr: wd.dateStr,
            rate,
            presentCount: uniquePresent,
            isFriday: wd.isFriday,
          };
        });

        dashboard = {
          todayStr,
          totalPegawai,
          sudahAbsen,
          belumAbsen,
          terlambat: terlambatHariIni.length,
          sakitHariIni: todayRecords.filter(r => r.status === 'Sakit').length,
          izinHariIni: todayRecords.filter(r => r.status === 'Izin').length,
          latestToday: todayRecords.slice(0, 8),
          weeklyTrend,
          lateToday: terlambatHariIni.slice(0, 5),
          pendingIzin: pendingIzin.slice(0, 5),
          unEnrolledCount,
        };
      }

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          records,
          summary: {
            total: totalRecords,
            hadir: countHadir,
            telat: countTelat,
            sakit: countSakit,
            izin: countIzin,
            hadir_pct: totalRecords > 0 ? Math.round((countHadir / totalRecords) * 100) : 0,
            telat_pct: totalRecords > 0 ? Math.round((countTelat / totalRecords) * 100) : 0,
            sakit_pct: totalRecords > 0 ? Math.round((countSakit / totalRecords) * 100) : 0,
            izin_pct: totalRecords > 0 ? Math.round((countIzin / totalRecords) * 100) : 0,
          },
          rekapUnit,
          dashboard,
        }),
      };
    }

    // 2. PUT: KOREKSI MANUAL ATAU HAPUS FOTO ABSENSI OLEH MSDM
    if (event.httpMethod === 'PUT') {
      if (user.role !== 'sdm') {
        return { statusCode: 403, headers, body: JSON.stringify({ error: 'Akses ditolak: Hanya MSDM yang dapat mengubah data absensi.' }) };
      }

      const body = JSON.parse(event.body || '{}');
      const { id, action, target = 'all', status, keterangan } = body;

      if (!id) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'ID absensi wajib diisi.' }) };
      }

      if (action === 'delete_photo') {
        if (isPostgres) {
          if (target === 'masuk') {
            await sql`UPDATE absensi SET foto_masuk = NULL WHERE id = ${id}`;
          } else if (target === 'pulang') {
            await sql`UPDATE absensi SET foto_pulang = NULL WHERE id = ${id}`;
          } else {
            await sql`UPDATE absensi SET foto_masuk = NULL, foto_pulang = NULL WHERE id = ${id}`;
          }

          await sql`
            INSERT INTO audit_log (user_id, action, status, alasan)
            VALUES (${user.id}, 'Hapus Foto Absensi', 'SUCCESS', ${'Foto bukti absensi ID ' + id + ' (' + target + ') dihapus oleh Admin MSDM tanpa menghapus log absensi.'})
          `;
        } else {
          const item = inMemoryDB.absensi.find(a => a.id === Number(id));
          if (item) {
            if (target === 'masuk') item.foto_masuk = null;
            else if (target === 'pulang') item.foto_pulang = null;
            else {
              item.foto_masuk = null;
              item.foto_pulang = null;
            }
          }
        }

        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({ success: true, message: 'Foto bukti absensi berhasil dihapus.' }),
        };
      }

      if (!status) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'ID dan Status wajib diisi.' }) };
      }

      if (isPostgres) {
        await sql`
          UPDATE absensi 
          SET status = ${status}, keterangan = ${keterangan || 'Koreksi manual oleh MSDM'}
          WHERE id = ${id}
        `;
      } else {
        const item = inMemoryDB.absensi.find(a => a.id === Number(id));
        if (item) {
          item.status = status;
          item.keterangan = keterangan || 'Koreksi manual oleh MSDM';
        }
      }

      return { statusCode: 200, headers, body: JSON.stringify({ success: true, message: 'Data absensi berhasil dikoreksi.' }) };
    }

    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Metode tidak didukung.' }) };
  } catch (err) {
    console.error('Laporan error:', err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
