/**
 * Returns local calendar date formatted as YYYY-MM-DD without UTC timezone shifts.
 */
export const getLocalDateString = (d: Date = new Date()): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Parses a YYYY-MM-DD string (or ISO timestamp) into a local Date at midnight local time,
 * preventing UTC midnight shifts in UTC+ timezones.
 */
export const parseLocalDate = (dateStr: string): Date => {
  const clean = (dateStr || '').split('T')[0];
  const parts = clean.split('-').map(Number);
  if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  const fallback = new Date(dateStr);
  return isNaN(fallback.getTime()) ? new Date() : fallback;
};

export const getWeekRange = (dateStr: string) => {
  const d = parseLocalDate(dateStr);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const start = new Date(d.getFullYear(), d.getMonth(), diff);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  return {
    start: getLocalDateString(start),
    end: getLocalDateString(end),
  };
};

export const getBrokenWeekRange = (dateStr: string) => {
  const d = parseLocalDate(dateStr);
  const day = d.getDay();
  // Week runs from Thursday (4) to Wednesday (3)
  const diffToThursday = day >= 4 ? 4 - day : -(day + 3);
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToThursday);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);

  return {
    start: getLocalDateString(start),
    end: getLocalDateString(end),
  };
};

/**
 * Safely formats YYYY-MM-DD to DD/MM/YYYY without UTC timezone day shifts.
 */
export const formatDateVN = (dateStr?: string): string => {
  if (!dateStr) return '';
  const clean = dateStr.split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
};

/**
 * Safely formats YYYY-MM-DD to DD/MM without UTC timezone day shifts.
 */
export const formatDateVNShort = (dateStr?: string): string => {
  if (!dateStr) return '';
  const clean = dateStr.split('T')[0];
  const parts = clean.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}`;
  }
  return dateStr;
};
