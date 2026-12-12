import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Printer, Calendar, Clock, ArrowLeft } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { formatJamWIB, formatTanggalID, getCurrentMonthWIB, getMonthOptions } from '../../utils/formatters';

export const HistoryScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [records, setRecords] = useState<any[]>([]);
  const [summary, setSummary] = useState({
    hadir: 0,
    telat: 0,
    sakit: 0,
    izin: 0,
  });
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthWIB());
  const [loading, setLoading] = useState(false);

  const monthOptions = getMonthOptions(new Date().getFullYear());

  useEffect(() => {
    loadRiwayat();
  }, [selectedMonth]);

  const loadRiwayat = async () => {
    setLoading(true);
    try {
      const res = await api.getLaporan({ month: selectedMonth });
      if (res?.records) {
        setRecords(res.records);
      } else {
        setRecords([]);
      }
      if (res?.summary) {
        setSummary({
          hadir: res.summary.hadir ?? 0,
          telat: res.summary.telat ?? 0,
          sakit: res.summary.sakit ?? 0,
          izin: res.summary.izin ?? 0,
        });
      } else {
        setSummary({ hadir: 0, telat: 0, sakit: 0, izin: 0 });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-[12px] pb-6">
      {/* Header */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali"
            className="w-11 h-11 rounded-full bg-white text-[#0F2E4C] flex items-center justify-center shadow-sm border border-[#BFE0F5]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-[18px] font-extrabold text-[#0F2E4C] leading-none">
              Riwayat Presensi
            </h2>
            <span className="text-[11px] font-semibold text-[#2F6A94] mt-0.5 block">
              Catatan kehadiran terverifikasi
            </span>
          </div>
        </div>

        {/* Tombol Cetak (window.print) */}
        <button
          type="button"
          onClick={handlePrint}
          aria-label="Cetak Riwayat Presensi"
          className="h-[44px] px-3.5 rounded-full bg-white border border-[#BFE0F5] text-[#1479BD] font-bold text-xs flex items-center gap-1.5 shadow-sm hover:bg-[#DCEDF8] transition active:scale-95"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak</span>
        </button>
      </div>

      {/* Rekap 4 Kotak di Atas */}
      {/* Hadir, Telat (merah), Sakit (amber), Izin (biru muda) */}
      <div className="grid grid-cols-4 gap-2">
        {/* Hadir */}
        <div className="bg-[#1479BD] text-white rounded-[18px] p-3 shadow-sm text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider block opacity-90">
            Hadir
          </span>
          <span className="text-[22px] font-extrabold tabular-nums block mt-0.5">
            {summary.hadir}
          </span>
          <span className="text-[9px] opacity-80">Hari</span>
        </div>

        {/* Telat Merah */}
        <div className="bg-[#D14343] text-white rounded-[18px] p-3 shadow-sm text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider block opacity-90">
            Telat
          </span>
          <span className="text-[22px] font-extrabold tabular-nums block mt-0.5">
            {summary.telat}
          </span>
          <span className="text-[9px] opacity-80">Hari</span>
        </div>

        {/* Sakit Amber */}
        <div className="bg-[#F2A65A] text-[#0F2E4C] rounded-[18px] p-3 shadow-sm text-center">
          <span className="text-[10px] font-extrabold uppercase tracking-wider block opacity-90">
            Sakit
          </span>
          <span className="text-[22px] font-extrabold tabular-nums block mt-0.5">
            {summary.sakit}
          </span>
          <span className="text-[9px] font-semibold">Hari</span>
        </div>

        {/* Izin Biru Muda */}
        <div className="bg-[#BFE0F5] text-[#0F2E4C] rounded-[18px] p-3 shadow-sm text-center border border-[#1479BD]/20">
          <span className="text-[10px] font-bold uppercase tracking-wider block opacity-90">
            Izin
          </span>
          <span className="text-[22px] font-extrabold tabular-nums block mt-0.5">
            {summary.izin}
          </span>
          <span className="text-[9px] font-semibold">Hari</span>
        </div>
      </div>

      {/* Filter Bulan Dinamis (Jan-Des + Semua Bulan) */}
      <div className="bg-white rounded-[18px] p-3 shadow-sm border border-[#BFE0F5] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#1479BD]" />
          <label htmlFor="filter-bulan-pegawai" className="text-xs font-bold text-[#0F2E4C]">
            Periode Bulan:
          </label>
        </div>
        <select
          id="filter-bulan-pegawai"
          value={selectedMonth}
          onChange={e => setSelectedMonth(e.target.value)}
          className="h-[40px] px-3 rounded-[10px] bg-[#DCEDF8] text-[#0F2E4C] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
        >
          <option value="all">Semua Bulan</option>
          {monthOptions.map(opt => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Daftar Harian: Tanggal, Jam Masuk-Pulang, Badge Status */}
      <div className="flex flex-col gap-2">
        <span className="text-[12px] font-bold uppercase tracking-wider text-[#2F6A94] px-1">
          Aktivitas Harian
        </span>

        {loading ? (
          <div className="bg-white rounded-[22px] p-6 text-center text-[#2F6A94] text-xs border border-[#BFE0F5]">
            Memuat data presensi...
          </div>
        ) : records.length === 0 ? (
          <div className="bg-white rounded-[22px] p-6 text-center text-[#2F6A94] text-xs border border-[#BFE0F5]">
            Belum ada catatan presensi untuk periode ini.
          </div>
        ) : (
          records.map((r, idx) => (
            <div
              key={r.id || idx}
              className="bg-white rounded-[18px] p-4 shadow-sm border border-[#BFE0F5] flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-extrabold text-[#0F2E4C] block">
                  {formatTanggalID(r.tanggal)}
                </span>
                <div className="flex items-center gap-2 mt-1 text-[11px] text-[#2F6A94] font-semibold">
                  <Clock className="w-3.5 h-3.5 text-[#1479BD]" />
                  <span>
                    Masuk: {formatJamWIB(r.jam_masuk)} · Pulang: {formatJamWIB(r.jam_pulang)}
                  </span>
                </div>
                {r.jarak_meter !== null && r.jarak_meter !== undefined && (
                  <span className="text-[10px] text-[#2F6A94]/80 mt-0.5 block">
                    Radius: {Math.round(Number(r.jarak_meter))}m · Biometrik Wajah Terverifikasi
                  </span>
                )}
                {r.keterangan && (
                  <span className="text-[10px] text-[#2F6A94]/80 mt-0.5 block">
                    {r.keterangan}
                  </span>
                )}
              </div>
              <StatusBadge status={r.status || 'Hadir'} size="sm" />
            </div>
          ))
        )}
      </div>
    </div>
  );
};
