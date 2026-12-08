import { Trip, Customer, Helper, Settings } from '../types';

export interface ZaloWebhookSendParams {
  webhookUrl: string;
  secretToken?: string;
  channelName?: string;
  messageText: string;
  driver?: string;
  date?: string;
  trips?: Trip[];
  isTest?: boolean;
}

export interface ZaloWebhookResult {
  success: boolean;
  message?: string;
  error?: string;
  statusCode?: number;
  upstreamResponse?: any;
}

/**
 * Format standard transport dispatch text for Zalo
 */
export function formatZaloDispatchMessage({
  trips,
  customers,
  helpers,
  driver,
  date,
  vehiclePlate,
  includeMapsLink = true,
  includeWeight = true,
  includeWarehouse = true
}: {
  trips: Trip[];
  customers: Customer[];
  helpers: Helper[];
  driver: string;
  date: string;
  vehiclePlate?: string;
  includeMapsLink?: boolean;
  includeWeight?: boolean;
  includeWarehouse?: boolean;
}): string {
  const customerMap = new Map<string, Customer>();
  customers.forEach(c => customerMap.set(c.id, c));

  const helperMap = new Map<string, string>();
  helpers.forEach(h => helperMap.set(h.id, h.name));

  const driverTrips = trips
    .filter(t => t.driver === driver && t.date === date)
    .sort((a, b) => a.tripNumber - b.tripNumber);

  if (driverTrips.length === 0) {
    return `Không có chuyến xe nào được điều phối cho tài xế ${driver} trong ngày ${date}.`;
  }

  const totalBags = driverTrips.reduce((s, t) => s + (Number(t.bags) || 0), 0);
  const totalTons = (totalBags * 25 / 1000).toFixed(1);
  const plate = vehiclePlate || 'Đội xe';

  // Find helpers assigned to this driver
  const helperNames = Array.from(new Set(
    driverTrips.flatMap(t => {
      if (t.helperIds && t.helperIds.length > 0) {
        return t.helperIds.map(hid => helperMap.get(hid) || hid);
      }
      if (t.helperId) {
        return [helperMap.get(t.helperId) || t.helperId];
      }
      return [];
    })
  )).join(', ') || 'Chưa xếp lơ';

  const dateFormatted = date.split('-').reverse().join('/');
  let text = `🚛 [LỆNH ĐIỀU VẬN - ${dateFormatted}]\n`;
  text += `👤 Tài xế: ${driver} | 🚚 Xe: ${plate}\n`;
  text += `👥 Lơ xe: ${helperNames}\n`;
  text += `📍 Tổng cộng: ${driverTrips.length} chuyến | ${totalBags.toLocaleString()} bao (~${totalTons} tấn)\n`;
  text += `──────────────────────\n`;

  driverTrips.forEach(t => {
    const cust = t.customerId ? customerMap.get(t.customerId) : null;
    const custName = cust ? cust.name : (t.customerName || 'Khách hàng');
    const custCode = cust?.code ? `[${cust.code}] ` : '';
    const address = cust?.address || 'Theo thỏa thuận';
    const wh = t.warehouse ? ` (${t.warehouse})` : '';

    text += `🔹 Chuyến ${t.tripNumber} (C${t.tripNumber}): ${custCode}${custName}\n`;
    if (includeWeight) {
      text += `   📦 Số lượng: ${t.bags.toLocaleString()} bao${includeWarehouse ? wh : ''}\n`;
    }
    text += `   🏠 Địa chỉ: ${address}\n`;

    if (includeMapsLink) {
      if (cust?.lat && cust?.lng) {
        text += `   🗺️ Chỉ đường: https://www.google.com/maps/dir/?api=1&destination=${cust.lat},${cust.lng}\n`;
      } else if (cust?.address) {
        text += `   🗺️ Chỉ đường: https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(cust.address)}\n`;
      }
    }
    if (t.note) {
      text += `   ⚠️ Lưu ý: ${t.note}\n`;
    }
    text += `\n`;
  });

  text += `⚠️ Yêu cầu: Kiểm tra kỹ niêm phong, chằng buộc hàng an toàn trước khi xuất bến! Chúc anh lái xe vạn dặm bình an.`;
  return text;
}

