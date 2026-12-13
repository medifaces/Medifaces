export interface UnitCategory {
  category: string;
  units: string[];
}

export const HOSPITAL_UNIT_CATEGORIES: UnitCategory[] = [
  {
    category: 'Pelayanan Medis',
    units: [
      'Rawat Inap',
      'Rawat Jalan / Poli',
      'Instalasi Gawat Darurat (UGD/IGD)',
      'Intensive Care Unit (ICU)',
      'Kamar Operasi (OK)',
      'Kebidanan & Kandungan (VK)',
      'Anak / Perinatologi',
      'Hemodialisa',
    ],
  },
  {
    category: 'Penunjang Medis',
    units: [
      'Instalasi Farmasi',
      'Laboratorium Patologi & Klinik',
      'Radiologi & Imaging',
      'Instalasi Gizi Medis',
      'Rehabilitasi Medik / Fisioterapi',
      'Rekam Medis & Info Medis',
    ],
  },
  {
    category: 'Administrasi & Manajemen',
    units: [
      'Administrasi Umum & Sekretariat',
      'Keuangan & Akuntansi',
      'Manajemen Sumber Daya Manusia (MSDM)',
      'Pendaftaran & Admisi',
      'Kasir Rumah Sakit',
      'IT & SIMRS',
      'Humas & Pemasaran',
      'Pengadaan & Logistik Farmasi',
    ],
  },
  {
    category: 'Pendukung & Operasional',
    units: [
      'Keamanan (Satpam / Security)',
      'Pengelolaan Parkir',
      'Kebersihan (Cleaning Service)',
      'Driver & Ambulans',
      'Teknisi & IPSRS (Sarana Prasarana)',
      'Laundry & Linen',
      'Dapur & Logistik Gizi',
      'Koperasi Rumah Sakit',
    ],
  },
];

export const ALL_HOSPITAL_UNITS: string[] = HOSPITAL_UNIT_CATEGORIES.flatMap(cat => cat.units);

export const HOSPITAL_ROLES: string[] = [
  // Medis & Perawatan
  'Dokter Spesialis',
  'Dokter Umum',
  'Kepala Ruangan / Perawat Primer',
  'Perawat Pelaksana',
  'Bidan Pelaksana',
  // Penunjang Medis
  'Apoteker',
  'Tenaga Teknis Kefarmasian',
  'Pranata Laboratorium / Analis Lab',
  'Radiografer',
  'Nutrisionis / Dietisien',
  'Fisioterapis',
  'Perekam Medis',
  // Administrasi & Manajemen
  'Kepala Urusan MSDM',
  'Staf Administrasi Umum',
  'Staf Keuangan & Akuntansi',
  'Kasir Rumah Sakit',
  'Petugas Pendaftaran / Admisi',
  'Staf IT & SIMRS',
  'Staf Humas & Layanan Pelanggan',
  'Staf Logistik & Pengadaan',
  // Operasional & Pendukung
  'Komandan Regu Keamanan',
  'Petugas Keamanan / Satpam',
  'Petugas Parkir',
  'Cleaning Service / Pramubakti',
  'Pengemudi Ambulans / Driver',
  'Teknisi IPSRS / Elektromedik',
  'Staf Laundry & Sterilisasi Linen',
  'Juru Masak / Petugas Dapur',
  'Pengelola Koperasi',
];

