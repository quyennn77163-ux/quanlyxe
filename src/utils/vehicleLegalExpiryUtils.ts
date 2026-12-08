import { Vehicle } from '../types';

export type LegalDocType = 'registration' | 'insurance' | 'roadFee';

export type LegalUrgency = 'overdue' | 'critical' | 'warning' | 'safe' | 'unspecified';

export interface LegalDocStatus {
  type: LegalDocType;
  label: string;
  shortLabel: string;
  dateStr?: string;
  daysRemaining: number | null;
  urgency: LegalUrgency;
  badgeText: string;
}

export interface VehicleLegalReport {
  vehicle: Vehicle;
  overallUrgency: LegalUrgency;
  highestPriorityDays: number | null;
  hasAttentionNeeded: boolean;
  registration: LegalDocStatus;
  insurance: LegalDocStatus;
  roadFee: LegalDocStatus;
  items: LegalDocStatus[];
}

export interface FleetLegalSummary {
  totalVehicles: number;
  attentionCount: number; // overdue + critical + warning
  overdueVehiclesCount: number;
  criticalVehiclesCount: number;
  warningVehiclesCount: number;
  safeVehiclesCount: number;
  registrationDueCount: number;
  insuranceDueCount: number;
  roadFeeDueCount: number;
  reports: VehicleLegalReport[];
}

/**
 * Calculates calendar days difference from today to the target YYYY-MM-DD
 */