/**
 * Send dispatch data or notification via Zalo Webhook API proxy
 */
export async function sendZaloDispatchWebhook(params: ZaloWebhookSendParams): Promise<ZaloWebhookResult> {
  const { webhookUrl, secretToken, channelName, messageText, driver, date, trips, isTest } = params;

  if (!webhookUrl || !webhookUrl.trim().startsWith('http')) {
    return {
      success: false,
      error: 'Vui lòng cấu hình Webhook URL Zalo hợp lệ trong trang Cài Đặt!'
    };
  }

  const payloadData = trips && trips.length > 0 ? {
    driver,
    date,
    tripsCount: trips.length,
    totalBags: trips.reduce((s, t) => s + (Number(t.bags) || 0), 0),
    tripsSummary: trips.map(t => ({
      tripNumber: t.tripNumber,
      bags: t.bags,
      customerId: t.customerId,
      customerName: t.customerName,
      warehouse: t.warehouse,
      status: t.status,
      note: t.note
    }))
  } : undefined;

  try {
    const res = await fetch('/api/zalo-webhook/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        webhookUrl: webhookUrl.trim(),
        secretToken: secretToken?.trim() || undefined,
        channelName: channelName?.trim() || undefined,
        messageText,
        driver,
        date,
        payload: payloadData,
        isTest: !!isTest
      })
    });

    const data = await res.json();
    if (res.ok && data.success) {
      return {
        success: true,
        message: data.message || 'Đã gửi thông báo điều vận qua Zalo thành công!',
        statusCode: data.statusCode || 200,
        upstreamResponse: data.upstreamResponse
      };
    } else {
      return {
        success: false,
        error: data.error || `Lỗi máy chủ Webhook (HTTP ${res.status})`,
        statusCode: data.statusCode || res.status,
        upstreamResponse: data.upstreamResponse
      };
    }
  } catch (err: any) {
    // Fallback: If running in standalone environment where server proxy might be unreachable,
    // attempt direct fetch (if webhook supports CORS)
    console.warn('[Zalo Webhook] Proxy failed, trying direct browser fetch fallback:', err);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (secretToken && secretToken.trim()) {
        headers['Authorization'] = `Bearer ${secretToken.trim()}`;
      }

      const directRes = await fetch(webhookUrl.trim(), {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: messageText,
          text: messageText,
          content: messageText,
          channel: channelName,
          driver,
          date,
          timestamp: new Date().toISOString(),
          isTest: !!isTest
        })
      });

      if (directRes.ok) {
        return {
          success: true,
          message: 'Đã gửi qua Zalo Webhook trực tiếp thành công!',
          statusCode: directRes.status
        };
      } else {
        return {
          success: false,
          error: `Webhook trả về mã lỗi HTTP ${directRes.status}`,
          statusCode: directRes.status
        };
      }
    } catch (directErr: any) {
      return {
        success: false,
        error: err.message || 'Không thể kết nối tới Webhook URL Zalo. Vui lòng kiểm tra lại đường dẫn và mạng!'
      };
    }
  }
}

/**
 * Test ping Zalo Webhook connection
 */
export async function testZaloWebhookConnection({
  webhookUrl,
  secretToken,
  channelName
}: {
  webhookUrl: string;
  secretToken?: string;
  channelName?: string;
}): Promise<ZaloWebhookResult> {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('vi-VN');
  const dateStr = now.toLocaleDateString('vi-VN');

  const testMessage = `🔔 [TEST KẾT NỐI ZALO WEBHOOK]\n` +
    `⚡ Hệ thống Quản Lý Điều Xe vừa gửi kiểm tra kết nối lúc ${timeStr} ngày ${dateStr}.\n` +
    `✅ Trạng thái: Kết nối Webhook hoạt động bình thường!\n` +
    `📌 Kênh nhận: ${channelName || 'Mặc định'}\n` +
    `🚀 Sẵn sàng tự động gửi lệnh điều vận sang Zalo khi tạo chuyến mới.`;

  return sendZaloDispatchWebhook({
    webhookUrl,
    secretToken,
    channelName,
    messageText: testMessage,
    isTest: true
  });
}
