import { Customer, ExternalCarrier, Trip } from '../types';
import { getTripKg } from './calculations';
import { DEFAULT_WAREHOUSE_COORDS } from './distance';

export interface ExternalPlatformSpec {
  id: 'lalamove' | 'ahamove' | 'logivan' | 'ecotruck';
  name: string;
  tagline: string;
  minTon: number;
  maxTon: number;
  vehicleExamples: string[];
  strengths: string;
  bookingChannel: string;
  portalUrl: string;
  speedNote: string;
}

export const EXTERNAL_PLATFORM_CATALOG: ExternalPlatformSpec[] = [
  {
    id: 'lalamove',
    name: 'Lalamove',
    tagline: 'App gọi xe tải nhẹ & Van siêu tốc nội đô / liên tỉnh gần',
    minTon: 0.3,
    maxTon: 2.5,
    vehicleExamples: ['Xe Van 500kg–1T', 'Xe Tải 1.25T', 'Xe Tải 2T'],
    strengths: 'Có xe ngay sau 15–30 phút, theo dõi GPS trực tiếp, phù hợp giao gấp nội thành & vùng ven.',
    bookingChannel: 'Đặt qua Web / App Lalamove',
    portalUrl: 'https://web.lalamove.com/',
    speedNote: '15–30 phút có tài xế nhận đơn'
  },
  {
    id: 'ahamove',
    name: 'Ahamove',
    tagline: 'Giao hàng xe tải nhỏ, xe ba gác & bán tải linh hoạt',
    minTon: 0.3,
    maxTon: 2.5,
    vehicleExamples: ['Xe Ba gác / Van 500kg', 'Xe Tải 1T–1.5T', 'Xe Tải 2T'],
    strengths: 'Giá cạnh tranh cho đơn ngắn < 40km, dễ điều động giờ cao điểm hoặc hẻm vừa.',
    bookingChannel: 'Đặt qua Web / App Ahamove',
    portalUrl: 'https://app.ahamove.com/',
    speedNote: '20–40 phút nhận cuốc'
  },
  {
    id: 'logivan',
    name: 'Logivan',
    tagline: 'Sàn kết nối xe tải trung – nặng & hàng đi tỉnh',
    minTon: 2.0,
    maxTon: 18,
    vehicleExamples: ['Xe Tải 2.5T', 'Xe Tải 3.5T–5T', 'Xe Tải 8T–15T'],
    strengths: 'Tận dụng xe chiều về giá tốt cho đơn >= 2.5 tấn đi tỉnh / KCN.',
    bookingChannel: 'Gửi đơn báo giá trên Sàn Logivan',
    portalUrl: 'https://www.logivan.com/',
    speedNote: 'Nhận báo giá sau 15–45 phút'
  },
  {
    id: 'ecotruck',
    name: 'EcoTruck',
    tagline: 'Mạng lưới xe tải lớn & đầu kéo B2B chuyên tuyến',
    minTon: 4.5,
    maxTon: 32,
    vehicleExamples: ['Xe Tải 5T–8T', 'Xe Tải 10T–15T', 'Container / Đầu kéo'],
    strengths: 'Phù hợp đơn hàng lớn, hợp đồng doanh nghiệp, chứng từ & kiểm soát lộ trình chặt chẽ.',
    bookingChannel: 'Đặt qua Portal / Điều phối EcoTruck',
    portalUrl: 'https://ecotruck.vn/',
    speedNote: 'Điều xe theo khung giờ / hợp đồng'
  }
];

export interface RecommendedVehicleTier {
  tierCode: 'van_1t' | 'truck_2_5t' | 'truck_5t' | 'truck_8_15t';
  tierLabel: string;
  suggestedTruckTon: number;
  cargoKg: number;
  cargoTons: number;
  recommendedTonsWithMargin: number;
  reason: string;
}

