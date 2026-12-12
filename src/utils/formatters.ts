export function formatJamWIB(value?: string | null): string {
  if (!value) return '--:--';
  if (value.includes('T') || value.includes('Z') || value.length > 8) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Jakarta',
      });
    }
  }
  return value.slice(0, 5);
}

export function formatTanggalID(value?: string | null): string {
  if (!value) return '-';
  const cleanDate = value.slice(0, 10);
  const parsed = new Date(`${cleanDate}T00:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return cleanDate;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
}

export function getCurrentMonthWIB(): string {
  const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 7);
}

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function getMonthOptions(year: number = new Date().getFullYear()): { value: string; label: string }[] {
  return INDONESIAN_MONTHS.map((name, idx) => {
    const mm = String(idx + 1).padStart(2, '0');
    return {
      value: `${year}-${mm}`,
      label: `${name} ${year}`,
    };
  });
}
