import * as XLSX from 'xlsx';
import { Trip, Customer, Helper, Vehicle, MaintenanceRecord, Driver } from '../types';
import { getTripKg } from './calculations';
import { formatWarehouseVi, formatDateVi } from './exportExcel';
import { calculateFleetMaintenanceForecast } from './maintenanceForecast';
import { calculateDriverKms } from './distance';

/**
 * Filter trips based on time range and optional driver/vehicle
 */
export function filterTripsForReport(
  trips: Trip[],
  filters: {
    timeMode: 'all' | 'this_month' | 'month' | 'range';
    selectedMonth?: string; // YYYY-MM
    startDate?: string;     // YYYY-MM-DD
    endDate?: string;       // YYYY-MM-DD
    driver?: string;        // 'all' or driver name
    vehicle?: string;       // 'all' or vehicle plate
  }
): Trip[] {
  const today = new Date();
  const currentMonthStr = today.toISOString().substring(0, 7);

  return trips.filter(t => {
    // Driver filter
    if (filters.driver && filters.driver !== 'all' && t.driver !== filters.driver) {
      return false;
    }

    // Vehicle filter
    if (filters.vehicle && filters.vehicle !== 'all' && t.vehicle !== filters.vehicle) {
      return false;
    }

    // Time filter
    if (filters.timeMode === 'all') return true;

    if (filters.timeMode === 'this_month') {
      return t.date && t.date.startsWith(currentMonthStr);
    }

    if (filters.timeMode === 'month') {
      const targetMonth = filters.selectedMonth || currentMonthStr;
      return t.date && t.date.startsWith(targetMonth);
    }

    if (filters.timeMode === 'range') {
      if (filters.startDate && t.date < filters.startDate) return false;
      if (filters.endDate && t.date > filters.endDate) return false;
      return true;
    }

    return true;
  });
}

/**
 * Filter maintenance records based on time range
 */
export function filterMaintenanceForReport(
  records: MaintenanceRecord[],
  filters: {
    timeMode: 'all' | 'this_month' | 'month' | 'range';
    selectedMonth?: string;
    startDate?: string;
    endDate?: string;
    vehiclePlate?: string;
  }
): MaintenanceRecord[] {
  const currentMonthStr = new Date().toISOString().substring(0, 7);

  return records.filter(r => {
    if (filters.vehiclePlate && filters.vehiclePlate !== 'all' && r.vehiclePlate !== filters.vehiclePlate) {
      return false;
    }

    if (filters.timeMode === 'all') return true;

    if (filters.timeMode === 'this_month') {
      return r.date && r.date.startsWith(currentMonthStr);
    }

    if (filters.timeMode === 'month') {
      const targetMonth = filters.selectedMonth || currentMonthStr;
      return r.date && r.date.startsWith(targetMonth);
    }

    if (filters.timeMode === 'range') {
      if (filters.startDate && r.date < filters.startDate) return false;
      if (filters.endDate && r.date > filters.endDate) return false;
      return true;
    }

    return true;
  });
}

/**
 * 1. EXPORT DRIVERS REPORT TO EXCEL (.xlsx)
 */
