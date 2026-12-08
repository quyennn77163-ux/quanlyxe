export interface WarehouseSelection {
  hasA: boolean;
  hasB: boolean;
  hasC: boolean;
  hasNgoai: boolean;
}

/**
 * Parses any warehouse string into boolean flags for Kho A, B, C, and Kho Ngoài.
 * Supports legacy formats like "Kho A, Kho C", "Kho A C", "Kho A B C", "Kho B", etc.
 */
export function parseWarehouseString(wh?: string): WarehouseSelection {
  if (!wh || typeof wh !== 'string' || wh.trim() === '') {
    return { hasA: false, hasB: false, hasC: false, hasNgoai: false };
  }

  const raw = wh.trim();
  const lower = raw.toLowerCase();
  const hasNgoai = lower.includes('ngoài') || lower.includes('ngoai');

  // Strip out "Kho", "Ngoài", "Ngoai" to isolate letter codes
  const clean = raw
    .replace(/ngoài/gi, '')
    .replace(/ngoai/gi, '')
    .replace(/kho/gi, '')
    .toUpperCase();

  const hasA = clean.includes('A');
  const hasB = clean.includes('B');
  const hasC = clean.includes('C');

  return { hasA, hasB, hasC, hasNgoai };
}

/**
 * Serializes warehouse selection into standardized format:
 * - "Kho A"
 * - "Kho A C"
 * - "Kho A B"
 * - "Kho A B C"
 * - "Kho Ngoài"
 * - "Kho A C, Kho Ngoài"
 */
export function formatWarehouseString(selection: WarehouseSelection): string {
  const letters: string[] = [];
  if (selection.hasA) letters.push('A');
  if (selection.hasB) letters.push('B');
  if (selection.hasC) letters.push('C');

  let base = '';
  if (letters.length > 0) {
    base = `Kho ${letters.join(' ')}`;
  }

  if (selection.hasNgoai) {
    if (base) {
      return `${base}, Kho Ngoài`;
    }
    return 'Kho Ngoài';
  }

  return base;
}

/**
 * Returns clean, human-readable display label:
 * E.g., "Kho A C", "Kho A B", "Kho A B C", "Kho A", "Kho C", "Kho Ngoài"
 */
export function getWarehouseDisplayLabel(wh?: string): string {
  if (!wh || wh.trim() === '') return '';
  const sel = parseWarehouseString(wh);
  const formatted = formatWarehouseString(sel);
  return formatted || wh.trim();
}

/**
 * Provides distinctive color styling for each warehouse or combination
 */
export function getWarehouseBadgeColor(wh?: string): string {
  if (!wh || wh.trim() === '') return 'bg-stone-50 text-stone-600 border-stone-200';
  const sel = parseWarehouseString(wh);

  // Triple combo
  if (sel.hasA && sel.hasB && sel.hasC) {
    return 'bg-blue-50 text-blue-900 border-blue-300 font-extrabold shadow-xs';
  }

  // Double combos
  if (sel.hasA && sel.hasC) {
    return 'bg-orange-50 text-orange-800 border-orange-300 font-bold';
  }
  if (sel.hasA && sel.hasB) {
    return 'bg-purple-50 text-purple-800 border-purple-300 font-bold';
  }
  if (sel.hasB && sel.hasC) {
    return 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold';
  }

  // Single warehouse
  if (sel.hasA) {
    return 'bg-rose-50 text-rose-700 border-rose-200 font-bold';
  }
  if (sel.hasB) {
    return 'bg-indigo-50 text-indigo-700 border-indigo-200 font-bold';
  }
  if (sel.hasC) {
    return 'bg-amber-50 text-amber-800 border-amber-300 font-bold';
  }
  if (sel.hasNgoai) {
    return 'bg-teal-50 text-teal-800 border-teal-300 font-bold';
  }

  return 'bg-stone-50 text-stone-700 border-stone-200 font-semibold';
}
