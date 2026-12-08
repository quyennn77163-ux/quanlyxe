import { Vehicle } from '../types';

export type TruckTonnageGroupKey = 'light' | 'medium' | 'heavy';
export type VehicleDisplayGroupKey = TruckTonnageGroupKey | 'container' | 'passenger';

export interface TonnageGroupInfo {
  key: VehicleDisplayGroupKey;
  truckGroupKey?: TruckTonnageGroupKey;
  name: string;
  shortName: string;
  badgeLabel: string;
  description: string;
  // Tailwind color classes
  badgeClass: string;
  pillClass: string;
  borderLeftClass: string;
  dotColorClass: string;
  accentTextClass: string;
  iconBgClass: string;
  hex: string;
}

/**
 * Categorize a truck by its tonnage:
 * - Nhóm tải trọng thấp: dưới 3 tấn (< 3T)
 * - Nhóm tải trọng vừa: từ 8 tấn đổ xuống tới 3 tấn (3T <= ton < 8T)
 * - Nhóm tải trọng nặng: từ 8 tấn trở lên (>= 8T)
 */
export function getTruckTonnageGroup(tonnageTon: number = 0): TonnageGroupInfo {
  if (tonnageTon < 3) {
    return {
      key: 'light',
      truckGroupKey: 'light',
      name: 'Tải trọng thấp (Dưới 3 tấn)',
      shortName: 'Tải thấp',
      badgeLabel: '🪶 Tải thấp (<3T)',
      description: 'Xe tải nhẹ dưới 3 tấn chở hàng nội đô, linh hoạt tuyến đường hẹp',
      badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border-teal-300 dark:border-teal-800',
      pillClass: 'bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300 border-teal-200 dark:border-teal-800',
      borderLeftClass: 'border-l-4 border-l-teal-500',
      dotColorClass: 'bg-teal-500',
      accentTextClass: 'text-teal-600 dark:text-teal-400',
      iconBgClass: 'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300',
      hex: '#0d9488' // Teal
    };
  }

  if (tonnageTon < 8) {
    return {
      key: 'medium',
      truckGroupKey: 'medium',
      name: 'Tải trọng vừa (3 - 8 tấn)',
      shortName: 'Tải vừa',
      badgeLabel: '📦 Tải vừa (3-8T)',
      description: 'Xe tải trung từ 3T đến dưới 8T phục vụ chở hàng nhà máy, giao liên tỉnh',
      badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-300 dark:border-blue-800',
      pillClass: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200 dark:border-blue-800',
      borderLeftClass: 'border-l-4 border-l-blue-500',
      dotColorClass: 'bg-blue-500',
      accentTextClass: 'text-blue-600 dark:text-blue-400',
      iconBgClass: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
      hex: '#2563eb' // Blue
    };
  }

  return {
    key: 'heavy',
    truckGroupKey: 'heavy',
    name: 'Tải trọng nặng (Từ 8 tấn trở lên)',
    shortName: 'Tải nặng',
    badgeLabel: '🛡️ Tải nặng (≥8T)',
    description: 'Xe tải nặng từ 8T trở lên (8T, 14T 3 chân), tải trọng lớn chuyên tuyến dài',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800',
    pillClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    borderLeftClass: 'border-l-4 border-l-indigo-600',
    dotColorClass: 'bg-indigo-600',
    accentTextClass: 'text-indigo-600 dark:text-indigo-400',
    iconBgClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
    hex: '#4f46e5' // Indigo
  };
}

/**
 * Get comprehensive display info for any vehicle (Truck by tonnage group, Container, Passenger)
 */
export function getVehicleDisplayGroup(vehicle: Vehicle): TonnageGroupInfo {
  const cat = vehicle.vehicleCategory || 'truck';

  if (cat === 'container') {
    return {
      key: 'container',
      name: 'Xe Đầu Kéo Container',
      shortName: 'Xe Cont',
      badgeLabel: '🚛 Xe Cont (Đầu kéo)',
      description: 'Xe đầu kéo container kéo rơ-moóc 40ft/20ft',
      badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-300 dark:border-purple-800',
      pillClass: 'bg-purple-50 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300 border-purple-200 dark:border-purple-800',
      borderLeftClass: 'border-l-4 border-l-purple-500',
      dotColorClass: 'bg-purple-500',
      accentTextClass: 'text-purple-600 dark:text-purple-400',
      iconBgClass: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
      hex: '#9333ea'
    };
  }

  if (cat === 'passenger') {
    return {
      key: 'passenger',
      name: 'Xe Du Lịch',
      shortName: 'Du Lịch',
      badgeLabel: '🚗 Xe Du Lịch',
      description: 'Xe du lịch chở cán bộ, đối tác & công tác nội bộ',
      badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
      pillClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      borderLeftClass: 'border-l-4 border-l-emerald-500',
      dotColorClass: 'bg-emerald-500',
      accentTextClass: 'text-emerald-600 dark:text-emerald-400',
      iconBgClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
      hex: '#10b981'
    };
  }

  // Truck by tonnage group with exact tonnage display
  const base = getTruckTonnageGroup(vehicle.tonnageTon);
  const ton = vehicle.tonnageTon;
  const range = base.key === 'light' ? '<3T' : (base.key === 'medium' ? '3-8T' : '≥8T');
  const icon = base.key === 'light' ? '🪶' : (base.key === 'medium' ? '📦' : '🛡️');

  return {
    ...base,
    badgeLabel: ton ? `${icon} ${ton} Tấn (${range})` : base.badgeLabel
  };
}
