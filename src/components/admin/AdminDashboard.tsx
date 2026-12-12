import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { formatJamWIB } from '../../utils/formatters';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

export const AdminDashboard: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState({
    totalPegawai: 0,
    sudahAbsen: 0,
    belumAbsen: 0,
    terlambat: 0,
  });
  const [weeklyData, setWeeklyData] = useState<
    { day: string; rate: number; presentCount: number; isFriday: boolean }[]
  >([
    { day: 'Sen', rate: 0, presentCount: 0, isFriday: false },
    { day: 'Sel', rate: 0, presentCount: 0, isFriday: false },
    { day: 'Rab', rate: 0, presentCount: 0, isFriday: false },
    { day: 'Kam', rate: 0, presentCount: 0, isFriday: false },
    { day: 'Jum', rate: 0, presentCount: 0, isFriday: true },
    { day: 'Sab', rate: 0, presentCount: 0, isFriday: false },
    { day: 'Min', rate: 0, presentCount: 0, isFriday: false },
  ]);
  const [latestAbsen, setLatestAbsen] = useState<any[]>([]);
  const [unitDiscipline, setUnitDiscipline] = useState<any[]>([]);
  const [lateToday, setLateToday] = useState<any[]>([]);
  const [pendingIzin, setPendingIzin] = useState<any[]>([]);
  const [unEnrolledCount, setUnEnrolledCount] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData(false);
    const interval = setInterval(() => loadDashboardData(true), 15000);
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.getLaporan();
      if (res?.dashboard) {
        setMetrics({
          totalPegawai: res.dashboard.totalPegawai ?? 0,
          sudahAbsen: res.dashboard.sudahAbsen ?? 0,
          belumAbsen: res.dashboard.belumAbsen ?? 0,
          terlambat: res.dashboard.terlambat ?? 0,
        });
        setLatestAbsen(res.dashboard.latestToday || []);
        if (res.dashboard.weeklyTrend && res.dashboard.weeklyTrend.length > 0) {
          setWeeklyData(res.dashboard.weeklyTrend);
        }
        setLateToday(res.dashboard.lateToday || []);
        setPendingIzin(res.dashboard.pendingIzin || []);
        setUnEnrolledCount(res.dashboard.unEnrolledCount ?? 0);
      } else {
        setLatestAbsen(res?.records?.slice(0, 6) || []);
      }

      if (res?.rekapUnit) {
        setUnitDiscipline(res.rekapUnit);
      }
    } catch (e: any) {
      console.error('Load dashboard error:', e);
      setErrorMsg(e?.message || 'Gagal memuat data dashboard dari server.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="bg-red-50 border border-[#D14343]/40 text-[#D14343] px-4 py-3 rounded-[16px] text-xs font-bold">
          {errorMsg}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => loadDashboardData(false)}
          disabled={loading}
          className="h-[44px] px-4 rounded-full bg-white border border-[#BFE0F5] text-[#1479BD] text-xs font-bold inline-flex items-center gap-2 shadow-sm hover:bg-[#DCEDF8] transition active:scale-95 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang Data DB</span>
        </button>
      </div>

      {/* 4 Kartu Angka: Kartu radius 22px padding 20px; angka metrik 36-40px weight 800 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Pegawai */}
        <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#2F6A94]">
            <span className="text-[12px] font-bold uppercase tracking-wider">Total Pegawai</span>
            <div className="w-9 h-9 rounded-[12px] bg-[#DCEDF8] text-[#1479BD] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-[38px] font-extrabold text-[#0F2E4C] leading-none mt-3 tabular-nums">
            {metrics.totalPegawai}
          </div>
          <span className="text-[11px] font-semibold text-[#2F6A94] mt-2 block">
            Staf medis & operasional aktif
          </span>
        </div>

        {/* Sudah Absen */}
        <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#2F6A94]">
            <span className="text-[12px] font-bold uppercase tracking-wider">Sudah Absen</span>
            <div className="w-9 h-9 rounded-[12px] bg-green-50 text-green-600 flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-[38px] font-extrabold text-[#1479BD] leading-none mt-3 tabular-nums">
            {metrics.sudahAbsen}
          </div>
          <span className="text-[11px] font-semibold text-[#2F6A94] mt-2 block">
            Pegawai tercatat masuk hari ini
          </span>
        </div>

        {/* Belum Absen */}
        <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#2F6A94]">
            <span className="text-[12px] font-bold uppercase tracking-wider">Belum Absen</span>
            <div className="w-9 h-9 rounded-[12px] bg-[#DCEDF8] text-[#2F6A94] flex items-center justify-center">
              <UserX className="w-5 h-5" />
            </div>
          </div>
          <div className="text-[38px] font-extrabold text-[#2F6A94] leading-none mt-3 tabular-nums">
            {metrics.belumAbsen}
          </div>
          <span className="text-[11px] font-semibold text-[#2F6A94] mt-2 block">
            Belum pindai masuk hari ini
          </span>
        </div>

        {/* Terlambat (Merah) */}
        <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-red-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#D14343]">
            <span className="text-[12px] font-bold uppercase tracking-wider">Terlambat</span>
            <div className="w-9 h-9 rounded-[12px] bg-red-50 text-[#D14343] flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-[38px] font-extrabold text-[#D14343] leading-none mt-3 tabular-nums">
            {metrics.terlambat}
          </div>
          <span className="text-[11px] font-semibold text-[#D14343] mt-2 block">
            Melewati toleransi hari ini
          </span>
        </div>
      </div>

      {/* Row 2: Grafik Tren Kehadiran Recharts (Jumat dibedakan warna) & Panel Perlu Perhatian */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Tren Kehadiran Minggu Ini (2 Kolom) */}
        <div className="lg:col-span-2 bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-[#0F2E4C]">Tren Kehadiran Minggu Ini</h3>
              <p className="text-xs text-[#2F6A94]">
                Persentase kehadiran staf aktif per hari berdasarkan data database (kolom amber menandai hari Jumat)
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold text-[#2F6A94]">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#1479BD]" /> Reguler
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#F2A65A]" /> Jumat
              </span>
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fill: '#0F2E4C', fontSize: 12, fontWeight: 700 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#2F6A94', fontSize: 11 }} />
                <Tooltip
                  formatter={(val: any, _name: any, props: any) => [
                    `${val}% (${props?.payload?.presentCount ?? 0} pegawai)`,
                    'Kehadiran',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    border: '1px solid #BFE0F5',
                    fontWeight: 700,
                  }}
                />
                <Bar dataKey="rate" radius={[8, 8, 0, 0]}>
                  {weeklyData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.isFriday ? '#F2A65A' : '#1479BD'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Panel "Perlu Perhatian" (Data Asli DB) */}
        <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-[#F2A65A]" />
              <h3 className="text-base font-extrabold text-[#0F2E4C]">Perlu Perhatian</h3>
            </div>
            <p className="text-xs text-[#2F6A94] mb-4">
              Pemberitahuan keterlambatan, izin menunggu, & kelengkapan wajah dari database
            </p>

            <div className="space-y-3">
              {lateToday.map(item => (
                <div key={`late-${item.id}`} className="p-3 rounded-[14px] bg-red-50 border border-red-200">
                  <span className="text-xs font-bold text-[#D14343] block">
                    {item.user_nama || 'Pegawai'}
                  </span>
                  <span className="text-[11px] text-[#0F2E4C] mt-0.5 block">
                    {item.keterangan || 'Terlambat'} · {item.user_unit || '-'} ({formatJamWIB(item.jam_masuk)})
                  </span>
                </div>
              ))}

              {pendingIzin.map(izin => (
                <div key={`izin-${izin.id}`} className="p-3 rounded-[14px] bg-[#DCEDF8] border border-[#BFE0F5]">
                  <span className="text-xs font-bold text-[#1479BD] block">
                    {izin.user_nama || 'Pegawai'} · {izin.jenis}
                  </span>
                  <span className="text-[11px] text-[#0F2E4C] mt-0.5 block">
                    Menunggu persetujuan ({izin.tanggal_mulai} s.d {izin.tanggal_selesai})
                  </span>
                </div>
              ))}

              {unEnrolledCount > 0 && (
                <div className="p-3 rounded-[14px] bg-amber-50 border border-amber-200">
                  <span className="text-xs font-bold text-[#0F2E4C] block">
                    {unEnrolledCount} Pegawai Belum Enrol Wajah
                  </span>
                  <span className="text-[11px] text-[#2F6A94] mt-0.5 block">
                    Ingatkan pegawai aktif untuk mendaftarkan data wajah di menu Profil
                  </span>
                </div>
              )}

              {lateToday.length === 0 && pendingIzin.length === 0 && unEnrolledCount === 0 && (
                <div className="p-4 rounded-[14px] bg-[#DCEDF8]/50 border border-[#BFE0F5] text-center">
                  <span className="text-xs font-semibold text-[#2F6A94]">
                    Tidak ada keterlambatan, pengajuan izin tertunda, maupun anomali hari ini.
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#DCEDF8] text-[11px] text-[#2F6A94] font-semibold text-center">
            Pusat Notifikasi Real-Time Database
          </div>
        </div>
      </div>

      {/* Row 3: Absen Terbaru & Kedisiplinan Per Unit */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Daftar "Absen Terbaru Hari Ini" */}
        <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5]">
          <h3 className="text-base font-extrabold text-[#0F2E4C] mb-1">Absen Terbaru Hari Ini</h3>
          <p className="text-xs text-[#2F6A94] mb-4">Aktivitas pindai masuk & status hari ini dari database</p>

          {latestAbsen.length === 0 ? (
            <div className="py-8 text-center text-xs font-semibold text-[#2F6A94] bg-[#DCEDF8]/40 rounded-[16px]">
              Belum ada aktivitas absensi atau izin tercatat hari ini.
            </div>
          ) : (
            <div className="divide-y divide-[#DCEDF8]">
              {latestAbsen.map((item, idx) => (
                <div key={item.id || idx} className="py-3 flex items-center justify-between first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-[12px] bg-[#1479BD] text-white font-extrabold text-xs flex items-center justify-center">
                      {(item.user_nama || 'PG').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <span className="text-xs font-extrabold text-[#0F2E4C] block">
                        {item.user_nama || 'Pegawai'}
                      </span>
                      <span className="text-[11px] text-[#2F6A94] font-medium block">
                        {item.user_unit || '-'} · {item.jam_masuk ? `Pukul ${formatJamWIB(item.jam_masuk)} WIB` : (item.keterangan || 'Status disetujui')}
                      </span>
                    </div>
                  </div>
                  <StatusBadge status={item.status || 'Hadir'} size="sm" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Kedisiplinan Per Unit (Bar Horizontal Real DB) */}
        <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5]">
          <h3 className="text-base font-extrabold text-[#0F2E4C] mb-1">Kedisiplinan Per Unit</h3>
          <p className="text-xs text-[#2F6A94] mb-4">Persentase ketepatan waktu berdasarkan data absensi per unit</p>

          {unitDiscipline.length === 0 ? (
            <div className="py-8 text-center text-xs font-semibold text-[#2F6A94] bg-[#DCEDF8]/40 rounded-[16px]">
              Belum ada unit pegawai terdaftar di database.
            </div>
          ) : (
            <div className="space-y-4">
              {unitDiscipline.map(u => (
                <div key={u.unit}>
                  <div className="flex items-center justify-between text-xs font-bold mb-1">
                    <span className="text-[#0F2E4C]">{u.unit} ({u.total} staf)</span>
                    <span className="text-[#1479BD] tabular-nums">{u.pct ?? u.persentase ?? 0}%</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-[#DCEDF8] overflow-hidden">
                    <div
                      className="h-full bg-[#1479BD] rounded-full transition-all duration-500"
                      style={{ width: `${u.pct ?? u.persentase ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
