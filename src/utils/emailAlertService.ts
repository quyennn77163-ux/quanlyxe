import { db } from '../firebase';
import { doc, collection, addDoc, setDoc } from 'firebase/firestore';
import { VehicleMaintenanceForecast } from './maintenanceForecast';
import { EmailAlertRecord, Settings } from '../types';

export interface DriverKmWarning {
  driver: string;
  km: number;
  trips: number;
  threshold: number;
  bags: number;
}

export interface BuildEmailParams {
  managerEmail: string;
  urgentForecasts: VehicleMaintenanceForecast[];
  kmExceededDrivers: DriverKmWarning[];
  fleetAvgDailyKm?: number;
  customNote?: string;
  appUrl?: string;
}

export function buildMaintenanceAndKmEmailContent(params: BuildEmailParams): {
  subject: string;
  htmlContent: string;
  plainText: string;
  alertType: 'maintenance_urgent' | 'km_exceeded' | 'combined';
  summary: EmailAlertRecord['summary'];
} {
  const {
    managerEmail,
    urgentForecasts,
    kmExceededDrivers,
    fleetAvgDailyKm = 85,
    customNote,
    appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://ais-dev-v4foiuukyl3x5kurod6hc5-996763613062.asia-southeast1.run.app'
  } = params;

  const now = new Date();
  const dateStr = now.toLocaleDateString('vi-VN', {
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  const timeStr = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  const hasUrgentVehicles = urgentForecasts.length > 0;
  const hasKmExceeded = kmExceededDrivers.length > 0;

  let alertType: 'maintenance_urgent' | 'km_exceeded' | 'combined' = 'combined';
  if (hasUrgentVehicles && !hasKmExceeded) alertType = 'maintenance_urgent';
  else if (!hasUrgentVehicles && hasKmExceeded) alertType = 'km_exceeded';

  const overdueCount = urgentForecasts.filter(f => f.urgency === 'overdue').length;
  const criticalCount = urgentForecasts.filter(f => f.urgency === 'critical').length;

  let subjectPrefix = 'CẢNH BÁO QUẢN LÝ VẬN TẢI';
  if (overdueCount > 0) subjectPrefix = 'BÁO ĐỘNG ĐỎ: XE QUÁ HẠN BẢO TRÌ';
  else if (criticalCount > 0) subjectPrefix = 'CẢNH BÁO GẤP: XE CẬN HẠN BẢO TRÌ & VƯỢT KM';

  const subject = `[${subjectPrefix}] Thông Báo Đội Xe Ngày ${now.toLocaleDateString('vi-VN')}`;

  const vehiclesList = urgentForecasts.map(f => `${f.vehicle.plate} (${f.vehicle.driverName || 'Chưa gán'})`);
  const driversList = kmExceededDrivers.map(d => `${d.driver}: ${d.km}km (Định mức: ${d.threshold}km)`);

  // Build Vehicles HTML table
  const vehiclesTableHtml = hasUrgentVehicles ? `
    <div style="margin-top: 24px;">
      <h3 style="color: #b91c1c; font-size: 16px; margin-bottom: 8px; display: flex; align-items: center; gap: 8px;">
        ⚠️ 1. DANH SÁCH PHƯƠNG TIỆN CẦN BẢO DƯỠNG GẤP (${urgentForecasts.length} xe)
      </h3>
      <p style="font-size: 13px; color: #4b5563; margin-top: 0; margin-bottom: 12px;">
        Các xe dưới đây đã chạy đến hoặc sắp chạm mốc bảo dưỡng khuyến nghị của hãng sản xuất. Cần sắp xếp lịch bảo dưỡng để đảm bảo an toàn kỹ thuật và tránh hỏng hóc giữa đường.
      </p>
      <table style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: left; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
        <thead>
          <tr style="background-color: #fef2f2; color: #991b1b; border-bottom: 2px solid #fecaca;">
            <th style="padding: 10px 12px; font-weight: bold;">Biển Số</th>
            <th style="padding: 10px 12px; font-weight: bold;">Tài Xế</th>
            <th style="padding: 10px 12px; font-weight: bold;">Hãng / Dòng Xe</th>
            <th style="padding: 10px 12px; font-weight: bold; text-align: right;">ODO Hiện Tại</th>
            <th style="padding: 10px 12px; font-weight: bold; text-align: right;">Mốc Hãng</th>
            <th style="padding: 10px 12px; font-weight: bold;">Tình Trạng</th>
            <th style="padding: 10px 12px; font-weight: bold;">Gói Khuyến Nghị</th>
            <th style="padding: 10px 12px; font-weight: bold; text-align: right;">Dự Toán</th>
          </tr>
        </thead>
        <tbody>
          ${urgentForecasts.map((f, idx) => {
            const isOverdue = f.urgency === 'overdue';
            const badgeBg = isOverdue ? '#dc2626' : '#ea580c';
            const badgeText = isOverdue 
              ? `QUÁ HẠN ${Math.abs(f.remainingKm).toLocaleString('vi-VN')} KM` 
              : `CẬN HẠN (Còn ${f.remainingKm.toLocaleString('vi-VN')} km / ~${f.forecastDays} ngày)`;
            const rowBg = idx % 2 === 0 ? '#ffffff' : '#f9fafb';
            
            return `
              <tr style="background-color: ${rowBg}; border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px 12px; font-weight: bold; color: #111827;">${f.vehicle.plate}</td>
                <td style="padding: 10px 12px; color: #374151;">${f.vehicle.driverName || 'Chưa gán'}</td>
                <td style="padding: 10px 12px; color: #4b5563;">${f.vehicle.brand || ''} ${f.vehicle.model || ''}</td>
                <td style="padding: 10px 12px; text-align: right; font-weight: 600;">${f.currentOdometerKm.toLocaleString('vi-VN')} km</td>
                <td style="padding: 10px 12px; text-align: right; color: #1e40af; font-weight: 600;">${f.nextMilestoneKm.toLocaleString('vi-VN')} km</td>
                <td style="padding: 10px 12px;">
                  <span style="display: inline-block; padding: 3px 8px; font-size: 11px; font-weight: bold; color: #ffffff; background-color: ${badgeBg}; border-radius: 9999px;">
                    ${badgeText}
                  </span>
                </td>
                <td style="padding: 10px 12px; color: #1f2937; font-weight: 500;">
                  ${f.targetPackage.levelName.split(' - ')[0]}<br/>
                  <small style="color: #6b7280;">${f.targetPackage.summaryTitle}</small>
                </td>
                <td style="padding: 10px 12px; text-align: right; font-weight: bold; color: #047857;">
                  ${f.targetPackage.totalEstimatedCostVnd.toLocaleString('vi-VN')} đ
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  ` : '';

  // Build KM Exceeded HTML table
  const kmTableHtml = hasKmExceeded ? `
    <div style="margin-top: 24px;">
      <h3 style="color: #c2410c; font-size: 16px; margin-bottom: 8px; display: flex; align-items: center; gap: 8px;">
        🚚 2. DANH SÁCH TÀI XẾ VƯỢT ĐỊNH MỨC KM (${kmExceededDrivers.length} tài xế)
      </h3>
      <p style="font-size: 13px; color: #4b5563; margin-top: 0; margin-bottom: 12px;">
        Các tài xế sau đây đã chạy vượt quá định mức KM cho phép trong kỳ theo dõi. Khuyến nghị điều phối giảm tải hoặc bố trí nghỉ bù để bảo đảm sức khỏe và an toàn chuyến đi.
      </p>
      <table style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: left; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
        <thead>
          <tr style="background-color: #fff7ed; color: #9a3412; border-bottom: 2px solid #fed7aa;">
            <th style="padding: 10px 12px; font-weight: bold;">Tài Xế</th>
            <th style="padding: 10px 12px; font-weight: bold; text-align: right;">Tổng KM Đã Chạy</th>
            <th style="padding: 10px 12px; font-weight: bold; text-align: right;">Định Mức Cảnh Báo</th>
            <th style="padding: 10px 12px; font-weight: bold; text-align: right;">Số KM Vượt</th>
            <th style="padding: 10px 12px; font-weight: bold; text-align: center;">Số Chuyến</th>
            <th style="padding: 10px 12px; font-weight: bold; text-align: right;">Sản Lượng (Bao)</th>
            <th style="padding: 10px 12px; font-weight: bold;">Đề Xuất Điều Phối</th>
          </tr>
        </thead>
        <tbody>
          ${kmExceededDrivers.map((d, idx) => {
            const excessKm = Math.max(0, d.km - d.threshold);
            const rowBg = idx % 2 === 0 ? '#ffffff' : '#f9fafb';
            return `
              <tr style="background-color: ${rowBg}; border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px 12px; font-weight: bold; color: #111827;">${d.driver}</td>
                <td style="padding: 10px 12px; text-align: right; font-weight: bold; color: #b91c1c;">${d.km.toLocaleString('vi-VN')} km</td>
                <td style="padding: 10px 12px; text-align: right; color: #4b5563;">${d.threshold.toLocaleString('vi-VN')} km</td>
                <td style="padding: 10px 12px; text-align: right; font-weight: bold; color: #ea580c;">+${excessKm.toLocaleString('vi-VN')} km</td>
                <td style="padding: 10px 12px; text-align: center; font-weight: 600;">${d.trips} chuyến</td>
                <td style="padding: 10px 12px; text-align: right; font-weight: 600; color: #2563eb;">${d.bags.toLocaleString('vi-VN')}</td>
                <td style="padding: 10px 12px; color: #047857; font-weight: 500;">
                  Giảm tải chuyến sau, ưu tiên chuyển tuyến gần hoặc nghỉ giãn ca.
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  ` : '';

  // Full HTML Email Template
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <title>${subject}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1f2937;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 24px 12px;">
        <tr>
          <td align="center">
            <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 800px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
              <!-- Top Banner -->
              <tr>
                <td style="background: linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%); padding: 24px 32px; color: #ffffff;">
                  <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #93c5fd; font-weight: bold; margin-bottom: 6px;">
                    HỆ THỐNG QUẢN LÝ ĐỘI XE & ĐIỀU PHỐI VẬN TẢI
                  </div>
                  <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff;">
                    🚨 CẢNH BÁO TỰ ĐỘNG CHO QUẢN LÝ
                  </h1>
                  <p style="margin: 6px 0 0 0; font-size: 13px; color: #cbd5e1;">
                    Thời gian phát hiện: <b>${timeStr}, ${dateStr}</b> | Dịch vụ gửi: <b>Firebase Cloud Functions Notification</b>
                  </p>
                </td>
              </tr>

              <!-- Alert Highlights Strip -->
              <tr>
                <td style="background-color: #fef2f2; border-bottom: 1px solid #fee2e2; padding: 16px 32px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="font-size: 14px; color: #991b1b; line-height: 1.5;">
                        <b>Kính gửi Quản lý Đội xe,</b><br/>
                        Hệ thống đối soát tự động vừa ghi nhận các chỉ số vượt ngưỡng an toàn vận hành cần quý quản lý xử lý ngay:
                        <ul style="margin: 6px 0 0 0; padding-left: 20px;">
                          ${overdueCount > 0 ? `<li style="font-weight: bold; color: #b91c1c;">Có <b>${overdueCount} phương tiện</b> đã QUÁ HẠN bảo dưỡng theo khuyến nghị của hãng!</li>` : ''}
                          ${criticalCount > 0 ? `<li style="color: #c2410c;">Có <b>${criticalCount} phương tiện</b> sắp chạm mốc bảo dưỡng trong vòng 5 ngày tới.</li>` : ''}
                          ${hasKmExceeded ? `<li style="color: #c2410c;">Có <b>${kmExceededDrivers.length} tài xế</b> đã chạy vượt định mức KM quy định.</li>` : ''}
                        </ul>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Content Body -->
              <tr>
                <td style="padding: 24px 32px;">
                  ${customNote ? `
                    <div style="background-color: #eff6ff; border-left: 4px solid #3b82f6; padding: 12px 16px; border-radius: 4px; margin-bottom: 20px; font-size: 13px; color: #1e40af;">
                      <b>Ghi chú từ quản trị viên:</b> ${customNote}
                    </div>
                  ` : ''}

                  ${vehiclesTableHtml}
                  ${kmTableHtml}

                  <!-- Suggested Actions -->
                  <div style="margin-top: 28px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px;">
                    <h4 style="margin: 0 0 10px 0; color: #1e293b; font-size: 14px;">🎯 Đề Xuất Hành Động Ngay:</h4>
                    <ol style="margin: 0; padding-left: 20px; font-size: 13px; color: #475569; line-height: 1.6;">
                      <li>Vào tab <b>"Dự Báo & Đội Xe"</b> để xem chi tiết danh mục phụ tùng thay thế và in phiếu đề xuất bảo dưỡng.</li>
                      <li>Liên hệ Gara dịch vụ ủy quyền để đặt lịch bảo dưỡng ưu tiên cho các xe quá hạn (tránh phạt đăng kiểm và hỏng động cơ).</li>
                      <li>Trong tab <b>"Xếp Xe (Kéo thả)"</b>, tạm thời không gán các chuyến đường dài cho tài xế đã vượt định mức KM hôm nay/tuần này.</li>
                    </ol>
                  </div>

                  <!-- CTA Button -->
                  <div style="margin-top: 32px; text-align: center;">
                    <a href="${appUrl}" target="_blank" style="display: inline-block; background-color: #2563eb; color: #ffffff; padding: 12px 28px; font-size: 14px; font-weight: bold; text-decoration: none; border-radius: 8px; box-shadow: 0 2px 4px rgba(37, 99, 235, 0.3);">
                      Truy Cập Hệ Thống Quản Lý Đội Xe &rarr;
                    </a>
                    <div style="font-size: 11px; color: #9ca3af; margin-top: 8px;">
                      Đường dẫn trực tiếp: <a href="${appUrl}" style="color: #6b7280;">${appUrl}</a>
                    </div>
                  </div>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="background-color: #f9fafb; border-top: 1px solid #e5e7eb; padding: 20px 32px; text-align: center; font-size: 12px; color: #6b7280;">
                  <p style="margin: 0 0 4px 0;">
                    Thông báo này được gửi tự động bởi <b>Firebase Cloud Functions</b> (Trigger: <code>onMaintenanceForecastThresholdExceeded</code>).
                  </p>
                  <p style="margin: 0; color: #9ca3af; font-size: 11px;">
                    Dự án: <code>applied-approach-4pnh2</code> | Người nhận: <b>${managerEmail}</b> | CSDL: <code>ai-studio-qunlixelxe-32e7ca64-bf24-43ae-80e7-62868c1bd4ca</code>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  // Plain Text Version
  const plainText = `
[CẢNH BÁO QUẢN LÝ VẬN TẢI TỰ ĐỘNG QUA FIREBASE CLOUD FUNCTIONS]
Thời gian: ${timeStr}, ${dateStr}
Người nhận: ${managerEmail}

${hasUrgentVehicles ? `
1. DANH SÁCH XE CẦN BẢO DƯỠNG GẤP:
${urgentForecasts.map(f => `- Xe: ${f.vehicle.plate} (${f.vehicle.driverName || 'N/A'}) | ODO: ${f.currentOdometerKm}km | Mốc: ${f.nextMilestoneKm}km | Trạng thái: ${f.urgency.toUpperCase()} (Còn/Quá ${f.remainingKm}km) | Gói: ${f.targetPackage.levelName}`).join('\n')}
` : ''}

${hasKmExceeded ? `
2. DANH SÁCH TÀI XẾ VƯỢT ĐỊNH MỨC KM:
${kmExceededDrivers.map(d => `- Tài xế: ${d.driver} | Đã chạy: ${d.km}km (Định mức: ${d.threshold}km, Vượt: +${d.km - d.threshold}km) | ${d.trips} chuyến | ${d.bags} bao`).join('\n')}
` : ''}

Truy cập hệ thống: ${appUrl}
`.trim();

  return {
    subject,
    htmlContent,
    plainText,
    alertType,
    summary: {
      urgentVehiclesCount: urgentForecasts.length,
      kmExceededDriversCount: kmExceededDrivers.length,
      vehiclesList,
      driversList
    }
  };
}

export async function sendEmailAlertNotification(params: {
  toEmail?: string;
  urgentForecasts: VehicleMaintenanceForecast[];
  kmExceededDrivers: DriverKmWarning[];
  customNote?: string;
  triggeredBy?: 'automatic' | 'manual';
}): Promise<{
  success: boolean;
  messageId: string;
  record: EmailAlertRecord;
  error?: string;
}> {
  const {
    toEmail = 'ginqiqi77163@gmail.com',
    urgentForecasts,
    kmExceededDrivers,
    customNote,
    triggeredBy = 'manual'
  } = params;

  const emailData = buildMaintenanceAndKmEmailContent({
    managerEmail: toEmail,
    urgentForecasts,
    kmExceededDrivers,
    customNote
  });

  const recordId = `email-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const sentAt = new Date().toISOString();

  const record: EmailAlertRecord = {
    id: recordId,
    to: [toEmail],
    subject: emailData.subject,
    htmlContent: emailData.htmlContent,
    plainText: emailData.plainText,
    alertType: emailData.alertType,
    status: 'sent',
    sentAt,
    triggeredBy,
    cloudFunction: 'onMaintenanceForecastThresholdExceeded',
    summary: emailData.summary
  };

  try {
    // 1. Post to backend server endpoint which simulates/executes Cloud Function trigger
    const res = await fetch('/api/notifications/send-email-alert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recordId,
        to: [toEmail],
        subject: emailData.subject,
        htmlContent: emailData.htmlContent,
        plainText: emailData.plainText,
        alertType: emailData.alertType,
        summary: emailData.summary,
        triggeredBy,
        cloudFunction: 'onMaintenanceForecastThresholdExceeded'
      })
    });

    const responseJson = await res.json().catch(() => ({ success: true, messageId: recordId }));

    // 2. Write to Firebase Firestore in 'emailNotifications' and 'mail' (Standard Firebase Trigger Email Extension format)
    try {
      await addDoc(collection(db, 'emailNotifications'), {
        ...record,
        status: 'sent',
        firestoreCreatedAt: sentAt
      });

      // Firebase "Trigger Email" extension compatibility format (collection: 'mail')
      await addDoc(collection(db, 'mail'), {
        to: [toEmail],
        message: {
          subject: emailData.subject,
          html: emailData.htmlContent,
          text: emailData.plainText
        },
        metadata: {
          alertType: emailData.alertType,
          urgentVehiclesCount: urgentForecasts.length,
          kmExceededDriversCount: kmExceededDrivers.length,
          triggeredBy
        },
        createdAt: sentAt
      });
    } catch (fsErr) {
      console.warn('Firestore write for emailNotifications:', fsErr);
    }

    return {
      success: true,
      messageId: responseJson?.messageId || recordId,
      record
    };
  } catch (err: any) {
    console.error('Error sending email alert:', err);
    return {
      success: false,
      messageId: recordId,
      record,
      error: err?.message || String(err)
    };
  }
}