export function getRecommendedExternalTiers(
  kg: number,
  maxCustomerTonnageTon?: number
): RecommendedVehicleTier {
  const safeKg = Math.max(0, Number(kg) || 0);
  const cargoTons = Number((safeKg / 1000).toFixed(2));
  const withMargin = Number(((safeKg * 1.15) / 1000).toFixed(2));

  let tier: RecommendedVehicleTier;
  if (withMargin <= 1.0) {
    tier = {
      tierCode: 'van_1t',
      tierLabel: 'Xe Van / Tải nhỏ 500kg – 1 Tấn',
      suggestedTruckTon: 1.0,
      cargoKg: safeKg,
      cargoTons,
      recommendedTonsWithMargin: withMargin,
      reason: 'Hàng nhẹ <= 1 tấn (đã tính +15% dự phòng tải), phù hợp gọi xe app nhanh nội đô.'
    };
  } else if (withMargin <= 2.5) {
    tier = {
      tierCode: 'truck_2_5t',
      tierLabel: 'Xe Tải 1.5 – 2.5 Tấn',
      suggestedTruckTon: 2.5,
      cargoKg: safeKg,
      cargoTons,
      recommendedTonsWithMargin: withMargin,
      reason: 'Phân khúc tải nhẹ 1.5–2.5T vào được đa số đường cấm tải giờ thấp điểm, dễ kiếm xe qua app hoặc nhà xe vệ tinh.'
    };
  } else if (withMargin <= 5.0) {
    tier = {
      tierCode: 'truck_5t',
      tierLabel: 'Xe Tải Trung 3.5 – 5 Tấn',
      suggestedTruckTon: 5.0,
      cargoKg: safeKg,
      cargoTons,
      recommendedTonsWithMargin: withMargin,
      reason: 'Đơn tầm trung 3–5 tấn, nên ưu tiên Nhà xe vệ tinh / Chành xe hoặc sàn Logivan để có cước tốt hơn app giao nhanh.'
    };
  } else {
    tier = {
      tierCode: 'truck_8_15t',
      tierLabel: 'Xe Tải Nặng 8 – 15+ Tấn',
      suggestedTruckTon: withMargin <= 8 ? 8 : 15,
      cargoKg: safeKg,
      cargoTons,
      recommendedTonsWithMargin: withMargin,
      reason: 'Đơn hàng khối lượng lớn >= 5 tấn, cần xe tải lớn hoặc xe ghép chuyến từ Nhà xe vệ tinh / Logivan / EcoTruck.'
    };
  }

  if (maxCustomerTonnageTon && maxCustomerTonnageTon > 0 && tier.suggestedTruckTon > maxCustomerTonnageTon) {
    tier.reason += ` Lưu ý: điểm giao giới hạn xe tối đa ${maxCustomerTonnageTon}T — cân nhắc tách chuyến hoặc dùng xe nhỏ hơn.`;
  }

  return tier;
}

export function matchExternalPlatforms(kg: number): {
  recommended: ExternalPlatformSpec[];
  others: ExternalPlatformSpec[];
} {
  const recommendedTons = Math.max(0.5, (Math.max(0, kg) * 1.15) / 1000);
  const recommended: ExternalPlatformSpec[] = [];
  const others: ExternalPlatformSpec[] = [];

  for (const p of EXTERNAL_PLATFORM_CATALOG) {
    if (recommendedTons >= p.minTon && recommendedTons <= p.maxTon) {
      recommended.push(p);
    } else {
      others.push(p);
    }
  }

  if (recommended.length === 0) {
    return { recommended: [EXTERNAL_PLATFORM_CATALOG[2]], others: EXTERNAL_PLATFORM_CATALOG.filter((_, idx) => idx !== 2) };
  }
  return { recommended, others };
}

export function matchSavedExternalCarriers(
  carriers: ExternalCarrier[],
  kg: number
): ExternalCarrier[] {
  const cargoTons = Math.max(0.1, kg / 1000);
  const active = (carriers || []).filter(c => c.status === 'active');

  return [...active].sort((a, b) => {
    const aMatch = cargoTons >= (a.minTonnageTon || 0) && cargoTons <= (a.maxTonnageTon || 99) ? 1 : 0;
    const bMatch = cargoTons >= (b.minTonnageTon || 0) && cargoTons <= (b.maxTonnageTon || 99) ? 1 : 0;
    if (aMatch !== bMatch) return bMatch - aMatch;
    if (Boolean(a.isFavorite) !== Boolean(b.isFavorite)) return a.isFavorite ? -1 : 1;
    return (b.rating || 0) - (a.rating || 0);
  });
}