export const UNIT_ROLES_MAP: Record<string, string[]> = {
  // Pelayanan Medis
  'Rawat Inap': [
    'Dokter Spesialis',
    'Dokter Umum',
    'Kepala Ruangan / Perawat Primer',
    'Perawat Pelaksana',
    'Staf Administrasi Umum',
  ],
  'Rawat Jalan / Poli': [
    'Dokter Spesialis',
    'Dokter Umum',
    'Perawat Pelaksana',
    'Petugas Pendaftaran / Admisi',
  ],
  'Instalasi Gawat Darurat (UGD/IGD)': [
    'Dokter Spesialis',
    'Dokter Umum',
    'Kepala Ruangan / Perawat Primer',
    'Perawat Pelaksana',
    'Pengemudi Ambulans / Driver',
  ],
  'Intensive Care Unit (ICU)': [
    'Dokter Spesialis',
    'Dokter Umum',
    'Kepala Ruangan / Perawat Primer',
    'Perawat Pelaksana',
  ],
  'Kamar Operasi (OK)': [
    'Dokter Spesialis',
    'Dokter Umum',
    'Kepala Ruangan / Perawat Primer',
    'Perawat Pelaksana',
    'Teknisi IPSRS / Elektromedik',
  ],
  'Kebidanan & Kandungan (VK)': [
    'Dokter Spesialis',
    'Dokter Umum',
    'Bidan Pelaksana',
    'Perawat Pelaksana',
  ],
  'Anak / Perinatologi': [
    'Dokter Spesialis',
    'Dokter Umum',
    'Perawat Pelaksana',
    'Bidan Pelaksana',
  ],
  Hemodialisa: [
    'Dokter Spesialis',
    'Dokter Umum',
    'Perawat Pelaksana',
    'Teknisi IPSRS / Elektromedik',
  ],
  // Penunjang Medis
  'Instalasi Farmasi': [
    'Apoteker',
    'Tenaga Teknis Kefarmasian',
    'Staf Logistik & Pengadaan',
  ],
  'Laboratorium Patologi & Klinik': [
    'Dokter Spesialis',
    'Pranata Laboratorium / Analis Lab',
    'Staf Administrasi Umum',
  ],
  'Radiologi & Imaging': [
    'Dokter Spesialis',
    'Radiografer',
    'Staf Administrasi Umum',
  ],
  'Instalasi Gizi Medis': [
    'Nutrisionis / Dietisien',
    'Juru Masak / Petugas Dapur',
  ],
  'Rehabilitasi Medik / Fisioterapi': [
    'Dokter Spesialis',
    'Fisioterapis',
    'Perawat Pelaksana',
  ],
  'Rekam Medis & Info Medis': [
    'Perekam Medis',
    'Staf Administrasi Umum',
    'Staf IT & SIMRS',
  ],
  // Administrasi & Manajemen
  'Administrasi Umum & Sekretariat': ['Staf Administrasi Umum'],
  'Keuangan & Akuntansi': ['Staf Keuangan & Akuntansi'],
  'Manajemen Sumber Daya Manusia (MSDM)': [
    'Kepala Urusan MSDM',
    'Staf Administrasi Umum',
  ],
  'Pendaftaran & Admisi': [
    'Petugas Pendaftaran / Admisi',
    'Staf Administrasi Umum',
  ],
  'Kasir Rumah Sakit': [
    'Kasir Rumah Sakit',
    'Staf Keuangan & Akuntansi',
  ],
  'IT & SIMRS': ['Staf IT & SIMRS'],
  'Humas & Pemasaran': ['Staf Humas & Layanan Pelanggan'],
  'Pengadaan & Logistik Farmasi': [
    'Staf Logistik & Pengadaan',
    'Apoteker',
    'Tenaga Teknis Kefarmasian',
  ],
  // Pendukung & Operasional
  'Keamanan (Satpam / Security)': [
    'Komandan Regu Keamanan',
    'Petugas Keamanan / Satpam',
  ],
  'Pengelolaan Parkir': ['Petugas Parkir'],
  'Kebersihan (Cleaning Service)': ['Cleaning Service / Pramubakti'],
  'Driver & Ambulans': ['Pengemudi Ambulans / Driver'],
  'Teknisi & IPSRS (Sarana Prasarana)': ['Teknisi IPSRS / Elektromedik'],
  'Laundry & Linen': ['Staf Laundry & Sterilisasi Linen'],
  'Dapur & Logistik Gizi': [
    'Juru Masak / Petugas Dapur',
    'Nutrisionis / Dietisien',
  ],
  'Koperasi Rumah Sakit': [
    'Pengelola Koperasi',
    'Kasir Rumah Sakit',
  ],
};

export const OTHER_OPTION = 'Lainnya (Tulis Sendiri)';

export const getRolesForUnit = (unitName: string): string[] => {
  if (!unitName) return HOSPITAL_ROLES;
  if (UNIT_ROLES_MAP[unitName]) {
    return UNIT_ROLES_MAP[unitName];
  }
  const normalized = unitName.trim().toLowerCase();
  const matchedKey = Object.keys(UNIT_ROLES_MAP).find(
    k => k.toLowerCase() === normalized || k.toLowerCase().includes(normalized) || normalized.includes(k.toLowerCase())
  );
  return matchedKey ? UNIT_ROLES_MAP[matchedKey] : HOSPITAL_ROLES;
};

export const getUnitCategory = (unitName: string): string => {
  for (const cat of HOSPITAL_UNIT_CATEGORIES) {
    if (cat.units.includes(unitName)) {
      return cat.category;
    }
  }
  return 'Lainnya / Khusus';
};
