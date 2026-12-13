import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { MedicalLogo } from '../common/MedicalLogo';
import { ECGLine } from '../common/ECGLine';
import { ShieldCheck, ArrowRight, CheckCircle2, UserPlus, ArrowLeft } from 'lucide-react';
import { HOSPITAL_UNIT_CATEGORIES, OTHER_OPTION, getRolesForUnit } from '../../constants/hospitalData';

export const LoginScreen: React.FC = () => {
  const { login } = useAuth();
  const [roleMode, setRoleMode] = useState<'karyawan' | 'sdm'>('karyawan');
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Login State
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Self-Registration State
  const [regNama, setRegNama] = useState('');
  const [regNip, setRegNip] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const initialUnit = HOSPITAL_UNIT_CATEGORIES[0].units[0];
  const [regUnit, setRegUnit] = useState(initialUnit);
  const [regCustomUnit, setRegCustomUnit] = useState('');
  const [regJabatan, setRegJabatan] = useState(getRolesForUnit(initialUnit)[0]);
  const [regCustomJabatan, setRegCustomJabatan] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  const handleToggleMode = (mode: 'karyawan' | 'sdm') => {
    setRoleMode(mode);
    setIsRegisterMode(false);
    setError('');
    setSuccessMsg('');
    setIdentifier('');
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      await login(identifier, password, roleMode);
    } catch (err: any) {
      setError(err.message || 'Login gagal. Periksa kembali data login Anda.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanNama = regNama.trim();
    const cleanNip = regNip.trim();
    const cleanEmail = regEmail.trim().toLowerCase();
    const finalUnit = regUnit === OTHER_OPTION ? regCustomUnit.trim() : regUnit;
    const finalJabatan = regJabatan === OTHER_OPTION ? regCustomJabatan.trim() : regJabatan;

    if (!cleanNama) {
      setError('Nama lengkap wajib diisi.');
      return;
    }
    if (!cleanNip) {
      setError('NIP pegawai wajib diisi.');
      return;
    }
    if (!cleanEmail) {
      setError('Email wajib diisi.');
      return;
    }
    if (!finalUnit) {
      setError('Unit kerja wajib diisi.');
      return;
    }
    if (!finalJabatan) {
      setError('Jabatan wajib diisi.');
      return;
    }
    if (regPassword.length < 8) {
      setError('Kata sandi minimal 8 karakter.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      await api.register({
        nama: cleanNama,
        nip: cleanNip,
        email: cleanEmail,
        unit: finalUnit,
        jabatan: finalJabatan,
        password: regPassword,
      });

      setIsRegisterMode(false);
      setIdentifier(cleanEmail);
      setPassword('');
      setRegNama('');
      setRegNip('');
      setRegEmail('');
      setRegPassword('');
      setRegConfirmPassword('');
      setSuccessMsg('Pendaftaran akun berhasil! Silakan masuk menggunakan email dan kata sandi Anda.');
    } catch (err: any) {
      setError(err.message || 'Pendaftaran gagal. Silakan periksa kembali data Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#DCEDF8] flex flex-col justify-between items-center p-5 selection:bg-[#BFE0F5]">
      <div className="w-full max-w-[390px] mx-auto flex flex-col pt-3 pb-24">
        {/* Logo Kotak Biru Berisi Palang Medis Putih */}
        <div className="mb-6">
          <MedicalLogo size="md" />
        </div>

        {/* Kartu Hero Biru */}
        <div className="bg-[#1479BD] rounded-[28px] p-[22px] text-white shadow-lg mb-3 relative overflow-hidden">
          <div className="relative z-10">
            <span className="text-[11px] font-bold tracking-widest uppercase bg-white/20 px-3 py-1 rounded-full text-white">
              Hospital Attendance System
            </span>
            <h1 className="text-[34px] font-extrabold leading-[1.1] mt-3 tracking-tight">
              {isRegisterMode
                ? 'Daftar Pegawai.'
                : roleMode === 'sdm'
                ? 'Portal MSDM.'
                : 'Selamat bertugas.'}
            </h1>
            <p className="text-[#BFE0F5] text-xs font-medium mt-1.5">
              {isRegisterMode
                ? 'Buat akun pegawai baru untuk mulai mencatat kehadiran.'
                : roleMode === 'sdm'
                ? 'Kelola presensi, jadwal shift, dan laporan staf medis.'
                : 'Presensi presisi berbasis pengenalan wajah & geofencing.'}
            </p>
          </div>

          {/* Garis Detak Jantung (ECG) Berujung Titik Amber */}
          <div className="mt-4 pt-1">
            <ECGLine />
          </div>
        </div>

        {/* Kartu Putih Login / Registrasi */}
        <div className="bg-white rounded-[22px] p-5 shadow-sm border border-[#BFE0F5]">
          {!isRegisterMode ? (
            <>
              {/* Toggle Pegawai | MSDM */}
              <div className="grid grid-cols-2 p-1 bg-[#DCEDF8] rounded-[16px] mb-5">
                <button
                  type="button"
                  onClick={() => handleToggleMode('karyawan')}
                  className={`h-[42px] rounded-[12px] text-xs font-bold transition flex items-center justify-center ${
                    roleMode === 'karyawan'
                      ? 'bg-[#1479BD] text-white shadow-sm'
                      : 'text-[#2F6A94] hover:text-[#0F2E4C]'
                  }`}
                >
                  Pegawai
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleMode('sdm')}
                  className={`h-[42px] rounded-[12px] text-xs font-bold transition flex items-center justify-center ${
                    roleMode === 'sdm'
                      ? 'bg-[#1479BD] text-white shadow-sm'
                      : 'text-[#2F6A94] hover:text-[#0F2E4C]'
                  }`}
                >
                  Portal MSDM
                </button>
              </div>

              {successMsg && (
                <div className="mb-4 bg-blue-50 border border-[#1479BD]/30 text-[#1479BD] p-3 rounded-[14px] text-xs font-semibold flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {error && (
                <div className="mb-4 bg-red-50 border border-[#D14343]/30 text-[#D14343] p-3 rounded-[14px] text-xs font-semibold flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D14343] mt-1.5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[12px] font-bold text-[#2F6A94] uppercase tracking-wider mb-1.5">
                    {roleMode === 'sdm' ? 'Email Kantor' : 'Email / NIP'}
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={e => setIdentifier(e.target.value)}
                    placeholder={roleMode === 'sdm' ? 'Email admin terdaftar' : 'NIP atau email terdaftar'}
                    className="w-full h-[48px] px-4 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] placeholder-[#2F6A94]/60 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#2F6A94] uppercase tracking-wider mb-1.5">
                    Kata Sandi
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full h-[48px] px-4 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] placeholder-[#2F6A94]/60 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
                  />
                </div>

                {/* Tombol Utama Bentuk Pil */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[54px] rounded-full bg-[#1479BD] text-white font-extrabold text-[16px] tracking-wide shadow-md hover:bg-[#10659e] transition flex items-center justify-center gap-2 mt-5 disabled:opacity-50"
                >
                  {loading ? (
                    'Memverifikasi...'
                  ) : (
                    <>
                      <span>{roleMode === 'sdm' ? 'Masuk ke dashboard' : 'Masuk sekarang'}</span>
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              </form>

              {/* Tombol Registrasi Mandiri Pegawai */}
              {roleMode === 'karyawan' && (
                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegisterMode(true);
                      setError('');
                      setSuccessMsg('');
                    }}
                    className="min-h-[44px] w-full rounded-full border border-[#BFE0F5] bg-[#DCEDF8]/40 text-[#1479BD] font-bold text-xs hover:bg-[#DCEDF8] transition inline-flex items-center justify-center gap-1.5"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Belum punya akun? Daftarkan diri</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            /* FORM REGISTRASI MANDIRI PEGAWAI */
            <>
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#DCEDF8]">
                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterMode(false);
                    setError('');
                  }}
                  className="min-h-[44px] px-3 rounded-full bg-[#DCEDF8] text-[#0F2E4C] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#BFE0F5] transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Kembali</span>
                </button>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#2F6A94]">
                  Registrasi Pegawai
                </span>
              </div>

              {error && (
                <div className="mb-4 bg-red-50 border border-[#D14343]/30 text-[#D14343] p-3 rounded-[14px] text-xs font-semibold flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D14343] mt-1.5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-[12px] font-bold text-[#2F6A94] uppercase tracking-wider mb-1">
                    Nama Lengkap & Gelar *
                  </label>
                  <input
                    type="text"
                    required
                    value={regNama}
                    onChange={e => setRegNama(e.target.value)}
                    placeholder="Contoh: dr. Budi Santoso, Sp.PD"
                    className="w-full h-[48px] px-4 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] placeholder-[#2F6A94]/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#2F6A94] uppercase tracking-wider mb-1">
                    NIP Pegawai *
                  </label>
                  <input
                    type="text"
                    required
                    value={regNip}
                    onChange={e => setRegNip(e.target.value)}
                    placeholder="Nomor Induk Pegawai resmi"
                    className="w-full h-[48px] px-4 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] placeholder-[#2F6A94]/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#2F6A94] uppercase tracking-wider mb-1">
                    Email Pegawai *
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={e => setRegEmail(e.target.value)}
                    placeholder="nama@rumahsakit.com"
                    className="w-full h-[48px] px-4 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] placeholder-[#2F6A94]/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#2F6A94] uppercase tracking-wider mb-1">
                    Instalasi / Unit Kerja *
                  </label>
                  <select
                    value={regUnit}
                    onChange={e => {
                      const nextUnit = e.target.value;
                      setRegUnit(nextUnit);
                      const unitRoles = getRolesForUnit(nextUnit === OTHER_OPTION ? regCustomUnit : nextUnit);
                      setRegJabatan(unitRoles[0] || OTHER_OPTION);
                      setRegCustomJabatan('');
                    }}
                    className="w-full h-[48px] px-4 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
                  >
                    {HOSPITAL_UNIT_CATEGORIES.map(cat => (
                      <optgroup key={cat.category} label={`── ${cat.category} ──`}>
                        {cat.units.map(u => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    <option value={OTHER_OPTION}>{OTHER_OPTION}</option>
                  </select>
                  {regUnit === OTHER_OPTION && (
                    <input
                      type="text"
                      required
                      value={regCustomUnit}
                      onChange={e => setRegCustomUnit(e.target.value)}
                      placeholder="Tuliskan nama unit kerja Anda"
                      className="w-full h-[46px] px-4 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] placeholder-[#2F6A94]/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1479BD] mt-2 border border-[#1479BD]/30"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#2F6A94] uppercase tracking-wider mb-1">
                    Jabatan / Peran di Unit *
                  </label>
                  <select
                    value={regJabatan}
                    onChange={e => setRegJabatan(e.target.value)}
                    className="w-full h-[48px] px-4 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
                  >
                    {getRolesForUnit(regUnit === OTHER_OPTION ? regCustomUnit : regUnit).map(role => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                    <option value={OTHER_OPTION}>{OTHER_OPTION}</option>
                  </select>
                  <p className="text-[10px] text-[#2F6A94] mt-1">
                    Pilihan jabatan menyesuaikan unit {regUnit === OTHER_OPTION ? (regCustomUnit || 'khusus') : regUnit}.
                  </p>
                  {regJabatan === OTHER_OPTION && (
                    <input
                      type="text"
                      required
                      value={regCustomJabatan}
                      onChange={e => setRegCustomJabatan(e.target.value)}
                      placeholder="Tuliskan nama jabatan Anda"
                      className="w-full h-[46px] px-4 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] placeholder-[#2F6A94]/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1479BD] mt-2 border border-[#1479BD]/30"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#2F6A94] uppercase tracking-wider mb-1">
                    Kata Sandi (Min. 8 Karakter) *
                  </label>
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={e => setRegPassword(e.target.value)}
                    placeholder="Buat kata sandi pribadi"
                    className="w-full h-[48px] px-4 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] placeholder-[#2F6A94]/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#2F6A94] uppercase tracking-wider mb-1">
                    Konfirmasi Kata Sandi *
                  </label>
                  <input
                    type="password"
                    required
                    value={regConfirmPassword}
                    onChange={e => setRegConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className="w-full h-[48px] px-4 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] placeholder-[#2F6A94]/60 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[54px] rounded-full bg-[#1479BD] text-white font-extrabold text-[15px] tracking-wide shadow-md hover:bg-[#10659e] transition flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
                >
                  {loading ? (
                    'Mendaftarkan...'
                  ) : (
                    <>
                      <span>Daftarkan Akun</span>
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              </form>
            </>
          )}

          {/* Catatan Persetujuan Data Wajah */}
          <div className="mt-5 p-3 rounded-[14px] bg-[#DCEDF8]/50 border border-[#BFE0F5] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#1479BD] mt-0.5 flex-shrink-0" />
            <p className="text-[11px] text-[#2F6A94] leading-relaxed">
              Dengan masuk atau mendaftar, Anda menyetujui pemrosesan data biometrik wajah dan koordinat lokasi untuk keperluan absensi rumah sakit terenkripsi.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-[11px] font-semibold text-[#2F6A94]/80">
            MEDIFACES v1.0 · Smart Attendance, Better Healthcare
          </p>
        </div>
      </div>
    </div>
  );
};