export function estimateExternalCarrierCost(kg: number, distanceKm: number): {
  minVnd: number;
  maxVnd: number;
  tierCode: RecommendedVehicleTier['tierCode'];
  tierLabel: string;
} {
  const tier = getRecommendedExternalTiers(kg);
  const safeDist = Math.max(1, Number(distanceKm) || 1);

  let openingFee = 160000;
  let openingKm = 4;
  let perKmMin = 11000;
  let perKmMax = 14000;

  if (tier.tierCode === 'truck_2_5t') {
    openingFee = 280000;
    openingKm = 4;
    perKmMin = 15000;
    perKmMax = 19500;
  } else if (tier.tierCode === 'truck_5t') {
    openingFee = 480000;
    openingKm = 5;
    perKmMin = 21000;
    perKmMax = 27000;
  } else if (tier.tierCode === 'truck_8_15t') {
    openingFee = 950000;
    openingKm = 10;
    perKmMin = 28000;
    perKmMax = 36000;
  }

  const extraKm = Math.max(0, safeDist - openingKm);
  const minVnd = Math.round((openingFee + extraKm * perKmMin) / 10000) * 10000;
  const maxVnd = Math.round((openingFee * 1.15 + extraKm * perKmMax) / 10000) * 10000;

  return {
    minVnd,
    maxVnd,
    tierCode: tier.tierCode,
    tierLabel: tier.tierLabel
  };
}

export function formatWarehouseLabel(wh?: string): string {
  if (!wh) return DEFAULT_WAREHOUSE_COORDS.name + ' (' + DEFAULT_WAREHOUSE_COORDS.address + ')';
  const low = wh.toLowerCase();
  if (low.includes('long')) return 'Kho Long Thành (Đồng Nai)';
  if (low.includes('cat') || low.includes('cát')) return 'Kho Cát Lái (TP.HCM)';
  if (low.includes('tan') || low.includes('tân')) return 'Kho Tân Tạo (Bình Tân)';
  return wh;
}

export function buildExternalBookingZaloText(params: {
  trip: Trip;
  customer?: Customer;
  kg?: number;
  pickupWarehouse?: string;
}): string {
  const { trip, customer, pickupWarehouse } = params;
  const kg = params.kg ?? getTripKg(trip);
  const tons = (kg / 1000).toFixed(2);
  const tier = getRecommendedExternalTiers(kg, customer?.maxTonnageTon);
  const distKm = customer?.distanceKm || 0;

  const dateParts = (trip.date || '').split('-');
  const dateDisplay = dateParts.length === 3 ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}` : trip.date;

  const lat = customer?.googleLat ?? customer?.lat;
  const lng = customer?.googleLng ?? customer?.lng;
  const mapUrl =
    typeof lat === 'number' && typeof lng === 'number'
      ? `https://www.google.com/maps?q=${lat},${lng}`
      : customer?.address
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(customer.address)}`
        : '';

  const unitLabel = trip.unitType === 'bao20' ? 'bao 20kg' : (trip.unitType === 'tui' ? 'túi' : 'bao 25kg');
  const lines = [
    `[CẦN THUÊ XE GIAO GẤP - ${dateDisplay}]`,
    `• Loại xe cần: ${tier.tierLabel}`,
    `• Hàng hóa: ${trip.bags.toLocaleString('vi-VN')} ${unitLabel} (~${tons} tấn / ${kg.toLocaleString('vi-VN')} kg)`,
    `• Điểm lấy hàng: ${formatWarehouseLabel(pickupWarehouse || trip.warehouse)}`,
    `• Điểm giao hàng: ${customer?.name || trip.customerName || 'Khách hàng'}`,
    `• Địa chỉ giao: ${customer?.address || 'Xem chi tiết với điều phối'}${distKm > 0 ? ` (~${distKm} km)` : ''}`
  ];

  if (mapUrl) {
    lines.push(`• Định vị Maps: ${mapUrl}`);
  }
  if (customer?.maxTonnageTon) {
    lines.push(`• Giới hạn tải đường: Tối đa ${customer.maxTonnageTon} Tấn`);
  }
  if (customer?.deliveryNotes) {
    lines.push(`• Lưu ý đường/cổng: ${customer.deliveryNotes}`);
  }
  if (trip.note) {
    lines.push(`• Ghi chú chuyến: ${trip.note}`);
  }
  lines.push('=> Vui lòng phản hồi báo giá + gửi Tên tài xế, SĐT & Biển số xe để kho làm Phiếu Xuất Kho.');

  return lines.join('\n');
}
