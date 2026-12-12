import { neon } from '@neondatabase/serverless';

function normalizeDatabaseUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let cleaned = raw.trim();
  if (cleaned.toLowerCase().startsWith('psql ')) {
    cleaned = cleaned.slice(5).trim();
  }
  if (
    (cleaned.startsWith("'") && cleaned.endsWith("'")) ||
    (cleaned.startsWith('"') && cleaned.endsWith('"'))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

// In-Memory fallback store ONLY for local non-Netlify offline usage (tanpa data dummy pegawai/absensi)
const inMemoryDB = {
  pengaturan: {
    id: 1,
    nama_instansi: 'Fakultas Vokasi UI, Depok',
    pusat_lat: -6.3642,
    pusat_lng: 106.8285,
    radius_meter: 100,
    toleransi_telat_menit: 15,
    ambang_wajah_persen: 85,
    allow_gps_simulation: process.env.ALLOW_GPS_SIMULATION === 'true',
    updated_at: new Date().toISOString(),
  },
  shifts: [
    { id: 1, nama_shift: 'Shift Pagi', jam_masuk: '08:00', jam_pulang: '14:00', deskripsi: 'Pelayanan Pagi', is_active: true },
    { id: 2, nama_shift: '5 Hari Kerja', jam_masuk: '07:30', jam_pulang: '16:00', deskripsi: 'Staf Administrasi & Manajemen', is_active: true },
    { id: 3, nama_shift: 'Shift Siang', jam_masuk: '14:00', jam_pulang: '20:00', deskripsi: 'Pelayanan Siang', is_active: true },
    { id: 4, nama_shift: 'Shift Malam', jam_masuk: '20:00', jam_pulang: '08:00', deskripsi: 'Pelayanan Malam & UGD', is_active: true },
    { id: 5, nama_shift: '6 Hari Kerja', jam_masuk: '08:00', jam_pulang: '14:30', deskripsi: 'Staf Penunjang Medis', is_active: true },
    { id: 6, nama_shift: 'Koperasi - Sore', jam_masuk: '13:00', jam_pulang: '19:00', deskripsi: 'Staf Koperasi RS', is_active: true },
    { id: 7, nama_shift: 'Driver Pagi', jam_masuk: '06:00', jam_pulang: '14:00', deskripsi: 'Ambulans & Operasional Pagi', is_active: true },
    { id: 8, nama_shift: 'Driver Siang', jam_masuk: '14:00', jam_pulang: '22:00', deskripsi: 'Ambulans & Operasional Siang', is_active: true },
    { id: 9, nama_shift: 'Driver Subuh', jam_masuk: '03:00', jam_pulang: '11:00', deskripsi: 'Siaga Ambulans Dini Hari', is_active: true },
  ],
  users: [],
  jadwal: [],
  absensi: [],
  pengajuan_izin: [],
  audit_log: [],
};

export function getDatabase() {
  const dbUrl = normalizeDatabaseUrl(process.env.DATABASE_URL);
  const isValidPostgresUrl = dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://');

  if (isValidPostgresUrl) {
    try {
      const sql = neon(dbUrl);
      return { isPostgres: true, sql, memory: inMemoryDB, dbError: null };
    } catch (e) {
      console.error('Neon connection initialization failed:', e);
      return {
        isPostgres: false,
        sql: null,
        memory: inMemoryDB,
        dbError: 'Gagal menginisialisasi koneksi Neon PostgreSQL.',
      };
    }
  }

  return {
    isPostgres: false,
    sql: null,
    memory: inMemoryDB,
    dbError: dbUrl
      ? 'Format DATABASE_URL tidak valid (harus diawali postgresql:// atau postgres://).'
      : 'Environment variable DATABASE_URL belum terbaca oleh Netlify Functions.',
  };
}

export function isServerlessProduction() {
  return Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.CONTEXT);
}

export { inMemoryDB };