export function exportDriversReportToExcel(
  drivers: Driver[],
  trips: Trip[],
  customers: Customer[]
) {
  if (!drivers || drivers.length === 0) {
    throw new Error('Danh sách tài xế hiện đang trống.');
  }

  const driverKmsMap = calculateDriverKms(trips, customers);
  const driverTripsMap: Record<string, number> = {};
  trips.forEach(t => {
    const d = t.driver || 'Chưa xếp xe';
    driverTripsMap[d] = (driverTripsMap[d] || 0) + 1;
  });

  const rows = drivers.map((d, idx) => {
    const totalTrips = driverTripsMap[d.name] || 0;
    const totalKm = Math.round(driverKmsMap[d.name] || 0);
    const avgKmPerTrip = totalTrips > 0 ? Math.round(totalKm / totalTrips) : 0;

    return {
      'STT': idx + 1,
      'Họ và tên tài xế': d.name,
      'Số điện thoại': d.phone || 'Chưa có',
      'Số GPLX / Bằng lái': d.licenseNumber || 'Chưa cập nhật',
      'Xe phụ trách': d.defaultVehiclePlate || 'Linh hoạt',
      'Trạng thái': d.status === 'active' ? 'Đang hợp tác' : 'Ngưng hợp tác',
      'Tổng số chuyến chạy': totalTrips,
      'Tổng KM vận chuyển': totalKm,
      'KM trung bình / chuyến': avgKmPerTrip,
      'Ngày tham gia': d.joinedDate ? formatDateVi(d.joinedDate) : '',
      'Ghi chú': d.notes || ''
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 6 },  // STT
    { wch: 22 }, // Ten
    { wch: 15 }, // SDT
    { wch: 18 }, // GPLX
    { wch: 16 }, // Xe
    { wch: 16 }, // Trang thai
    { wch: 20 }, // Chuyen
    { wch: 20 }, // Tong KM
    { wch: 22 }, // KM/chuyen
    { wch: 15 }, // Ngay
    { wch: 26 }, // Ghi chu
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Danh Sách Tài Xế');

  const nowStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `Bao_Cao_Tai_Xe_${nowStr}.xlsx`);
}

/**
 * 2. EXPORT TRIPS REPORT TO EXCEL (.xlsx)
 */
export function exportTripsReportToExcel(
  trips: Trip[],
  customers: Customer[],
  helpers: Helper[],
  periodLabel: string = 'Toàn bộ thời gian'
) {
  if (!trips || trips.length === 0) {
    throw new Error('Không có chuyến xe nào phù hợp với bộ lọc để xuất.');
  }

  const custMap = new Map(customers.map(c => [c.id, c]));
  const helperMap = new Map(helpers.map(h => [h.id, h.name]));

  let totalBags = 0;
  let totalKg = 0;
  let totalKm2Way = 0;

  const rows = trips.map((t, idx) => {
    const cust = custMap.get(t.customerId);
    const kg = getTripKg(t);
    const tons = Number((kg / 1000).toFixed(2));
    const dist1Way = cust?.distanceKm || 0;
    const dist2Way = dist1Way * 2;
    const bags = Number(t.bags) || 0;

    totalBags += bags;
    totalKg += kg;
    totalKm2Way += dist2Way;

    const helperNames: string[] = [];
    if (t.helperIds && t.helperIds.length > 0) {
      t.helperIds.forEach(id => {
        const name = helperMap.get(id);
        if (name) helperNames.push(name);
      });
    }

    return {
      'STT': idx + 1,
      'Ngày chạy': formatDateVi(t.date),
      'Chuyến số': `C${t.tripNumber || 1}`,
      'Tài xế': t.driver || 'Chưa gán',
      'Biển số xe': t.vehicle || '',
      'Khách hàng': cust?.name || t.customerName || 'Chưa chọn',
      'Địa chỉ giao': cust?.address || '',
      'Kho xuất': formatWarehouseVi(t.warehouse),
      'Số lượng': bags,
      'Đơn vị': t.unitType === 'bao20' ? 'Bao 20kg' : (t.unitType === 'tui' ? 'Túi' : 'Bao 25kg'),
      'Khối lượng (Tấn)': tons,
      'Cự ly 1 chiều (km)': dist1Way,
      'Tổng KM khứ hồi (km)': dist2Way,
      'Lơ xe hỗ trợ': helperNames.join(', ') || 'Không có',
      'Trạng thái': t.status || 'Đã hoàn thành',
      'Ghi chú': t.note || ''
    };
  });

  // Append summary row
  rows.push({
    'STT': 'TỔNG CỘNG' as any,
    'Ngày chạy': `${trips.length} chuyến`,
    'Chuyến số': '',
    'Tài xế': '',
    'Biển số xe': '',
    'Khách hàng': '',
    'Địa chỉ giao': '',
    'Kho xuất': '',
    'Số lượng': totalBags,
    'Đơn vị': '',
    'Khối lượng (Tấn)': Number((totalKg / 1000).toFixed(2)),
    'Cự ly 1 chiều (km)': '' as any,
    'Tổng KM khứ hồi (km)': totalKm2Way,
    'Lơ xe hỗ trợ': '',
    'Trạng thái': '' as any,
    'Ghi chú': `Thời gian: ${periodLabel}`
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 10 }, // STT
    { wch: 14 }, // Ngay
    { wch: 10 }, // Chuyen
    { wch: 18 }, // Tai xe
    { wch: 14 }, // Xe
    { wch: 28 }, // KH
    { wch: 36 }, // Dia chi
    { wch: 18 }, // Kho
    { wch: 12 }, // So bao
    { wch: 12 }, // Don vi
    { wch: 16 }, // Tan
    { wch: 18 }, // KM 1 chieu
    { wch: 20 }, // KM 2 chieu
    { wch: 22 }, // Lo xe
    { wch: 16 }, // Trang thai
    { wch: 24 }  // Ghi chu
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Lịch Sử Chuyến Đi');

  const nowStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `Bao_Cao_Chuyen_Di_${nowStr}.xlsx`);
}

/**
 * 3. EXPORT FLEET MAINTENANCE & FORECAST REPORT TO EXCEL (.xlsx)
 */
export function exportFleetMaintenanceReportToExcel(
  vehicles: Vehicle[],
  trips: Trip[],
  customers: Customer[],
  maintenanceRecords: MaintenanceRecord[]
) {
  if (!vehicles || vehicles.length === 0) {
    throw new Error('Chưa có phương tiện nào trong cơ sở dữ liệu để xuất báo cáo.');
  }

  const fleetForecast = calculateFleetMaintenanceForecast(vehicles, trips, customers, maintenanceRecords);

  const forecastRows = fleetForecast.forecasts.map((f, idx) => {
    const v = f.vehicle;
    const pkg = f.targetPackage;
    const kmSinceTire = v.tireChangeKm ? Math.max(0, f.currentOdometerKm - v.tireChangeKm) : 'Chưa có';

    const urgencyVi = f.urgency === 'overdue' 
      ? 'Quá hạn định mức' 
      : (f.urgency === 'critical' ? 'Khẩn cấp (≤5 ngày)' : (f.urgency === 'warning' ? 'Sắp tới (6-14 ngày)' : 'An toàn'));

    return {
      'STT': idx + 1,
      'Biển số': v.plate,
      'Hãng xe': v.brand || f.brandStandard.brandName,
      'Dòng xe / Model': v.model || '',
      'Tải trọng (Tấn)': v.tonnageTon,
      'Tài xế phụ trách': v.driverName || 'Chưa gán',
      'Odometer thực tế (km)': f.currentOdometerKm,
      'Tốc độ chạy TB (km/ngày)': f.avgDailyKm,
      'Mốc hãng kế tiếp (km)': f.nextMilestoneKm,
      'KM còn lại': f.remainingKm,
      'Dự kiến đến hạn': formatDateVi(f.forecastDateStr),
      'Mức cấp thiết': urgencyVi,
      'Cấp độ bảo dưỡng': pkg.levelName,
      'Nội dung công việc hãng': pkg.summaryTitle,
      'Dự toán chi phí (VNĐ)': pkg.totalEstimatedCostVnd,
      'Hạn đăng kiểm': v.registrationExpiryDate ? formatDateVi(v.registrationExpiryDate) : 'Chưa nhập',
      'Hạn bảo hiểm': v.insuranceExpiryDate ? formatDateVi(v.insuranceExpiryDate) : 'Chưa nhập',
      'Hạn phí đường bộ': v.roadFeeExpiryDate ? formatDateVi(v.roadFeeExpiryDate) : 'Chưa nhập',
      'KM chạy từ lúc thay lốp': kmSinceTire,
      'Gara ưu tiên': v.preferredGarage || 'Gara Thành Đạt',
      'Trạng thái xe': v.status === 'active' ? 'Hoạt động' : (v.status === 'maintenance' ? 'Đang sửa' : 'Tạm dừng')
    };
  });

  const historyRows = maintenanceRecords.map((m, idx) => ({
    'STT': idx + 1,
    'Ngày thực hiện': formatDateVi(m.date),
    'Biển số xe': m.vehiclePlate,
    'Loại hình / Cấp độ': m.serviceLevel || m.type,
    'Odometer lúc làm (km)': m.odometerKm,
    'Chi phí thực tế (VNĐ)': m.costVnd,
    'Nội dung sửa chữa': m.description,
    'Gara thực hiện': m.performedBy || m.garageName || '',
    'Phụ tùng thay thế': m.partsDetails || '',
    'Số hóa đơn': m.invoiceNumber || ''
  }));

  const workbook = XLSX.utils.book_new();

  const wsForecast = XLSX.utils.json_to_sheet(forecastRows);
  wsForecast['!cols'] = [
    { wch: 6 }, { wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 14 },
    { wch: 18 }, { wch: 20 }, { wch: 22 }, { wch: 20 }, { wch: 14 },
    { wch: 16 }, { wch: 20 }, { wch: 24 }, { wch: 30 }, { wch: 20 },
    { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 20 }, { wch: 22 }, { wch: 14 }
  ];
  XLSX.utils.book_append_sheet(workbook, wsForecast, 'Dự Báo & Kế Hoạch Bảo Trì');

  if (historyRows.length > 0) {
    const wsHistory = XLSX.utils.json_to_sheet(historyRows);
    wsHistory['!cols'] = [
      { wch: 6 }, { wch: 14 }, { wch: 14 }, { wch: 20 }, { wch: 20 },
      { wch: 20 }, { wch: 30 }, { wch: 22 }, { wch: 28 }, { wch: 16 }
    ];
    XLSX.utils.book_append_sheet(workbook, wsHistory, 'Nhật Ký Bảo Trì Đã Làm');
  }

  const nowStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `Bao_Cao_Bao_Tri_Doi_Xe_${nowStr}.xlsx`);
}

