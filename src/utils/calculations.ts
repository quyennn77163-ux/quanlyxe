import { Trip } from '../types';

export const getTripKg = (trip: Partial<Trip>) => {
  if (trip.unitType === 'bao20') return (trip.bags || 0) * 20;
  if (trip.unitType === 'tui') return trip.customKg || 0;
  return (trip.bags || 0) * 25; // default bao25
};

/**
 * Format raw number with Vietnamese thousand separators (e.g. 1350000 -> "1.350.000")
 */
export function formatVndNumber(val: number | string | undefined | null): string {
  if (val === undefined || val === null || val === '') return '';
  const num = typeof val === 'string' ? parseInt(val.replace(/\D/g, ''), 10) : Math.round(val);
  if (isNaN(num)) return '';
  return num.toLocaleString('vi-VN');
}

/**
 * Convert number into intuitive Vietnamese shorthand (e.g. 1350000 -> "1,35 triệu đồng" or "1 triệu 350 nghìn")
 */
export function formatVndTextSummary(val: number | undefined | null): string {
  if (!val || isNaN(val) || val <= 0) return '0 đồng';
  const num = Math.round(val);
  if (num >= 1_000_000_000) {
    const ty = Math.floor(num / 1_000_000_000);
    const remTr = Math.floor((num % 1_000_000_000) / 1_000_000);
    return remTr > 0 ? `${ty} tỷ ${remTr} triệu đồng` : `${ty} tỷ đồng`;
  }
  if (num >= 1_000_000) {
    const tr = Math.floor(num / 1_000_000);
    const remK = Math.floor((num % 1_000_000) / 1_000);
    return remK > 0 ? `${tr} triệu ${remK.toLocaleString('vi-VN')} nghìn đồng` : `${tr} triệu đồng`;
  }
  if (num >= 1_000) {
    const k = Math.floor(num / 1_000);
    const rem = num % 1_000;
    return rem > 0 ? `${k} nghìn ${rem} đồng` : `${k} nghìn đồng`;
  }
  return `${num.toLocaleString('vi-VN')} đồng`;
}

const VI_DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

function readThreeDigits(n: number, isHighest: boolean): string {
  const hundred = Math.floor(n / 100);
  const ten = Math.floor((n % 100) / 10);
  const unit = n % 10;
  let res = '';

  if (hundred > 0 || !isHighest) {
    res += VI_DIGITS[hundred] + ' trăm ';
  }

  if (ten === 0 && unit > 0) {
    res += 'lẻ ' + VI_DIGITS[unit];
  } else if (ten === 1) {
    res += 'mười ' + (unit === 0 ? '' : unit === 5 ? 'lăm' : unit === 1 ? 'một' : VI_DIGITS[unit]);
  } else if (ten > 1) {
    res += VI_DIGITS[ten] + ' mươi ' + (unit === 0 ? '' : unit === 1 ? 'mốt' : unit === 5 ? 'lăm' : VI_DIGITS[unit]);
  } else if (unit > 0 && hundred === 0 && isHighest) {
    res += VI_DIGITS[unit];
  }

  return res.trim();
}

/**
 * Convert number into formal Vietnamese words (e.g. 1350000 -> "Một triệu ba trăm năm mươi nghìn đồng")
 */
export function numberToVietnameseWords(amount: number | undefined | null): string {
  if (!amount || isNaN(amount) || amount <= 0) return 'Không đồng';
  const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ'];
  let temp = Math.floor(amount);
  const chunks: number[] = [];

  while (temp > 0) {
    chunks.push(temp % 1000);
    temp = Math.floor(temp / 1000);
  }

  const parts: string[] = [];
  for (let i = chunks.length - 1; i >= 0; i--) {
    const chunk = chunks[i];
    if (chunk === 0) continue;
    const chunkStr = readThreeDigits(chunk, i === chunks.length - 1);
    parts.push(chunkStr + ' ' + units[i]);
  }

  const result = parts.join(' ').replace(/\s+/g, ' ').trim();
  return result.charAt(0).toUpperCase() + result.slice(1) + ' đồng';
}
