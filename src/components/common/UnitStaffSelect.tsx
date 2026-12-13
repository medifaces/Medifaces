import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Users } from 'lucide-react';

interface UnitStaffItem {
  id: number;
  nip: string;
  nama: string;
  jabatan: string;
  unit: string;
}

interface Props {
  unit: string;
}

export const UnitStaffSelect: React.FC<Props> = ({ unit }) => {
  const [staff, setStaff] = useState<UnitStaffItem[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const cleanUnit = unit.trim();
    if (!cleanUnit) {
      setStaff([]);
      setSelectedStaffId('');
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setSelectedStaffId('');
      try {
        const res = await api.getUnitStaff(cleanUnit);
        if (!cancelled) {
          setStaff(res.staff || []);
        }
      } catch {
        if (!cancelled) {
          setStaff([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [unit]);

  const selectedStaff = staff.find(s => String(s.id) === selectedStaffId);

  return (
    <div className="p-3 rounded-[14px] bg-[#DCEDF8]/55 border border-[#BFE0F5] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[#2F6A94] uppercase tracking-wider inline-flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-[#1479BD]" />
          Pegawai di Unit Terpilih
        </span>
        <span className="text-[10px] font-extrabold text-[#1479BD] bg-white px-2.5 py-0.5 rounded-full border border-[#BFE0F5]">
          {loading ? 'Memuat...' : `${staff.length} Pegawai`}
        </span>
      </div>

      {staff.length > 0 ? (
        <>
          <select
            aria-label={`Pilih atau lihat daftar pegawai pada unit ${unit}`}
            value={selectedStaffId}
            onChange={e => setSelectedStaffId(e.target.value)}
            className="w-full h-[44px] px-3.5 rounded-[12px] bg-white text-[#0F2E4C] border border-[#BFE0F5] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#1479BD]"
          >
            <option value="">
              -- Lihat pegawai di {unit} ({staff.length}) --
            </option>
            {staff.map(s => (
              <option key={s.id} value={String(s.id)}>
                {s.nama} · NIP {s.nip} ({s.jabatan})
              </option>
            ))}
          </select>

          {selectedStaff && (
            <div className="p-2.5 rounded-[10px] bg-white border border-[#BFE0F5] text-[11px] text-[#0F2E4C]">
              <div className="font-extrabold">{selectedStaff.nama}</div>
              <div className="text-[#2F6A94] font-semibold mt-0.5">
                NIP {selectedStaff.nip} · {selectedStaff.jabatan} · {selectedStaff.unit}
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="text-[11px] text-[#2F6A94] font-medium">
          {loading
            ? 'Memeriksa daftar pegawai pada unit ini...'
            : `Belum ada pegawai terdaftar pada unit ${unit}.`}
        </p>
      )}
    </div>
  );
};
