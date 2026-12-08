import { Trip, Customer, Helper, Vehicle } from '../types';
import { getTripKg } from './calculations';

export interface PrintDispatchOptions {
  companyName?: string;
  hotline?: string;
  paperSize?: 'A5' | 'A4';
}

function formatDateVi(dateStr?: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

function formatWarehouseVi(wh?: string): string {
  if (!wh) return 'Kho chính (KCN Biên Hòa)';
  if (wh.toLowerCase().includes('long')) return 'Kho Long Thành (Đồng Nai)';
  if (wh.toLowerCase().includes('cat') || wh.toLowerCase().includes('cát')) return 'Kho Cát Lái (TP.HCM)';
  if (wh.toLowerCase().includes('tan') || wh.toLowerCase().includes('tân')) return 'Kho Tân Tạo (Bình Tân)';
  return wh;
}

/**
 * Builds printable HTML document for 1 or more dispatch orders
 */
export function buildDispatchOrderHtml(
  trips: Trip[],
  customers: Customer[],
  helpers: Helper[] = [],
  vehicles: Vehicle[] = [],
  options: PrintDispatchOptions = {}
): string {
  const companyName = options.companyName || 'HỆ THỐNG ĐIỀU VẬN & QUẢN TRỊ ĐỘI XE VẬN TẢI';
  const hotline = options.hotline || 'Hotline Điều Phối: 0908.xxx.xxx';
  const paperSize = options.paperSize || 'A5';

  const customerMap = new Map(customers.map(c => [c.id, c]));
  const helperMap = new Map(helpers.map(h => [h.id, h.name]));
  const vehicleMap = new Map(vehicles.map(v => [v.plate, v]));

  const ordersHtml = trips.map((trip, index) => {
    const cust = trip.customerId ? customerMap.get(trip.customerId) : undefined;
    const custName = cust?.name || trip.customerName || 'Khách hàng';
    const custAddress = cust?.address || 'Tại địa chỉ giao chỉ định';
    const distance1Way = cust?.distanceKm || 0;
    const distance2Way = distance1Way * 2;

    const kg = getTripKg(trip);
    const tons = (kg / 1000).toFixed(2);
    const unitLabel = trip.unitType === 'bao20' ? 'Bao 20kg' : (trip.unitType === 'tui' ? 'Túi' : 'Bao 25kg');

    const helperNames: string[] = [];
    if (trip.helperIds && trip.helperIds.length > 0) {
      trip.helperIds.forEach(id => {
        const name = helperMap.get(id);
        if (name) helperNames.push(name);
      });
    }

    const ext = trip.externalDispatch;
    const isExternal = Boolean(ext) || trip.driver === 'Khách' || trip.vehicle === 'Xe Ngoài';

    const matchedVehicle = trip.vehicle ? vehicleMap.get(trip.vehicle) : undefined;
    const vehicleInfo = isExternal
      ? `${ext?.vehiclePlate || trip.vehicle || 'Xe Ngoài'}${ext?.vehicleTonnageTon ? ` (${ext.vehicleTonnageTon}T)` : ''}`
      : matchedVehicle
        ? `${matchedVehicle.plate} (${matchedVehicle.brand || ''} ${matchedVehicle.tonnageTon || ''}T)`
        : (trip.vehicle || 'Chưa gán xe');

    const orderCode = isExternal
      ? `PXK-XN-${trip.date.replace(/-/g, '')}-${trip.tripNumber || (index + 1)}${ext?.bookingCode ? `-${ext.bookingCode}` : ''}`
      : `LĐX-${trip.date.replace(/-/g, '')}-${trip.tripNumber || (index + 1)}-${(trip.driver || 'TX').replace(/\s+/g, '')}`;

    const bannerTitle = isExternal
      ? 'PHIẾU XUẤT KHO & BÀN GIAO XE THUÊ NGOÀI'
      : 'LỆNH ĐIỀU ĐỘNG XE & PHIẾU GIAO NHẬN HÀNG';
    const bannerSubtitle = isExternal
      ? 'Chứng Từ Xuất Hàng Cho Đơn Vị Vận Tải Vệ Tinh / App Giao Hàng / Xe Khách'
      : 'Kiêm Biên Bản Bàn Giao Hàng Hóa Vận Chuyển Đường Bộ';

    const driverDisplay = isExternal
      ? `${ext?.driverName || 'Tài xế xe ngoài'}${ext?.driverPhone ? ` (SĐT: ${ext.driverPhone})` : ''}`
      : (trip.driver || 'Chưa gán');

    return `
      <div class="order-sheet ${index > 0 ? 'page-break' : ''}">
        <!-- HEADER -->
        <div class="header-box">
          <div class="header-left">
            <div class="company-name">${companyName}</div>
            <div class="company-sub">Bộ Phận Điều Vận & Quản Lý Đội Xe Vận Chuyển</div>
            <div class="company-contact">${hotline}</div>
          </div>
          <div class="header-right">
            <div class="order-code">MÃ ${isExternal ? 'PHIẾU' : 'LỆNH'}: <strong>${orderCode}</strong></div>
            <div class="order-date">Ngày vận chuyển: <strong>${formatDateVi(trip.date)}</strong></div>
            <div class="order-trip-num">CHUYẾN SỐ: <strong>C${trip.tripNumber || 1}</strong></div>
          </div>
        </div>

        <div class="title-banner">
          <h1>${bannerTitle}</h1>
          <p>${bannerSubtitle}</p>
        </div>

        <!-- 2 COLUMNS: THÔNG TIN XE & THÔNG TIN GIAO NHẬN -->
        <div class="info-grid">
          <div class="info-card">
            <div class="card-title">${isExternal ? '1. THÔNG TIN ĐƠN VỊ VẬN CHUYỂN NGOÀI' : '1. THÔNG TIN PHƯƠNG TIỆN & TÀI XẾ'}</div>
            <table class="card-table">
              ${isExternal ? `
              <tr>
                <td class="lbl">Đơn vị / App:</td>
                <td class="val highlight">${ext?.providerName || 'Xe ngoài / Khách tự chở'}${ext?.bookingCode ? ` (Mã: ${ext.bookingCode})` : ''}</td>
              </tr>` : ''}
              <tr>
                <td class="lbl">${isExternal ? 'Tài xế nhận hàng:' : 'Tài xế chính:'}</td>
                <td class="val highlight">${driverDisplay}</td>
              </tr>
              <tr>
                <td class="lbl">Biển số xe tải:</td>
                <td class="val highlight">${vehicleInfo}</td>
              </tr>
              ${!isExternal ? `
              <tr>
                <td class="lbl">Phụ xe / Lơ xe:</td>
                <td class="val">${helperNames.join(', ') || 'Không có lơ xe'}</td>
              </tr>` : ''}
              <tr>
                <td class="lbl">Kho xuất hàng:</td>
                <td class="val">${formatWarehouseVi(trip.warehouse)}</td>
              </tr>
            </table>
          </div>

          <div class="info-card">
            <div class="card-title">2. THÔNG TIN ĐIỂM GIAO & KHÁCH HÀNG</div>
            <table class="card-table">
              <tr>
                <td class="lbl">Khách hàng nhận:</td>
                <td class="val highlight">${custName}</td>
              </tr>
              <tr>
                <td class="lbl">Địa chỉ giao hàng:</td>
                <td class="val">${custAddress}</td>
              </tr>
              <tr>
                <td class="lbl">Cự ly vận chuyển:</td>
                <td class="val">~${distance1Way} km (Khứ hồi: <strong>${distance2Way} km</strong>)</td>
              </tr>
              <tr>
                <td class="lbl">Trạng thái chuyến:</td>
                <td class="val">${trip.status || 'Đang vận chuyển'}</td>
              </tr>
            </table>
          </div>
        </div>

        <!-- HÀNG HÓA BẢNG KÊ -->
        <div class="cargo-section">
          <div class="section-title">3. CHI TIẾT QUY CÁCH HÀNG HÓA VẬN CHUYỂN</div>
          <table class="cargo-table">
            <thead>
              <tr>
                <th style="width: 40px;">STT</th>
                <th>Tên Hàng Hóa / Diễn Giải</th>
                <th>Quy Cách Đóng Gói</th>
                <th class="text-right">Số Lượng Thực Giao</th>
                <th class="text-right">Quy Đổi Khối Lượng</th>
                <th>Ghi Chú Đặc Biệt</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="text-center font-bold">1</td>
                <td>
                  <strong>Hàng thức ăn chăn nuôi / Nông sản đóng bao</strong>
                  <div class="sub-text">${isExternal ? 'Bàn giao nguyên kiện cho đơn vị vận chuyển ngoài' : 'Theo hợp đồng giao vận thường nhật'}</div>
                </td>
                <td class="font-medium">${unitLabel}</td>
                <td class="text-right font-bold large">${trip.bags.toLocaleString('vi-VN')} bao</td>
                <td class="text-right font-bold large">${tons} tấn (${kg.toLocaleString('vi-VN')} kg)</td>
                <td>${ext?.note || trip.note || 'Giao đủ số lượng, không rách bao, bảo quản khô ráo'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        ${isExternal ? `
        <!-- CHECKLIST BÀN GIAO XE THUÊ NGOÀI -->
        <div class="safety-box">
          <div class="safety-header">
            <span class="safety-title">4. BIÊN BẢN KIỂM ĐẾM &amp; BÀN GIAO CHO ĐƠN VỊ VẬN CHUYỂN NGOÀI:</span>
            <span class="safety-sub">Xác nhận tại cổng kho trước khi xe rời bến</span>
          </div>
          <div class="safety-grid">
            <div class="safety-col">
              <span class="chk-box">[ &nbsp; ]</span> <strong>Đủ số lượng thực xuất:</strong> Kiểm đếm đúng ${trip.bags.toLocaleString('vi-VN')} bao (${tons} tấn)
            </div>
            <div class="safety-col">
              <span class="chk-box">[ &nbsp; ]</span> <strong>Bao bì nguyên vẹn:</strong> Không rách vỡ, không ẩm ướt, thùng xe khô ráo
            </div>
            <div class="safety-col">
              <span class="chk-box">[ &nbsp; ]</span> <strong>Đối chiếu tài xế ngoài:</strong> Đúng biển số xe &amp; SĐT / CCCD tài xế nhận hàng
            </div>
            <div class="safety-col">
              <span class="chk-box">[ &nbsp; ]</span> <strong>Lưu ảnh hiện trường:</strong> Đã chụp ảnh hàng trên thùng xe &amp; biển số xe
            </div>
            <div class="safety-col-full">
              <span class="chk-box">[ &nbsp; ]</span> <strong>Chứng từ kèm theo:</strong> Đã giao phiếu giao nhận có ký nháy &amp; hướng dẫn tài xế chụp ảnh khi khách ký nhận
            </div>
          </div>
          <div class="safety-note-line">
            <span>Ghi chú bàn giao / Thu hộ / Chằng bạt (nếu có): ........................................................................................................................</span>
          </div>
        </div>
        ` : `
        <!-- CHECKLIST AN TOÀN TRƯỚC KHI LĂN BÁNH (5 HẠNG MỤC KIỂM TRA HẰNG NGÀY) -->
        <div class="safety-box">
          <div class="safety-header">
            <span class="safety-title">4. TÀI XẾ KIỂM TRA HẰNG NGÀY TRƯỚC KHI XUẤT BẾN (Bắt buộc tick Đạt [✓] hoặc Báo Hỏng [✗]):</span>
            <span class="safety-sub">Định mức thay nhớt & lọc nhớt: Mỗi 7.000 km</span>
          </div>
          <div class="safety-grid">
            <div class="safety-col">
              <span class="chk-box">[ &nbsp; ]</span> <strong>Hệ thống điều hòa:</strong> Máy lạnh cabin, quạt gió làm mát
            </div>
            <div class="safety-col">
              <span class="chk-box">[ &nbsp; ]</span> <strong>Phanh, lốp xe & đèn:</strong> Áp suất bánh, độ mòn, tắc kê, đèn tín hiệu
            </div>
            <div class="safety-col">
              <span class="chk-box">[ &nbsp; ]</span> <strong>Nước làm mát & Ắc quy:</strong> Mức nước tản nhiệt, cọc bình sạch
            </div>
            <div class="safety-col">
              <span class="chk-box">[ &nbsp; ]</span> <strong>Vệ sinh lọc gió & bô e:</strong> Cụm hút gió thông thoáng, xịt bụi bô e
            </div>
            <div class="safety-col-full">
              <span class="chk-box">[ &nbsp; ]</span> <strong>Khác:</strong> Gương chiếu hậu, còi xe, gạt mưa, chằng bạt che mưa thùng xe & bình cứu hỏa
            </div>
          </div>
          <div class="safety-note-line">
            <span>Báo hỏng / Ghi chú bất thường (nếu có): ...............................................................................................................................................</span>
          </div>
        </div>
        `}

        <!-- CHỮ KÝ 3 BÊN -->
        <div class="signature-section">
          <div class="sig-block">
            <div class="sig-title">THỦ KHO / ĐIỀU PHỐI XUẤT HÀNG</div>
            <div class="sig-note">(Ký, ghi rõ họ tên)</div>
            <div class="sig-space"></div>
            <div class="sig-name">Người lập phiếu</div>
          </div>
          <div class="sig-block">
            <div class="sig-title">${isExternal ? 'TÀI XẾ XE NGOÀI / ĐƠN VỊ NHẬN CHỞ' : 'TÀI XẾ NHẬN LỆNH & XE'}</div>
            <div class="sig-note">${isExternal ? '(Xác nhận nhận đủ hàng & bảo quản nguyên vẹn)' : '(Cam kết chạy an toàn, nhận đủ)'}</div>
            <div class="sig-space"></div>
            <div class="sig-name">${isExternal ? (ext?.driverName || ext?.providerName || 'Tài xế xe ngoài') : (trip.driver || 'Tài xế phụ trách')}</div>
          </div>
          <div class="sig-block">
            <div class="sig-title">ĐẠI DIỆN KHÁCH HÀNG NHẬN</div>
            <div class="sig-note">(Xác nhận đã nhận đủ hàng)</div>
            <div class="sig-space"></div>
            <div class="sig-name">Người nhận hàng</div>
          </div>
        </div>

        <!-- FOOTER BAR -->
        <div class="order-footer">
          <span>In lúc: ${new Date().toLocaleTimeString('vi-VN')} ngày ${formatDateVi(new Date().toISOString().split('T')[0])}</span>
          <span>${isExternal ? 'Chứng từ bàn giao vận tải ngoài • Yêu cầu tài xế gửi ảnh ký nhận sau khi giao' : 'Chứng từ lưu hành nội bộ • Giữ gìn phiếu cẩn thận để đối chiếu kế toán'}</span>
        </div>
      </div>
    `;
  }).join('');

  return `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <title>Lệnh Điều Xe & Phiếu Giao Nhận Hàng - ${trips.length} Chuyến</title>
      <style>
        @page {
          size: ${paperSize === 'A5' ? 'A5 landscape' : 'A4 portrait'};
          margin: 10mm 12mm;
        }

        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          color: #1e293b;
          background: #f8fafc;
          font-size: 11px;
          line-height: 1.4;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .order-sheet {
          background: #ffffff;
          padding: 16px 20px;
          border-radius: 8px;
          margin: 0 auto 20px auto;
          max-width: 900px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.05);
          border: 1px solid #e2e8f0;
        }

        .page-break {
          page-break-before: always;
        }

        .header-box {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 2px solid #0f172a;
          padding-bottom: 8px;
          margin-bottom: 10px;
        }

        .company-name {
          font-size: 13px;
          font-weight: 800;
          text-transform: uppercase;
          color: #0f172a;
          letter-spacing: 0.5px;
        }

        .company-sub {
          font-size: 10px;
          color: #475569;
          font-weight: 600;
          margin-top: 2px;
        }

        .company-contact {
          font-size: 10px;
          color: #64748b;
          margin-top: 1px;
        }

        .header-right {
          text-align: right;
          font-size: 11px;
        }

        .order-code strong {
          color: #2563eb;
          font-family: monospace;
          font-size: 12px;
        }

        .order-trip-num strong {
          display: inline-block;
          background: #0f172a;
          color: #ffffff;
          padding: 2px 8px;
          border-radius: 4px;
          font-weight: 800;
          margin-top: 3px;
        }

        .title-banner {
          text-align: center;
          margin: 10px 0 12px 0;
        }

        .title-banner h1 {
          font-size: 16px;
          font-weight: 900;
          color: #0f172a;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }

        .title-banner p {
          font-size: 10px;
          color: #64748b;
          font-style: italic;
          margin-top: 2px;
        }

        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-bottom: 12px;
        }

        .info-card {
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          overflow: hidden;
          background: #f8fafc;
        }

        .card-title {
          background: #e2e8f0;
          color: #0f172a;
          font-weight: 800;
          font-size: 10px;
          padding: 5px 8px;
          border-bottom: 1px solid #cbd5e1;
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }

        .card-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 10.5px;
        }

        .card-table td {
          padding: 5px 8px;
          border-bottom: 1px solid #f1f5f9;
        }

        .card-table td.lbl {
          width: 110px;
          color: #64748b;
          font-weight: 600;
        }

        .card-table td.val {
          color: #0f172a;
          font-weight: 600;
        }

        .card-table td.highlight {
          color: #0369a1;
          font-weight: 800;
          font-size: 11px;
        }

        .cargo-section {
          margin-bottom: 10px;
        }

        .section-title {
          font-size: 10px;
          font-weight: 800;
          color: #0f172a;
          text-transform: uppercase;
          margin-bottom: 4px;
        }

        .cargo-table {
          width: 100%;
          border-collapse: collapse;
          border: 1px solid #94a3b8;
          font-size: 10.5px;
        }

        .cargo-table th {
          background: #0f172a;
          color: #ffffff;
          padding: 6px 8px;
          text-align: left;
          font-weight: 700;
          font-size: 10px;
          border: 1px solid #0f172a;
        }

        .cargo-table td {
          padding: 8px 8px;
          border: 1px solid #cbd5e1;
          vertical-align: middle;
        }

        .cargo-table td.large {
          font-size: 12px;
          color: #0f172a;
        }

        .sub-text {
          font-size: 9.5px;
          color: #64748b;
          font-weight: normal;
          margin-top: 2px;
        }

        .safety-box {
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-left: 3px solid #2563eb;
          border-radius: 6px;
          padding: 6px 10px;
          margin-bottom: 10px;
        }

        .safety-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 5px;
          padding-bottom: 3px;
          border-bottom: 1px dashed #e2e8f0;
        }

        .safety-title {
          font-size: 9.5px;
          font-weight: 800;
          color: #1e293b;
          text-transform: uppercase;
          letter-spacing: 0.2px;
        }

        .safety-sub {
          font-size: 9px;
          font-weight: 700;
          color: #2563eb;
          background: #eff6ff;
          padding: 1px 6px;
          border-radius: 4px;
          border: 1px solid #bfdbfe;
        }

        .safety-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 4px 12px;
          font-size: 9px;
          color: #334155;
        }

        .safety-col {
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .safety-col-full {
          grid-column: span 2;
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .chk-box {
          font-family: monospace;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -1px;
        }

        .safety-note-line {
          margin-top: 5px;
          font-size: 8.5px;
          color: #64748b;
          font-style: italic;
        }

        .signature-section {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 16px;
          margin-top: 10px;
          margin-bottom: 12px;
          text-align: center;
        }

        .sig-block {
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 8px;
          background: #ffffff;
        }

        .sig-title {
          font-size: 10px;
          font-weight: 800;
          text-transform: uppercase;
          color: #0f172a;
        }

        .sig-note {
          font-size: 9px;
          font-style: italic;
          color: #64748b;
          margin-top: 1px;
        }

        .sig-space {
          height: 48px;
        }

        .sig-name {
          font-size: 10px;
          font-weight: 700;
          color: #0f172a;
          border-top: 1px dashed #cbd5e1;
          padding-top: 4px;
        }

        .order-footer {
          display: flex;
          justify-content: space-between;
          font-size: 8.5px;
          color: #94a3b8;
          border-top: 1px solid #f1f5f9;
          padding-top: 5px;
        }

        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .font-bold { font-weight: 700; }
        .font-medium { font-weight: 600; }

        @media print {
          body {
            background: #ffffff;
          }
          .order-sheet {
            box-shadow: none;
            border: 1px solid #94a3b8;
            margin: 0;
            padding: 10px 14px;
            max-width: 100%;
          }
        }
      </style>
    </head>
    <body>
      ${ordersHtml}
      <script>
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
    </html>
  `;
}

/**
 * Triggers browser print dialog for dispatch order
 */
export function printDispatchOrders(
  trips: Trip[],
  customers: Customer[],
  helpers: Helper[] = [],
  vehicles: Vehicle[] = [],
  options: PrintDispatchOptions = {}
): void {
  if (!trips || trips.length === 0) {
    return;
  }

  const html = buildDispatchOrderHtml(trips, customers, helpers, vehicles, options);
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }
}