/**
 * 4. PRINT PREVIEW AND PRINT TO A4 PDF ENGINE
 */
export function printReportToPdfA4(options: {
  reportType: 'drivers' | 'trips' | 'maintenance';
  title: string;
  subtitle: string;
  periodText?: string;
  drivers?: Driver[];
  trips?: Trip[];
  customers?: Customer[];
  vehicles?: Vehicle[];
  maintenanceRecords?: MaintenanceRecord[];
}) {
  const { reportType, title, subtitle, periodText = 'Toàn bộ dữ liệu', drivers = [], trips = [], customers = [], vehicles = [], maintenanceRecords = [] } = options;

  let tableHtml = '';
  let kpisHtml = '';

  const custMap = new Map(customers.map(c => [c.id, c]));

  if (reportType === 'drivers') {
    const driverKmsMap = calculateDriverKms(trips, customers);
    const driverTripsMap: Record<string, number> = {};
    trips.forEach(t => {
      const d = t.driver || 'Chưa xếp xe';
      driverTripsMap[d] = (driverTripsMap[d] || 0) + 1;
    });

    const activeDrivers = drivers.filter(d => d.status === 'active').length;
    const totalDriverKm = Object.values(driverKmsMap).reduce((s, k) => s + k, 0);

    kpisHtml = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Tổng số tài xế</div>
          <div class="kpi-val">${drivers.length}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Đang hoạt động</div>
          <div class="kpi-val text-green">${activeDrivers}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tổng KM toàn đội</div>
          <div class="kpi-val">${Math.round(totalDriverKm).toLocaleString()} km</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tổng chuyến thực hiện</div>
          <div class="kpi-val">${trips.length} chuyến</div>
        </div>
      </div>
    `;

    tableHtml = `
      <table>
        <thead>
          <tr>
            <th style="width: 35px;">STT</th>
            <th>Họ và Tên Tài Xế</th>
            <th>Số Điện Thoại</th>
            <th>Số Bằng Lái / GPLX</th>
            <th>Xe Phụ Trách</th>
            <th>Trạng Thái</th>
            <th class="text-right">Tổng Chuyến</th>
            <th class="text-right">Tổng KM Chạy</th>
            <th class="text-right">TB KM/Chuyến</th>
            <th>Ghi Chú</th>
          </tr>
        </thead>
        <tbody>
          ${drivers.map((d, i) => {
            const trCount = driverTripsMap[d.name] || 0;
            const km = Math.round(driverKmsMap[d.name] || 0);
            const avg = trCount > 0 ? Math.round(km / trCount) : 0;
            return `
              <tr>
                <td class="text-center font-bold">${i + 1}</td>
                <td><b>${d.name}</b></td>
                <td>${d.phone || '-'}</td>
                <td>${d.licenseNumber || '-'}</td>
                <td>${d.defaultVehiclePlate || 'Linh hoạt'}</td>
                <td><span class="badge ${d.status === 'active' ? 'badge-green' : 'badge-gray'}">${d.status === 'active' ? 'Đang hợp tác' : 'Ngưng hợp tác'}</span></td>
                <td class="text-right font-bold">${trCount}</td>
                <td class="text-right font-bold">${km.toLocaleString()} km</td>
                <td class="text-right">${avg.toLocaleString()} km</td>
                <td>${d.notes || ''}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  } else if (reportType === 'trips') {
    let totalBags = 0;
    let totalKg = 0;
    let totalKm = 0;

    trips.forEach(t => {
      const c = custMap.get(t.customerId);
      const kg = getTripKg(t);
      totalBags += (Number(t.bags) || 0);
      totalKg += kg;
      totalKm += ((c?.distanceKm || 0) * 2);
    });

    kpisHtml = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Tổng số chuyến xe</div>
          <div class="kpi-val">${trips.length} chuyến</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tổng số lượng bao</div>
          <div class="kpi-val">${totalBags.toLocaleString()} bao</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tổng khối lượng</div>
          <div class="kpi-val">${(totalKg / 1000).toFixed(2)} tấn</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tổng KM khứ hồi</div>
          <div class="kpi-val">${totalKm.toLocaleString()} km</div>
        </div>
      </div>
    `;

    tableHtml = `
      <table>
        <thead>
          <tr>
            <th style="width: 30px;">STT</th>
            <th>Ngày</th>
            <th>Chuyến</th>
            <th>Tài Xế</th>
            <th>Xe</th>
            <th>Khách Hàng & Địa Chỉ</th>
            <th>Kho Xuất</th>
            <th class="text-right">Số Lượng</th>
            <th class="text-right">Tấn</th>
            <th class="text-right">Cự Ly 2 Chiều</th>
            <th>Trạng Thái</th>
          </tr>
        </thead>
        <tbody>
          ${trips.map((t, i) => {
            const c = custMap.get(t.customerId);
            const kg = getTripKg(t);
            const tons = (kg / 1000).toFixed(2);
            const km2Way = ((c?.distanceKm || 0) * 2);
            return `
              <tr>
                <td class="text-center">${i + 1}</td>
                <td>${formatDateVi(t.date)}</td>
                <td><b>C${t.tripNumber || 1}</b></td>
                <td><b>${t.driver || 'Chưa gán'}</b></td>
                <td>${t.vehicle || '-'}</td>
                <td>
                  <div><b>${c?.name || t.customerName || 'Chưa chọn'}</b></div>
                  <div style="font-size: 10px; color: #555;">${c?.address || ''}</div>
                </td>
                <td>${formatWarehouseVi(t.warehouse)}</td>
                <td class="text-right font-bold">${t.bags}</td>
                <td class="text-right font-bold">${tons}</td>
                <td class="text-right">${km2Way} km</td>
                <td><span class="badge badge-green">${t.status || 'Hoàn thành'}</span></td>
              </tr>
            `;
          }).join('')}
          <tr class="font-bold summary-row">
            <td colspan="7" class="text-right">TỔNG CỘNG:</td>
            <td class="text-right">${totalBags.toLocaleString()}</td>
            <td class="text-right">${(totalKg / 1000).toFixed(2)}</td>
            <td class="text-right">${totalKm.toLocaleString()} km</td>
            <td></td>
          </tr>
        </tbody>
      </table>
    `;
  } else {
    // Maintenance report
    const fleetForecast = calculateFleetMaintenanceForecast(vehicles, trips, customers, maintenanceRecords);

    kpisHtml = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Tổng số xe tải</div>
          <div class="kpi-val">${vehicles.length} xe</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Quá hạn bảo dưỡng</div>
          <div class="kpi-val text-red">${fleetForecast.overdueCount} xe</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Khẩn cấp (≤ 5 ngày)</div>
          <div class="kpi-val text-amber">${fleetForecast.criticalCount} xe</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Dự toán ngân sách sắp tới</div>
          <div class="kpi-val text-blue">${((fleetForecast.totalEstimatedMaintenanceBudgetVnd || 0) / 1000000).toFixed(1)} triệu đ</div>
        </div>
      </div>
    `;

    tableHtml = `
      <table>
        <thead>
          <tr>
            <th style="width: 30px;">STT</th>
            <th>Biển Số & Hãng</th>
            <th>Tài Xế</th>
            <th class="text-right">Odo Thực Tế</th>
            <th class="text-right">Mốc Hãng Tới</th>
            <th class="text-right">KM Còn Lại</th>
            <th>Dự Báo Đến Hạn</th>
            <th>Mức Cấp Thiết</th>
            <th>Gói Hãng Khuyến Nghị</th>
            <th class="text-right">Dự Toán (VNĐ)</th>
            <th>Hạn Đăng Kiểm</th>
            <th>Lốp Xe</th>
          </tr>
        </thead>
        <tbody>
          ${fleetForecast.forecasts.map((f, i) => {
            const v = f.vehicle;
            const pkg = f.targetPackage;
            const kmSinceTire = v.tireChangeKm ? Math.max(0, f.currentOdometerKm - v.tireChangeKm) : null;
            return `
              <tr>
                <td class="text-center">${i + 1}</td>
                <td><b>${v.plate}</b> (${v.brand || f.brandStandard.brandKey})</td>
                <td>${v.driverName || 'Chưa gán'}</td>
                <td class="text-right font-bold">${f.currentOdometerKm.toLocaleString()} km</td>
                <td class="text-right font-bold">${f.nextMilestoneKm.toLocaleString()} km</td>
                <td class="text-right font-bold ${f.urgency === 'overdue' ? 'text-red' : ''}">${f.urgency === 'overdue' ? `Quá ${Math.abs(f.remainingKm).toLocaleString()} km` : `${f.remainingKm.toLocaleString()} km`}</td>
                <td><b>${formatDateVi(f.forecastDateStr)}</b></td>
                <td><span class="badge ${f.urgency === 'overdue' ? 'badge-red' : (f.urgency === 'critical' ? 'badge-amber' : (f.urgency === 'warning' ? 'badge-blue' : 'badge-green'))}">${f.urgency === 'overdue' ? 'Quá hạn' : (f.urgency === 'critical' ? 'Khẩn cấp' : (f.urgency === 'warning' ? 'Sắp tới' : 'An toàn'))}</span></td>
                <td><b>${pkg.levelName.split(' - ')[0]}:</b> ${pkg.summaryTitle}</td>
                <td class="text-right font-bold">${pkg.totalEstimatedCostVnd.toLocaleString()} đ</td>
                <td>${v.registrationExpiryDate ? formatDateVi(v.registrationExpiryDate) : '-'}</td>
                <td>${kmSinceTire ? `${kmSinceTire.toLocaleString()} km` : '-'}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  const printDateStr = new Date().toLocaleDateString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <title>${title}</title>
      <style>
        @page {
          size: A4 landscape;
          margin: 10mm 12mm 12mm 12mm;
        }
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body {
          font-family: 'Times New Roman', Times, serif;
          font-size: 11pt;
          line-height: 1.35;
          color: #111;
          margin: 0;
          padding: 10px;
        }
        .header-grid {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 12px;
          border-bottom: 2px solid #333;
          padding-bottom: 8px;
        }
        .company-info h3 {
          margin: 0 0 2px 0;
          font-size: 13pt;
          font-weight: bold;
          text-transform: uppercase;
        }
        .company-info p {
          margin: 0;
          font-size: 9.5pt;
          color: #444;
        }
        .national-info {
          text-align: center;
        }
        .national-info h4 {
          margin: 0;
          font-size: 11pt;
          text-transform: uppercase;
          font-weight: bold;
        }
        .national-info p {
          margin: 2px 0 0 0;
          font-size: 10pt;
          font-style: italic;
        }
        .report-title {
          text-align: center;
          margin: 14px 0 8px 0;
        }
        .report-title h2 {
          margin: 0 0 4px 0;
          font-size: 16pt;
          font-weight: bold;
          text-transform: uppercase;
          color: #0f172a;
        }
        .report-title .subtitle {
          font-size: 10.5pt;
          font-style: italic;
          color: #333;
        }
        .kpi-grid {
          display: flex;
          gap: 10px;
          margin: 12px 0;
        }
        .kpi-card {
          flex: 1;
          padding: 8px 10px;
          border: 1px solid #cbd5e1;
          background: #f8fafc;
          border-radius: 4px;
        }
        .kpi-label {
          font-size: 9pt;
          text-transform: uppercase;
          color: #475569;
          font-weight: bold;
        }
        .kpi-val {
          font-size: 13pt;
          font-weight: bold;
          color: #0f172a;
          margin-top: 2px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 10px;
          font-size: 9.5pt;
        }
        th, td {
          border: 1px solid #475569;
          padding: 5px 6px;
          vertical-align: middle;
        }
        th {
          background-color: #f1f5f9;
          font-weight: bold;
          text-align: center;
          font-size: 9.5pt;
        }
        .summary-row {
          background-color: #f8fafc;
        }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .font-bold { font-weight: bold; }
        .text-red { color: #b91c1c; }
        .text-green { color: #15803d; }
        .text-blue { color: #1d4ed8; }
        .text-amber { color: #b45309; }
        .badge {
          display: inline-block;
          padding: 1px 6px;
          border-radius: 3px;
          font-size: 8.5pt;
          font-weight: bold;
        }
        .badge-green { background: #dcfce7; color: #166534; }
        .badge-red { background: #fee2e2; color: #991b1b; }
        .badge-amber { background: #fef3c7; color: #92400e; }
        .badge-blue { background: #dbeafe; color: #1e40af; }
        .badge-gray { background: #f1f5f9; color: #475569; }
        .signatures {
          margin-top: 28px;
          display: flex;
          justify-content: space-between;
          page-break-inside: avoid;
        }
        .sig-block {
          text-align: center;
          width: 28%;
        }
        .sig-title {
          font-weight: bold;
          text-transform: uppercase;
          font-size: 10.5pt;
        }
        .sig-sub {
          font-style: italic;
          font-size: 9pt;
          color: #555;
          margin-bottom: 50px;
        }
        .footer-note {
          margin-top: 20px;
          font-size: 8.5pt;
          color: #64748b;
          display: flex;
          justify-content: space-between;
          border-top: 1px dotted #ccc;
          padding-top: 4px;
        }
      </style>
    </head>
    <body>
      <div class="header-grid">
        <div class="company-info">
          <h3>HỆ THỐNG QUẢN LÝ ĐỘI XE & ĐIỀU PHỐI VẬN TẢI</h3>
          <p>Địa chỉ: KCN Sóng Thần 1, Dĩ An, Bình Dương · Hotline: 0908.xxx.xxx</p>
          <p>Mã số doanh nghiệp: LOGISTICS-VN-2026</p>
        </div>
        <div class="national-info">
          <h4>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</h4>
          <p>Độc lập - Tự do - Hạnh phúc</p>
          <p style="font-size: 8pt; color: #777;">----------------------</p>
        </div>
      </div>

      <div class="report-title">
        <h2>${title}</h2>
        <div class="subtitle">${subtitle} · <b>Kỳ báo cáo: ${periodText}</b></div>
      </div>

      ${kpisHtml}

      ${tableHtml}

      <div class="signatures">
        <div class="sig-block">
          <div class="sig-title">NGƯỜI LẬP BIỂU</div>
          <div class="sig-sub">(Ký, ghi rõ họ tên)</div>
        </div>
        <div class="sig-block">
          <div class="sig-title">QUẢN LÝ ĐỘI XE / ĐIỀU ĐỘ</div>
          <div class="sig-sub">(Ký, ghi rõ họ tên)</div>
        </div>
        <div class="sig-block">
          <div class="sig-title">GIÁM ĐỐC / PHÊ DUYỆT</div>
          <div class="sig-sub">(Ký tên và đóng dấu)</div>
        </div>
      </div>

      <div class="footer-note">
        <span>In từ Hệ thống Quản trị Vận tải AI Studio Build</span>
        <span>Thời gian in: ${printDateStr}</span>
      </div>

      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 350);
        };
      </script>
    </body>
    </html>
  `;

  // Open clean printable window
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  } else {
    // Fallback: create hidden iframe if popup is blocked
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(htmlContent);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => document.body.removeChild(iframe), 60000);
      }, 500);
    }
  }
}
