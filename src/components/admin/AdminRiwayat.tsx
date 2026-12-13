import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Printer, Edit3, Image, X, Trash2, CheckCircle } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { HOSPITAL_UNIT_CATEGORIES } from '../../constants/hospitalData';
import { formatJamWIB } from '../../utils/formatters';

export const AdminRiwayat: React.FC = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [unitFilter, setUnitFilter] = useState('Semua Unit');
  const [unitStaffList, setUnitStaffList] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState('Semua Status');
  const [loading, setLoading] = useState(false);
  const [correctionModal, setCorrectionModal] = useState<any>(null);
  const [newStatus, setNewStatus] = useState('Hadir');
  const [keterangan, setKeterangan] = useState('');
  const [previewRecord, setPreviewRecord] = useState<any>(null);
  const [deletingPhotoId, setDeletingPhotoId] = useState<number | null>(null);
  const [actionMsg, setActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadRiwayat();
  }, [unitFilter, statusFilter]);

  useEffect(() => {
    setSelectedUserId('all');
    if (unitFilter && unitFilter !== 'Semua Unit') {
      api.getPegawai('', unitFilter).then(res => {
        setUnitStaffList(res?.pegawai || []);
      }).catch(() => setUnitStaffList([]));
    } else {
      setUnitStaffList([]);
    }
  }, [unitFilter]);

  const loadRiwayat = async () => {
    setLoading(true);
    try {
      const res = await api.getLaporan({
        unit: unitFilter,
        status: statusFilter,
        include_photos: true,
      });
      if (res?.records) {
        setRecords(res.records);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCorrection = (r: any) => {
    setCorrectionModal(r);
    setNewStatus(r.status || 'Hadir');
    setKeterangan(r.keterangan || 'Koreksi administratif MSDM');
  };

  const handleSaveCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionModal) return;

    try {
      await api.koreksiAbsensi(correctionModal.id, newStatus, keterangan);
      setCorrectionModal(null);
      loadRiwayat();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAbsensiPhoto = async (record: any, target: 'masuk' | 'pulang' | 'all' = 'all') => {
    if (!confirm(`Hapus foto bukti absensi ${record.user_nama || 'pegawai'} (${record.tanggal})? Log absensi tetap disimpan.`)) {
      return;
    }
    setDeletingPhotoId(record.id);
    setActionMsg(null);
    try {
      const res = await api.deleteAbsensiPhoto(record.id, target);
      if (previewRecord && previewRecord.id === record.id) {
        const nextPreview = {
          ...previewRecord,
          foto_masuk: target === 'masuk' || target === 'all' ? null : previewRecord.foto_masuk,
          foto_pulang: target === 'pulang' || target === 'all' ? null : previewRecord.foto_pulang,
        };
        if (!nextPreview.foto_masuk && !nextPreview.foto_pulang) {
          setPreviewRecord(null);
        } else {
          setPreviewRecord(nextPreview);
        }
      }
      await loadRiwayat();
      setActionMsg({ type: 'success', text: res.message || 'Foto absensi berhasil dihapus.' });
      setTimeout(() => setActionMsg(null), 4000);
    } catch (err: any) {
      setActionMsg({ type: 'error', text: err.message || 'Gagal menghapus foto absensi.' });
    } finally {
      setDeletingPhotoId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters & Action Bar */}
      <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Filter Unit */}
          <select
            value={unitFilter}
            onChange={e => setUnitFilter(e.target.value)}
            className="h-[44px] px-3.5 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
          >
            <option value="Semua Unit">Semua Unit</option>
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

          {/* Filter Pegawai terhubung ke Unit (muncul saat unit dipilih) */}
          {unitFilter !== 'Semua Unit' && (
            <select
              aria-label="Filter pegawai di unit terpilih"
              value={selectedUserId}
              onChange={e => setSelectedUserId(e.target.value)}
              className="h-[44px] px-3.5 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
            >
              <option value="all">Semua Pegawai Unit ({unitStaffList.length})</option>
              {unitStaffList.map(st => (
                <option key={st.id} value={String(st.id)}>
                  {st.nama} (NIP {st.nip})
                </option>
              ))}
            </select>
          )}

          {/* Filter Status */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="h-[44px] px-3.5 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
          >
            <option value="Semua Status">Semua Status</option>
            <option value="Hadir">Hadir</option>
            <option value="Telat">Telat</option>
            <option value="Sakit">Sakit</option>
            <option value="Izin">Izin</option>
          </select>
        </div>

        {/* Tombol Cetak */}
        <button
          type="button"
          onClick={() => window.print()}
          className="h-[44px] px-5 rounded-full bg-white border border-[#BFE0F5] text-[#1479BD] font-bold text-xs flex items-center gap-2 shadow-sm hover:bg-[#DCEDF8] transition active:scale-95"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak Dokumen</span>
        </button>
      </div>

      {/* Tabel Riwayat Absensi */}
      {/* Kolom: No, NIP, Nama, Tanggal, Masuk, Pulang, Status, Foto, Koreksi Manual */}
      <div className="bg-white rounded-[22px] p-[20px] shadow-sm border border-[#BFE0F5] overflow-x-auto">
        {actionMsg && (
          <div
            className={`mb-4 p-3 rounded-[14px] text-xs font-semibold flex items-center gap-2 ${
              actionMsg.type === 'success'
                ? 'bg-blue-50 border border-[#1479BD]/30 text-[#1479BD]'
                : 'bg-red-50 border border-[#D14343]/30 text-[#D14343]'
            }`}
          >
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>{actionMsg.text}</span>
          </div>
        )}

        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-[#DCEDF8] text-[#0F2E4C] font-extrabold uppercase tracking-wider">
            <tr>
              <th className="py-3 px-3 rounded-l-[14px]">No</th>
              <th className="py-3 px-3">NIP</th>
              <th className="py-3 px-3">Nama Pegawai</th>
              <th className="py-3 px-3">Tanggal</th>
              <th className="py-3 px-3">Masuk</th>
              <th className="py-3 px-3">Pulang</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3 text-center">Foto</th>
              <th className="py-3 px-3 rounded-r-[14px] text-center">Koreksi Manual</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCEDF8]">
            {(selectedUserId === 'all' ? records : records.filter(r => String(r.user_id) === selectedUserId)).map((r, idx) => (
              <tr key={r.id || idx} className="hover:bg-[#DCEDF8]/30 transition">
                <td className="py-3 px-3 font-bold text-[#2F6A94]">{idx + 1}</td>
                <td className="py-3 px-3 font-extrabold text-[#1479BD]">{r.user_nip || '-'}</td>
                <td className="py-3 px-3 font-bold text-[#0F2E4C]">
                  <div>{r.user_nama || 'Pegawai'}</div>
                  <div className="text-[10px] text-[#2F6A94]">{r.user_unit || '-'}</div>
                </td>
                <td className="py-3 px-3 text-[#2F6A94] font-medium whitespace-nowrap">{r.tanggal}</td>
                <td className="py-3 px-3 font-extrabold text-[#0F2E4C]">
                  {formatJamWIB(r.jam_masuk)}
                </td>
                <td className="py-3 px-3 font-extrabold text-[#0F2E4C]">
                  {formatJamWIB(r.jam_pulang)}
                </td>
                <td className="py-3 px-3">
                  <StatusBadge status={r.status || 'Hadir'} size="sm" />
                </td>
                <td className="py-3 px-3 text-center">
                  {r.foto_masuk || r.foto_pulang ? (
                    <div className="inline-flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPreviewRecord(r)}
                        className="p-1.5 rounded-[10px] bg-[#DCEDF8] text-[#1479BD] hover:bg-[#BFE0F5] transition"
                        title="Lihat Bukti Foto"
                        aria-label={`Lihat bukti foto ${r.user_nama || ''}`}
                      >
                        <Image className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAbsensiPhoto(r, 'all')}
                        disabled={deletingPhotoId === r.id}
                        className="p-1.5 rounded-[10px] bg-red-50 text-[#D14343] hover:bg-red-100 transition disabled:opacity-50"
                        title="Hapus Foto Absensi"
                        aria-label={`Hapus foto absensi ${r.user_nama || ''}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] text-[#2F6A94]/60">-</span>
                  )}
                </td>
                <td className="py-3 px-3 text-center">
                  <button
                    type="button"
                    onClick={() => handleOpenCorrection(r)}
                    className="h-[32px] px-3 rounded-[10px] bg-[#1479BD] text-white font-bold text-[11px] hover:bg-[#10659e] transition inline-flex items-center gap-1 shadow-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Koreksi</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Koreksi Manual */}
      {correctionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-[24px] p-6 max-w-md w-full shadow-2xl border border-[#BFE0F5]">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCEDF8] mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-[#0F2E4C]">Koreksi Presensi Manual</h3>
                <p className="text-xs text-[#2F6A94]">Pegawai: {correctionModal.user_nama}</p>
              </div>
              <button
                type="button"
                onClick={() => setCorrectionModal(null)}
                className="w-8 h-8 rounded-full bg-[#DCEDF8] text-[#0F2E4C] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCorrection} className="space-y-4">
              <div>
                <label className="block text-[12px] font-bold text-[#2F6A94] uppercase tracking-wider mb-1">
                  Ubah Status Menjadi
                </label>
                <select
                  value={newStatus}
                  onChange={e => setNewStatus(e.target.value)}
                  className="w-full h-[46px] px-3.5 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
                >
                  <option value="Hadir">Hadir (Tepat Waktu)</option>
                  <option value="Telat">Telat</option>
                  <option value="Sakit">Sakit</option>
                  <option value="Izin">Izin</option>
                  <option value="Alpha">Alpha</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#2F6A94] uppercase tracking-wider mb-1">
                  Alasan Koreksi / Catatan Audit
                </label>
                <textarea
                  required
                  rows={3}
                  value={keterangan}
                  onChange={e => setKeterangan(e.target.value)}
                  placeholder="Contoh: Kesalahan jaringan geofencing saat dinas rawat darurat"
                  className="w-full p-3 rounded-[14px] bg-[#DCEDF8] text-[#0F2E4C] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#1479BD] resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCorrectionModal(null)}
                  className="h-[44px] px-5 rounded-full border border-gray-300 text-[#0F2E4C] text-xs font-bold hover:bg-gray-100 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-[44px] px-6 rounded-full bg-[#1479BD] text-white text-xs font-extrabold hover:bg-[#10659e] transition shadow-md"
                >
                  Simpan Koreksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Preview Foto */}
      {previewRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-[24px] p-5 max-w-sm w-full shadow-2xl flex flex-col">
            <div className="w-full flex justify-between items-center mb-3">
              <div>
                <span className="text-sm font-extrabold text-[#0F2E4C] block">Bukti Pindai Wajah</span>
                <span className="text-[11px] text-[#2F6A94] font-semibold">
                  {previewRecord.user_nama} · {previewRecord.tanggal}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                aria-label="Tutup pratinjau foto"
                className="w-8 h-8 rounded-full bg-[#DCEDF8] flex items-center justify-center text-[#0F2E4C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {previewRecord.foto_masuk && (
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2F6A94] block mb-1">
                    Foto Absen Masuk
                  </span>
                  <img
                    src={previewRecord.foto_masuk}
                    alt="Bukti Absen Masuk"
                    className="w-full h-56 object-cover rounded-[16px] bg-slate-900 border border-[#BFE0F5]"
                  />
                </div>
              )}

              {previewRecord.foto_pulang && (
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2F6A94] block mb-1">
                    Foto Absen Pulang
                  </span>
                  <img
                    src={previewRecord.foto_pulang}
                    alt="Bukti Absen Pulang"
                    className="w-full h-56 object-cover rounded-[16px] bg-slate-900 border border-[#BFE0F5]"
                  />
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-[#DCEDF8] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleDeleteAbsensiPhoto(previewRecord, 'all')}
                disabled={deletingPhotoId === previewRecord.id}
                className="h-[42px] px-4 rounded-full border border-[#D14343] text-[#D14343] text-xs font-extrabold hover:bg-red-50 transition inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                <span>{deletingPhotoId === previewRecord.id ? 'Menghapus...' : 'Hapus Foto'}</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                className="h-[42px] px-5 rounded-full bg-[#DCEDF8] text-[#0F2E4C] text-xs font-bold hover:bg-[#BFE0F5] transition"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