export function calculateDaysRemaining(targetDateStr?: string): number | null {
  if (!targetDateStr) return null;
  const parts = targetDateStr.split('-');
  if (parts.length !== 3) return null;

  const target = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffTime = target.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Categorize urgency based on days remaining:
 * - <= 0: overdue (Quá hạn)
 * - 1..15: critical (Khẩn cấp)
 * - 16..30: warning (Cận hạn)
 * - > 30: safe (An toàn)
 */
export function getLegalUrgency(daysRemaining: number | null): LegalUrgency {
  if (daysRemaining === null) return 'unspecified';
  if (daysRemaining <= 0) return 'overdue';
  if (daysRemaining <= 15) return 'critical';
  if (daysRemaining <= 30) return 'warning';
  return 'safe';
}

export function formatDaysRemainingText(days: number | null, dateStr?: string): string {
  if (days === null || !dateStr) return 'Chưa cập nhật ngày';
  if (days < 0) return `Quá hạn ${Math.abs(days)} ngày`;
  if (days === 0) return 'Hết hạn hôm nay!';
  if (days === 1) return 'Còn 1 ngày (Ngày mai)';
  return `Còn ${days} ngày`;
}

export function evaluateDocStatus(
  type: LegalDocType,
  label: string,
  shortLabel: string,
  dateStr?: string
): LegalDocStatus {
  const days = calculateDaysRemaining(dateStr);
  const urgency = getLegalUrgency(days);
  const badgeText = formatDaysRemainingText(days, dateStr);

  return {
    type,
    label,
    shortLabel,
    dateStr,
    daysRemaining: days,
    urgency,
    badgeText
  };
}

const URGENCY_RANK: Record<LegalUrgency, number> = {
  overdue: 0,
  critical: 1,
  warning: 2,
  unspecified: 3,
  safe: 4
};

export function evaluateVehicleLegal(vehicle: Vehicle): VehicleLegalReport {
  const registration = evaluateDocStatus('registration', 'Hạn Đăng Kiểm', 'Đăng kiểm', vehicle.registrationExpiryDate);
  const insurance = evaluateDocStatus('insurance', 'Hạn Bảo Hiểm TNDS/Vật Chất', 'Bảo hiểm', vehicle.insuranceExpiryDate);
  const roadFee = evaluateDocStatus('roadFee', 'Hạn Phí Bảo Trì Đường Bộ', 'Phí đường bộ', vehicle.roadFeeExpiryDate);

  const items = [registration, insurance, roadFee];

  // Determine overall urgency
  let highestUrgency: LegalUrgency = 'safe';
  let minDays: number | null = null;

  for (const item of items) {
    if (URGENCY_RANK[item.urgency] < URGENCY_RANK[highestUrgency]) {
      highestUrgency = item.urgency;
    }
    if (item.daysRemaining !== null) {
      if (minDays === null || item.daysRemaining < minDays) {
        minDays = item.daysRemaining;
      }
    }
  }

  const hasAttentionNeeded = highestUrgency === 'overdue' || highestUrgency === 'critical' || highestUrgency === 'warning';

  return {
    vehicle,
    overallUrgency: highestUrgency,
    highestPriorityDays: minDays,
    hasAttentionNeeded,
    registration,
    insurance,
    roadFee,
    items
  };
}

export function calculateFleetLegalSummary(vehicles: Vehicle[]): FleetLegalSummary {
  const reports = (vehicles || []).map(evaluateVehicleLegal);

  // Sort reports: Overdue first, then Critical, then Warning, then Safe
  reports.sort((a, b) => {
    const rankDiff = URGENCY_RANK[a.overallUrgency] - URGENCY_RANK[b.overallUrgency];
    if (rankDiff !== 0) return rankDiff;
    const daysA = a.highestPriorityDays ?? 9999;
    const daysB = b.highestPriorityDays ?? 9999;
    return daysA - daysB;
  });

  let overdueVehiclesCount = 0;
  let criticalVehiclesCount = 0;
  let warningVehiclesCount = 0;
  let safeVehiclesCount = 0;

  let registrationDueCount = 0;
  let insuranceDueCount = 0;
  let roadFeeDueCount = 0;

  reports.forEach(r => {
    if (r.overallUrgency === 'overdue') overdueVehiclesCount++;
    else if (r.overallUrgency === 'critical') criticalVehiclesCount++;
    else if (r.overallUrgency === 'warning') warningVehiclesCount++;
    else safeVehiclesCount++;

    if (r.registration.urgency === 'overdue' || r.registration.urgency === 'critical' || r.registration.urgency === 'warning') {
      registrationDueCount++;
    }
    if (r.insurance.urgency === 'overdue' || r.insurance.urgency === 'critical' || r.insurance.urgency === 'warning') {
      insuranceDueCount++;
    }
    if (r.roadFee.urgency === 'overdue' || r.roadFee.urgency === 'critical' || r.roadFee.urgency === 'warning') {
      roadFeeDueCount++;
    }
  });

  return {
    totalVehicles: vehicles.length,
    attentionCount: overdueVehiclesCount + criticalVehiclesCount + warningVehiclesCount,
    overdueVehiclesCount,
    criticalVehiclesCount,
    warningVehiclesCount,
    safeVehiclesCount,
    registrationDueCount,
    insuranceDueCount,
    roadFeeDueCount,
    reports
  };
}

export function getUrgencyBadgeStyle(urgency: LegalUrgency): {
  bg: string;
  text: string;
  border: string;
  dot: string;
  label: string;
} {
  switch (urgency) {
    case 'overdue':
      return {
        bg: 'bg-rose-100 dark:bg-rose-950/80',
        text: 'text-rose-700 dark:text-rose-300',
        border: 'border-rose-300 dark:border-rose-800',
        dot: 'bg-rose-500 animate-pulse',
        label: 'Đã Quá Hạn'
      };
    case 'critical':
      return {
        bg: 'bg-amber-100 dark:bg-amber-950/80',
        text: 'text-amber-800 dark:text-amber-300',
        border: 'border-amber-300 dark:border-amber-800',
        dot: 'bg-amber-500 animate-pulse',
        label: 'Khẩn Cấp (≤ 15 ngày)'
      };
    case 'warning':
      return {
        bg: 'bg-yellow-50 dark:bg-yellow-950/50',
        text: 'text-yellow-800 dark:text-yellow-300',
        border: 'border-yellow-200 dark:border-yellow-800',
        dot: 'bg-yellow-500',
        label: 'Cận Hạn (16-30 ngày)'
      };
    case 'safe':
      return {
        bg: 'bg-emerald-50 dark:bg-emerald-950/50',
        text: 'text-emerald-700 dark:text-emerald-300',
        border: 'border-emerald-200 dark:border-emerald-800',
        dot: 'bg-emerald-500',
        label: 'An Toàn (> 30 ngày)'
      };
    case 'unspecified':
    default:
      return {
        bg: 'bg-slate-100 dark:bg-slate-800',
        text: 'text-slate-600 dark:text-slate-400',
        border: 'border-slate-200 dark:border-slate-700',
        dot: 'bg-slate-400',
        label: 'Chưa Nhập Ngày'
      };
  }
}
