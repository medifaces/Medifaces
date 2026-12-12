import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Download, Printer, Calendar } from 'lucide-react';
import { HOSPITAL_UNIT_CATEGORIES } from '../../constants/hospitalData';
import { formatJamWIB, getMonthOptions } from '../../utils/formatters';

export const AdminLaporan: React.FC = () => {
  const [data, setData] = useState<{
    summary: any;
    rekapUnit: any[];
    records: any[];
  }>({
    summary: {
      hadir_pct: 0,
      telat_pct: 0,
      sakit_pct: 0,
      izin_pct: 0,
    },
    rekapUnit: [],
    records: [],
  });
  const [unitFilter, setUnitFilter] = useState('Semua Unit');
  const [monthFilter, setMonthFilter] = useState('all');

  const monthOptions = getMonthOptions(new Date().getFullYear());

  useEffect(() => {
    api.getLaporan({ unit: unitFilter, month: monthFilter }).then(res => {
      if (res) setData(res);
    });
  }, [unitFilter, monthFilter]);

  // Ekspor Excel (CSV formatted download)
  const handleExportCSV = () => {
    const headers = ['No,NIP,Nama,Unit,Tanggal,Jam Masuk,Jam Pulang,Status,Jarak (m),Skor Wajah (%)'];
    const rows = (data.records || []).map((r, i) =>
      `${i + 1},"${r.user_nip || ''}","${r.user_nama || ''}","${r.user_unit || ''}","${r.tanggal || ''}","${formatJamWIB(r.jam_masuk)}","${formatJamWIB(r.jam_pulang)}","${r.status || ''}",${r.jarak_meter || 0},${r.skor_wajah || 0}`
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `MEDIFACES_Laporan_Presensi_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Action Header: Filter, Ekspor Excel & PDF */}
      <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <Calendar className="w-5 h-5 text-[#1479BD]" />
          <span className="text-xs font-bold text-[#0F2E4C]">Filter:</span>
          <select
            value={monthFilter}
            onChange={e => setMonthFilter(e.target.value)}
            className="h-[42px] px-3.5 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
          >
            <option value="all">Semua Bulan</option>
            {monthOptions.map(opt => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={unitFilter}
            onChange={e => setUnitFilter(e.target.value)}
            className="h-[42px] px-3.5 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
          >
            <option value="Semua Unit">Semua Unit Kerja</option>
            {HOSPITAL_UNIT_CATEGORIES.map(cat => (
              <optgroup key={cat.category} label={`── ${cat.category} ──`}>
                {cat.units.map(u => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Tombol Ekspor Excel & PDF (Print CSS Bersih) */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleExportCSV}
            className="h-[44px] px-5 rounded-full bg-white border border-[#BFE0F5] text-[#1479BD] font-bold text-xs flex items-center gap-2 shadow-sm hover:bg-[#DCEDF8] transition active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor Excel (CSV)</span>
          </button>

          <button
            type="button"
            onClick={handlePrintPDF}
            className="h-[44px] px-5 rounded-full bg-[#1479BD] text-white font-extrabold text-xs flex items-center gap-2 shadow-md hover:bg-[#10659e] transition active:scale-95"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak PDF Resmi</span>
          </button>
        </div>
      </div>

      {/* 4 Kartu Persentase: Hadir, Telat, Sakit, Izin */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Persentase Hadir */}
        <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5]">
          <span className="text-[12px] font-bold uppercase tracking-wider text-[#1479BD] block">
            Tingkat Kehadiran
          </span>
          <div className="text-[38px] font-extrabold text-[#1479BD] leading-none mt-2 tabular-nums">
            {data.summary?.hadir_pct ?? 0}%
          </div>
          <span className="text-[11px] font-semibold text-[#2F6A94] mt-1.5 block">
            {data.summary?.hadir ?? 0} catatan hadir tepat waktu
          </span>
        </div>

        {/* Persentase Telat */}
        <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-red-200">
          <span className="text-[12px] font-bold uppercase tracking-wider text-[#D14343] block">
            Tingkat Keterlambatan
          </span>
          <div className="text-[38px] font-extrabold text-[#D14343] leading-none mt-2 tabular-nums">
            {data.summary?.telat_pct ?? 0}%
          </div>
          <span className="text-[11px] font-semibold text-[#D14343] mt-1.5 block">
            {data.summary?.telat ?? 0} catatan melebihi toleransi
          </span>
        </div>

        {/* Persentase Sakit */}
        <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-amber-200">
          <span className="text-[12px] font-bold uppercase tracking-wider text-[#F2A65A] block">
            Izin Sakit Medis
          </span>
          <div className="text-[38px] font-extrabold text-[#F2A65A] leading-none mt-2 tabular-nums">
            {data.summary?.sakit_pct ?? 0}%
          </div>
          <span className="text-[11px] font-semibold text-[#0F2E4C] mt-1.5 block">
            {data.summary?.sakit ?? 0} hari sakit disetujui
          </span>
        </div>

        {/* Persentase Izin */}
        <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5]">
          <span className="text-[12px] font-bold uppercase tracking-wider text-[#2F6A94] block">
            Izin & Cuti Resmi
          </span>
          <div className="text-[38px] font-extrabold text-[#2F6A94] leading-none mt-2 tabular-nums">
            {data.summary?.izin_pct ?? 0}%
          </div>
          <span className="text-[11px] font-semibold text-[#2F6A94] mt-1.5 block">
            {data.summary?.izin ?? 0} hari izin disetujui
          </span>
        </div>
      </div>

      {/* Tabel Rekap Per Unit dengan Bar Kehadiran (Data Asli DB) */}
      <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5]">
        <h3 className="text-base font-extrabold text-[#0F2E4C] mb-1">
          Rekapitulasi Kehadiran Per Unit Pelayanan
        </h3>
        <p className="text-xs text-[#2F6A94] mb-4">
          Performa disiplin dan kepatuhan shift kerja rumah sakit berdasarkan database
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#DCEDF8] text-[#0F2E4C] font-extrabold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4 rounded-l-[14px]">Unit Kerja</th>
                <th className="py-3 px-3 text-center">Total Staf</th>
                <th className="py-3 px-3 text-center">Hadir</th>
                <th className="py-3 px-3 text-center">Telat</th>
                <th className="py-3 px-4 rounded-r-[14px] min-w-[200px]">Persentase Ketepatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCEDF8]">
              {(data.rekapUnit || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-[#2F6A94] font-semibold">
                    Belum ada data rekapitulasi unit untuk filter yang dipilih.
                  </td>
                </tr>
              ) : (
                data.rekapUnit.map(u => {
                  const pct = u.pct ?? u.persentase ?? 0;
                  return (
                    <tr key={u.unit} className="hover:bg-[#DCEDF8]/30 transition">
                      <td className="py-3 px-4 font-extrabold text-[#0F2E4C]">{u.unit}</td>
                      <td className="py-3 px-3 text-center font-bold text-[#2F6A94]">{u.total}</td>
                      <td className="py-3 px-3 text-center font-extrabold text-[#1479BD]">{u.hadir}</td>
                      <td className="py-3 px-3 text-center font-extrabold text-[#D14343]">{u.telat}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-3 rounded-full bg-[#DCEDF8] overflow-hidden">
                            <div
                              className="h-full bg-[#1479BD] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-extrabold text-[#0F2E4C] tabular-nums text-xs min-w-[36px]">
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
