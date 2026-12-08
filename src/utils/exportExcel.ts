import * as XLSX from 'xlsx';
import { Trip, Customer, Helper } from '../types';
import { getTripKg } from './calculations';
import { formatWarehouseString, parseWarehouseString } from './warehouse';

// Format date string YYYY-MM-DD to DD/MM/YYYY
export function formatDateVi(dateStr?: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

// Helper to escape CSV cell content properly
function escapeCSV(val: any): string {
  if (val === null || val === undefined) return '""';
  const str = String(val);
  // If value contains comma, quotes, newline, escape it
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

// Download blob helper
function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Format unit type in Vietnamese
export function formatUnitTypeVi(unitType?: string): string {
  switch (unitType) {
    case 'bao20':
      return 'Bao 20kg';
    case 'tui':
      return 'Túi';
    case 'bao25':
    default:
      return 'Bao 25kg';
  }
}

// Format warehouse display
export function formatWarehouseVi(warehouseStr?: string): string {
  if (!warehouseStr) return 'Kho Sóng Thần 1';
  const parsed = parseWarehouseString(warehouseStr);
  const formatted = formatWarehouseString(parsed);
  return formatted || warehouseStr;
}

/**
 * EXPORT TRIPS TO EXCEL (.xlsx)
 */
export function exportTripsToExcel(
  trips: Trip[],
  customers: Customer[],
  helpers: Helper[],
  options?: {
    filename?: string;
    sheetName?: string;
    filterDescription?: string;
  }
) {
  if (!trips || trips.length === 0) {
    throw new Error('Không có chuyến xe nào để xuất dữ liệu.');
  }

  const custMap = new Map(customers.map(c => [c.id, c]));
  const helperMap = new Map(helpers.map(h => [h.id, h.name]));

  // Build rows data
  const rows: any[] = [];
  let totalBags = 0;
  let totalKg = 0;
  let totalKmRoundTrip = 0;

  trips.forEach((t, idx) => {
    const cust = custMap.get(t.customerId);
    const kg = getTripKg(t);
    const tons = Number((kg / 1000).toFixed(2));
    const distOneWay = cust?.distanceKm || 0;
    const distRoundTrip = distOneWay * 2;
    const bags = Number(t.bags) || 0;

    totalBags += bags;
    totalKg += kg;
    totalKmRoundTrip += distRoundTrip;

    // Resolve helper names
    const helperNames: string[] = [];
    if (t.helperIds && t.helperIds.length > 0) {
      t.helperIds.forEach(hid => {
        const name = helperMap.get(hid);
        if (name) helperNames.push(name);
      });
    }
    if (t.helperId && !helperNames.length) {
      const name = helperMap.get(t.helperId);
      if (name) helperNames.push(name);
    }

    rows.push({
      'STT': idx + 1,
      'Ngày chạy': formatDateVi(t.date),
      'Tài xế': t.driver || 'Chưa xếp xe',
      'Đầu xe / Biển số': t.vehicle || '',
      'Chuyến': `C${t.tripNumber || 1}`,
      'Mã KH': cust?.code || '',
      'Tên khách hàng': cust?.name || t.customerName || 'Chưa chọn',
      'Địa chỉ giao hàng': cust?.address || '',
      'Kho xuất hàng': formatWarehouseVi(t.warehouse),
      'Quy cách bao': formatUnitTypeVi(t.unitType),
      'Số bao': bags,
      'Khối lượng (Kg)': kg,
      'Khối lượng (Tấn)': tons,
      'Cự ly 1 chiều (KM)': distOneWay,
      'Cự ly khứ hồi (KM)': distRoundTrip,
      'Phụ xe / Lơ xe': helperNames.join(', '),
      'Trung chuyển': t.isTransfer ? 'Có' : 'Không',
      'Tài xế nhận TC': t.transferDriver || '',
      'Ghi chú': t.note || ''
    });
  });

  // Summary row
  rows.push({
    'STT': 'TỔNG CỘNG',
    'Ngày chạy': '',
    'Tài xế': `${trips.length} chuyến`,
    'Đầu xe / Biển số': '',
    'Chuyến': '',
    'Mã KH': '',
    'Tên khách hàng': '',
    'Địa chỉ giao hàng': '',
    'Kho xuất hàng': '',
    'Quy cách bao': '',
    'Số bao': totalBags,
    'Khối lượng (Kg)': totalKg,
    'Khối lượng (Tấn)': Number((totalKg / 1000).toFixed(2)),
    'Cự ly 1 chiều (KM)': '',
    'Cự ly khứ hồi (KM)': totalKmRoundTrip,
    'Phụ xe / Lơ xe': '',
    'Trung chuyển': '',
    'Tài xế nhận TC': '',
    'Ghi chú': ''
  });

  const ws = XLSX.utils.json_to_sheet(rows);

  // Auto-fit column widths
  const colKeys = Object.keys(rows[0] || {});
  const colWidths = colKeys.map(key => {
    let maxLen = key.length;
    rows.forEach(r => {
      const valStr = r[key] !== undefined && r[key] !== null ? String(r[key]) : '';
      if (valStr.length > maxLen) maxLen = valStr.length;
    });
    return { wch: Math.min(Math.max(maxLen + 3, 10), 45) };
  });
  ws['!cols'] = colWidths;

  const wb = XLSX.utils.book_new();
  const sheetName = options?.sheetName || 'Danh Sách Chuyến';
  XLSX.utils.book_append_sheet(wb, ws, sheetName.substring(0, 31));

  const filename = options?.filename || `Danh_Sach_Chuyen_Xe_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, filename);
}

/**
 * EXPORT TRIPS TO CSV (.csv with UTF-8 BOM)
 */
export function exportTripsToCSV(
  trips: Trip[],
  customers: Customer[],
  helpers: Helper[],
  options?: {
    filename?: string;
  }
) {
  if (!trips || trips.length === 0) {
    throw new Error('Không có chuyến xe nào để xuất dữ liệu.');
  }

  const custMap = new Map(customers.map(c => [c.id, c]));
  const helperMap = new Map(helpers.map(h => [h.id, h.name]));

  const headers = [
    'STT',
    'Ngày chạy',
    'Tài xế',
    'Đầu xe / Biển số',
    'Chuyến số',
    'Mã KH',
    'Tên khách hàng',
    'Địa chỉ giao hàng',
    'Kho xuất',
    'Quy cách bao',
    'Số bao',
    'Khối lượng (Kg)',
    'Khối lượng (Tấn)',
    'Cự ly 1 chiều (KM)',
    'Cự ly khứ hồi (KM)',
    'Phụ xe / Lơ xe',
    'Trung chuyển',
    'Tài xế nhận TC',
    'Ghi chú'
  ];

  let totalBags = 0;
  let totalKg = 0;
  let totalKmRoundTrip = 0;

  const lines: string[] = [headers.map(escapeCSV).join(',')];

  trips.forEach((t, idx) => {
    const cust = custMap.get(t.customerId);
    const kg = getTripKg(t);
    const tons = Number((kg / 1000).toFixed(2));
    const distOneWay = cust?.distanceKm || 0;
    const distRoundTrip = distOneWay * 2;
    const bags = Number(t.bags) || 0;

    totalBags += bags;
    totalKg += kg;
    totalKmRoundTrip += distRoundTrip;

    const helperNames: string[] = [];
    if (t.helperIds && t.helperIds.length > 0) {
      t.helperIds.forEach(hid => {
        const name = helperMap.get(hid);
        if (name) helperNames.push(name);
      });
    }
    if (t.helperId && !helperNames.length) {
      const name = helperMap.get(t.helperId);
      if (name) helperNames.push(name);
    }

    const row = [
      idx + 1,
      formatDateVi(t.date),
      t.driver || 'Chưa xếp xe',
      t.vehicle || '',
      `C${t.tripNumber || 1}`,
      cust?.code || '',
      cust?.name || t.customerName || 'Chưa chọn',
      cust?.address || '',
      formatWarehouseVi(t.warehouse),
      formatUnitTypeVi(t.unitType),
      bags,
      kg,
      tons,
      distOneWay,
      distRoundTrip,
      helperNames.join(', '),
      t.isTransfer ? 'Có' : 'Không',
      t.transferDriver || '',
      t.note || ''
    ];

    lines.push(row.map(escapeCSV).join(','));
  });

  // Summary row
  const summaryRow = [
    'TỔNG CỘNG',
    '',
    `${trips.length} chuyến`,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    totalBags,
    totalKg,
    Number((totalKg / 1000).toFixed(2)),
    '',
    totalKmRoundTrip,
    '',
    '',
    '',
    ''
  ];
  lines.push(summaryRow.map(escapeCSV).join(','));

  // Prepend UTF-8 BOM so Excel opens Vietnamese characters without garbled font
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const filename = options?.filename || `Danh_Sach_Chuyen_Xe_${new Date().toISOString().split('T')[0]}.csv`;
  downloadFile(blob, filename);
}

/**
 * EXPORT DRIVER RECONCILIATION TO EXCEL (.xlsx)
 * Supports multiple sheets:
 * Sheet 1: Tổng Hợp KPI Tài Xế / Đầu Xe
 * Sheet 2: Lịch Sử Đối Soát Theo Thời Gian
 * Sheet 3: Chi Tiết Các Chuyến Xe
 */
export function exportDriverReconciliationToExcel(params: {
  kpiDataList: Array<{ name: string; trips: number; bags: number; kg: number; km: number; tons: number }>;
  historyData: Array<{ label: string; trips: number; bags: number; kg: number; km: number; tripList: Trip[] }>;
  trips: Trip[];
  customers: Customer[];
  helpers: Helper[];
  groupMode?: 'driver' | 'vehicle';
  filterPeriodLabel?: string;
  selectedDriver?: string;
  selectedCustomerName?: string;
  dieselPriceVnd?: number;
  defaultFuelRateL100Km?: number;
  filename?: string;
}) {
  const {
    kpiDataList,
    historyData,
    trips,
    customers,
    helpers,
    groupMode = 'driver',
    filterPeriodLabel = 'Toàn bộ thời gian',
    selectedDriver,
    selectedCustomerName,
    dieselPriceVnd = 21500,
    defaultFuelRateL100Km = 14,
    filename
  } = params;

  const wb = XLSX.utils.book_new();

  // === SHEET 1: TỔNG HỢP KPI ===
  const kpiRows: any[] = [];
  let totalKpiTrips = 0;
  let totalKpiBags = 0;
  let totalKpiKg = 0;
  let totalKpiKm = 0;
  let totalKpiFuelLiters = 0;
  let totalKpiFuelCost = 0;

  kpiDataList.forEach((item, idx) => {
    const estLiters = Math.round((item.km / 100) * defaultFuelRateL100Km);
    const estFuelCost = estLiters * dieselPriceVnd;

    totalKpiTrips += item.trips;
    totalKpiBags += item.bags;
    totalKpiKg += item.kg;
    totalKpiKm += item.km;
    totalKpiFuelLiters += estLiters;
    totalKpiFuelCost += estFuelCost;

    kpiRows.push({
      'STT': idx + 1,
      [groupMode === 'vehicle' ? 'Đầu xe / Biển số' : 'Tài xế']: item.name,
      'Số chuyến': item.trips,
      'Tổng bao': item.bags,
      'Khối lượng (Kg)': item.kg,
      'Khối lượng (Tấn)': item.tons,
      'Tổng KM chạy': Math.round(item.km),
      'Định mức dầu ước tính (Lít)': estLiters,
      'Chi phí dầu ước tính (VNĐ)': estFuelCost
    });
  });

  kpiRows.push({
    'STT': 'TỔNG CỘNG',
    [groupMode === 'vehicle' ? 'Đầu xe / Biển số' : 'Tài xế']: `${kpiDataList.length} đối tượng`,
    'Số chuyến': totalKpiTrips,
    'Tổng bao': totalKpiBags,
    'Khối lượng (Kg)': totalKpiKg,
    'Khối lượng (Tấn)': Number((totalKpiKg / 1000).toFixed(2)),
    'Tổng KM chạy': Math.round(totalKpiKm),
    'Định mức dầu ước tính (Lít)': totalKpiFuelLiters,
    'Chi phí dầu ước tính (VNĐ)': totalKpiFuelCost
  });

  const wsKpi = XLSX.utils.json_to_sheet(kpiRows);
  const kpiCols = Object.keys(kpiRows[0] || {}).map(k => ({ wch: Math.max(k.length + 3, 14) }));
  wsKpi['!cols'] = kpiCols;
  XLSX.utils.book_append_sheet(wb, wsKpi, 'Tong_Hop_KPI');

  // === SHEET 2: LỊCH SỬ ĐỐI SOÁT THEO THỜI GIAN ===
  if (historyData && historyData.length > 0) {
    const historyRows: any[] = [];
    let histTotalTrips = 0;
    let histTotalBags = 0;
    let histTotalKm = 0;

    historyData.forEach((h, idx) => {
      histTotalTrips += h.trips;
      histTotalBags += h.bags;
      histTotalKm += h.km;

      historyRows.push({
        'STT': idx + 1,
        'Kỳ / Thời gian': h.label,
        'Lọc tài xế': selectedDriver || 'Tất cả tài xế',
        'Lọc khách hàng': selectedCustomerName || 'Tất cả khách hàng',
        'Tổng chuyến': h.trips,
        'Tổng bao': h.bags,
        'Khối lượng (Tấn)': Number((h.kg / 1000).toFixed(2)),
        'Tổng KM': Math.round(h.km)
      });
    });

    historyRows.push({
      'STT': 'TỔNG CỘNG',
      'Kỳ / Thời gian': `${historyData.length} chu kỳ`,
      'Lọc tài xế': '',
      'Lọc khách hàng': '',
      'Tổng chuyến': histTotalTrips,
      'Tổng bao': histTotalBags,
      'Khối lượng (Tấn)': '',
      'Tổng KM': Math.round(histTotalKm)
    });

    const wsHist = XLSX.utils.json_to_sheet(historyRows);
    const histCols = Object.keys(historyRows[0] || {}).map(k => ({ wch: Math.max(k.length + 3, 14) }));
    wsHist['!cols'] = histCols;
    XLSX.utils.book_append_sheet(wb, wsHist, 'Lich_Su_Doi_Soat');
  }

  // === SHEET 3: CHI TIẾT CÁC CHUYẾN XE TRONG KỲ ===
  if (trips && trips.length > 0) {
    const custMap = new Map(customers.map(c => [c.id, c]));
    const helperMap = new Map(helpers.map(h => [h.id, h.name]));
    const tripRows: any[] = [];

    trips.forEach((t, idx) => {
      const cust = custMap.get(t.customerId);
      const kg = getTripKg(t);
      const distOneWay = cust?.distanceKm || 0;
      const helperNames = (t.helperIds || []).map(id => helperMap.get(id)).filter(Boolean);
      if (t.helperId && !helperNames.length) {
        const n = helperMap.get(t.helperId);
        if (n) helperNames.push(n);
      }

      tripRows.push({
        'STT': idx + 1,
        'Ngày': formatDateVi(t.date),
        'Tài xế': t.driver,
        'Đầu xe': t.vehicle || '',
        'Chuyến': `C${t.tripNumber || 1}`,
        'Khách hàng': cust?.name || t.customerName || '',
        'Địa chỉ': cust?.address || '',
        'Kho xuất': formatWarehouseVi(t.warehouse),
        'Loại bao': formatUnitTypeVi(t.unitType),
        'Số bao': t.bags,
        'Khối lượng (Kg)': kg,
        'Khối lượng (Tấn)': Number((kg / 1000).toFixed(2)),
        'KM 1 chiều': distOneWay,
        'KM khứ hồi': distOneWay * 2,
        'Lơ xe': helperNames.join(', '),
        'Ghi chú': t.note || ''
      });
    });

    const wsTrips = XLSX.utils.json_to_sheet(tripRows);
    const tripCols = Object.keys(tripRows[0] || {}).map(k => ({ wch: Math.max(k.length + 3, 12) }));
    wsTrips['!cols'] = tripCols;
    XLSX.utils.book_append_sheet(wb, wsTrips, 'Chi_Tiet_Chuyen_Xe');
  }

  const outName = filename || `Doi_Soat_Tai_Xe_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, outName);
}

/**
 * EXPORT DRIVER RECONCILIATION TO CSV (.csv with UTF-8 BOM)
 */
export function exportDriverReconciliationToCSV(params: {
  kpiDataList: Array<{ name: string; trips: number; bags: number; kg: number; km: number; tons: number }>;
  historyData: Array<{ label: string; trips: number; bags: number; kg: number; km: number; tripList: Trip[] }>;
  groupMode?: 'driver' | 'vehicle';
  filterPeriodLabel?: string;
  selectedDriver?: string;
  selectedCustomerName?: string;
  dieselPriceVnd?: number;
  defaultFuelRateL100Km?: number;
  filename?: string;
}) {
  const {
    kpiDataList,
    historyData,
    groupMode = 'driver',
    filterPeriodLabel = 'Toàn bộ thời gian',
    selectedDriver,
    selectedCustomerName,
    dieselPriceVnd = 21500,
    defaultFuelRateL100Km = 14,
    filename
  } = params;

  const lines: string[] = [];

  // Title section
  lines.push(escapeCSV(`BÁO CÁO ĐỐI SOÁT & KPI ${groupMode === 'vehicle' ? 'ĐẦU XE' : 'TÀI XẾ'}`));
  lines.push(escapeCSV(`Kỳ đối soát: ${filterPeriodLabel} | Ngày xuất file: ${formatDateVi(new Date().toISOString().split('T')[0])}`));
  if (selectedDriver) lines.push(escapeCSV(`Lọc tài xế: ${selectedDriver}`));
  if (selectedCustomerName) lines.push(escapeCSV(`Lọc khách hàng: ${selectedCustomerName}`));
  lines.push(''); // blank row

  // KPI Table
  lines.push(escapeCSV(`--- 1. BẢNG TỔNG HỢP KPI (${groupMode === 'vehicle' ? 'ĐẦU XE' : 'TÀI XẾ'}) ---`));
  const kpiHeaders = [
    'STT',
    groupMode === 'vehicle' ? 'Đầu xe / Biển số' : 'Tài xế',
    'Số chuyến',
    'Tổng bao',
    'Khối lượng (Kg)',
    'Khối lượng (Tấn)',
    'Tổng KM chạy',
    'Định mức dầu ước tính (Lít)',
    'Chi phí dầu ước tính (VNĐ)'
  ];
  lines.push(kpiHeaders.map(escapeCSV).join(','));

  let totalTrips = 0;
  let totalBags = 0;
  let totalKg = 0;
  let totalKm = 0;
  let totalFuelLiters = 0;
  let totalFuelCost = 0;

  kpiDataList.forEach((item, idx) => {
    const estLiters = Math.round((item.km / 100) * defaultFuelRateL100Km);
    const estFuelCost = estLiters * dieselPriceVnd;

    totalTrips += item.trips;
    totalBags += item.bags;
    totalKg += item.kg;
    totalKm += item.km;
    totalFuelLiters += estLiters;
    totalFuelCost += estFuelCost;

    lines.push([
      idx + 1,
      item.name,
      item.trips,
      item.bags,
      item.kg,
      item.tons,
      Math.round(item.km),
      estLiters,
      estFuelCost
    ].map(escapeCSV).join(','));
  });

  lines.push([
    'TỔNG CỘNG',
    `${kpiDataList.length} đối tượng`,
    totalTrips,
    totalBags,
    totalKg,
    Number((totalKg / 1000).toFixed(2)),
    Math.round(totalKm),
    totalFuelLiters,
    totalFuelCost
  ].map(escapeCSV).join(','));

  lines.push(''); // blank row
  lines.push(escapeCSV('--- 2. LỊCH SỬ ĐỐI SOÁT THEO CHU KỲ ---'));
  const histHeaders = ['STT', 'Chu kỳ / Thời gian', 'Tổng chuyến', 'Tổng bao', 'Khối lượng (Tấn)', 'Tổng KM'];
  lines.push(histHeaders.map(escapeCSV).join(','));

  let histTotalTrips = 0;
  let histTotalBags = 0;
  let histTotalKm = 0;

  historyData.forEach((h, idx) => {
    histTotalTrips += h.trips;
    histTotalBags += h.bags;
    histTotalKm += h.km;

    lines.push([
      idx + 1,
      h.label,
      h.trips,
      h.bags,
      Number((h.kg / 1000).toFixed(2)),
      Math.round(h.km)
    ].map(escapeCSV).join(','));
  });

  lines.push([
    'TỔNG CỘNG',
    `${historyData.length} chu kỳ`,
    histTotalTrips,
    histTotalBags,
    '',
    Math.round(histTotalKm)
  ].map(escapeCSV).join(','));

  // UTF-8 BOM
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const outName = filename || `Doi_Soat_Tai_Xe_${new Date().toISOString().split('T')[0]}.csv`;
  downloadFile(blob, outName);
}

/**
 * Xuất kế hoạch dự báo bảo trì xe ra file Excel (.xlsx)
 */
export function exportMaintenanceForecastToExcel(
  forecasts: any[],
  summary: any,
  filename?: string
) {
  const wb = XLSX.utils.book_new();

  const detailRows = forecasts.map((f, idx) => {
    const urgencyLabel = f.urgency === 'overdue' 
      ? '🔴 Quá hạn' 
      : (f.urgency === 'critical' ? '🟠 Khẩn cấp (≤5 ngày)' : (f.urgency === 'warning' ? '🟡 Sắp đến hạn' : '🟢 An toàn'));

    return {
      'STT': idx + 1,
      'Biển số xe': f.vehicle.plate,
      'Tài xế phụ trách': f.vehicle.driverName || 'Chưa gán',
      'Hãng xe / Dòng xe': f.vehicle.model || f.brandStandard?.brandName || 'Xe tải',
      'Tải trọng (Tấn)': f.vehicle.tonnageTon,
      'Hạn đăng kiểm (xét xe)': formatDateVi(f.vehicle.registrationExpiryDate),
      'Odometer ban đầu (km)': f.vehicle.initialOdometerKm,
      'KM chuyến tích lũy (km)': f.totalTripsKm,
      'Odometer hiện tại (km)': f.currentOdometerKm,
      'Tốc độ chạy TB (km/ngày)': f.avgDailyKm,
      'Mốc bảo dưỡng hãng tiếp theo (km)': f.nextMilestoneKm,
      'Số KM còn lại (km)': f.remainingKm,
      'Số ngày dự kiến còn lại': f.forecastDays,
      'Ngày dự báo bảo dưỡng': formatDateVi(f.forecastDateStr),
      'Mức độ cấp thiết': urgencyLabel,
      'Gói định mức hãng': f.targetPackage?.levelName || '',
      'Hạng mục công việc chính': f.targetPackage?.summaryTitle || '',
      'Dự toán chi phí hãng (VNĐ)': f.targetPackage?.totalEstimatedCostVnd || 0,
      'Ghi chú kỹ thuật': f.targetPackage?.technicianNotes || ''
    };
  });

  const wsDetail = XLSX.utils.json_to_sheet(detailRows);
  wsDetail['!cols'] = [
    { wch: 6 },  // STT
    { wch: 14 }, // Biển số
    { wch: 18 }, // Tài xế
    { wch: 22 }, // Hãng xe
    { wch: 14 }, // Tải trọng
    { wch: 18 }, // Odo ban đầu
    { wch: 18 }, // KM chuyến
    { wch: 18 }, // Odo hiện tại
    { wch: 16 }, // Vận tốc TB
    { wch: 22 }, // Mốc tiếp theo
    { wch: 16 }, // KM còn lại
    { wch: 18 }, // Số ngày
    { wch: 18 }, // Ngày dự báo
    { wch: 18 }, // Cấp thiết
    { wch: 28 }, // Gói bảo dưỡng
    { wch: 32 }, // Hạng mục
    { wch: 20 }, // Chi phí
    { wch: 35 }  // Ghi chú
  ];
  XLSX.utils.book_append_sheet(wb, wsDetail, 'Du_Bao_Bao_Tri');

  const summaryRows = [
    { 'Chỉ tiêu': 'Tổng số phương tiện theo dõi', 'Giá trị': summary.totalVehicles },
    { 'Chỉ tiêu': 'Số xe QUÁ HẠN định mức hãng', 'Giá trị': summary.overdueCount },
    { 'Chỉ tiêu': 'Số xe CẬN HẠN KHẨN CẤP (≤5 ngày)', 'Giá trị': summary.criticalCount },
    { 'Chỉ tiêu': 'Số xe SẮP ĐẾN HẠN (≤14 ngày)', 'Giá trị': summary.warningCount },
    { 'Chỉ tiêu': 'Số xe trong trạng thái AN TOÀN', 'Giá trị': summary.normalCount },
    { 'Chỉ tiêu': 'Tốc độ lăn bánh TB toàn đội (km/ngày)', 'Giá trị': summary.fleetAvgDailyKm },
    { 'Chỉ tiêu': 'Tổng dự toán ngân sách bảo trì sắp tới (VNĐ)', 'Giá trị': summary.totalEstimatedMaintenanceBudgetVnd },
    { 'Chỉ tiêu': 'Thời điểm lập kế hoạch', 'Giá trị': new Date().toLocaleString('vi-VN') }
  ];
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 45 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Tong_Hop_Ke_Hoach');

  const outName = filename || `Du_Bao_Lich_Bao_Tri_Doi_Xe_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, outName);
}

/**
 * Xuất kế hoạch dự báo bảo trì xe ra file CSV (UTF-8)
 */
export function exportMaintenanceForecastToCSV(
  forecasts: any[],
  summary: any,
  filename?: string
) {
  const lines: string[] = [];

  lines.push(escapeCSV(`BÁO CÁO DỰ BÁO LỊCH BẢO TRÌ ĐỘI XE THEO ĐỊNH MỨC HÃNG`));
  lines.push(escapeCSV(`Ngày xuất: ${formatDateVi(new Date().toISOString().split('T')[0])}`));
  lines.push('');

  lines.push(escapeCSV('--- 1. TỔNG HỢP CHỈ TIÊU KẾ HOẠCH BẢO TRÌ ---'));
  lines.push([escapeCSV('Tổng số xe'), summary.totalVehicles].join(','));
  lines.push([escapeCSV('Xe quá hạn định mức hãng'), summary.overdueCount].join(','));
  lines.push([escapeCSV('Xe cận hạn khẩn cấp (≤5 ngày)'), summary.criticalCount].join(','));
  lines.push([escapeCSV('Xe sắp đến hạn (≤14 ngày)'), summary.warningCount].join(','));
  lines.push([escapeCSV('Xe an toàn'), summary.normalCount].join(','));
  lines.push([escapeCSV('Tốc độ lăn bánh TB (km/ngày)'), summary.fleetAvgDailyKm].join(','));
  lines.push([escapeCSV('Tổng ngân sách bảo trì dự toán (VNĐ)'), summary.totalEstimatedMaintenanceBudgetVnd].join(','));
  lines.push('');

  lines.push(escapeCSV('--- 2. BẢNG DỰ BÁO CHI TIẾT TỪNG XE ---'));
  const headers = [
    'STT',
    'Biển số xe',
    'Tài xế',
    'Hãng / Dòng xe',
    'Tải trọng (Tấn)',
    'Hạn đăng kiểm (xét xe)',
    'Odo hiện tại (km)',
    'Tốc độ (km/ngày)',
    'Mốc bảo dưỡng hãng tiếp theo (km)',
    'KM còn lại (km)',
    'Số ngày dự kiến',
    'Ngày dự báo',
    'Mức độ cấp thiết',
    'Gói bảo dưỡng',
    'Hạng mục chính',
    'Dự toán chi phí (VNĐ)'
  ];
  lines.push(headers.map(escapeCSV).join(','));

  forecasts.forEach((f, idx) => {
    const urgencyLabel = f.urgency === 'overdue' 
      ? 'Quá hạn' 
      : (f.urgency === 'critical' ? 'Khẩn cấp (<=5 ngày)' : (f.urgency === 'warning' ? 'Sắp đến hạn' : 'An toàn'));

    lines.push([
      idx + 1,
      f.vehicle.plate,
      f.vehicle.driverName || 'Chưa gán',
      f.vehicle.model || f.brandStandard?.brandName || 'Xe tải',
      f.vehicle.tonnageTon,
      formatDateVi(f.vehicle.registrationExpiryDate),
      f.currentOdometerKm,
      f.avgDailyKm,
      f.nextMilestoneKm,
      f.remainingKm,
      f.forecastDays,
      formatDateVi(f.forecastDateStr),
      urgencyLabel,
      f.targetPackage?.levelName || '',
      f.targetPackage?.summaryTitle || '',
      f.targetPackage?.totalEstimatedCostVnd || 0
    ].map(escapeCSV).join(','));
  });

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const outName = filename || `Du_Bao_Bao_Tri_${new Date().toISOString().split('T')[0]}.csv`;
  downloadFile(blob, outName);
}

