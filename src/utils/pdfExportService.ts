import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Trip, Customer, Helper } from '../types';
import { getPdfDoc } from './pdfHelper';
import { getTripKg } from './calculations';
import { formatUnitTypeVi } from './exportExcel';
import { getWarehouseDisplayLabel } from './warehouse';
import { getTripStatus } from '../pages/DispatchBoard';
import toast from 'react-hot-toast';

export interface PDFExportOptions {
  date: string;
  driverFilter?: string; // 'all' or specific driver name
  orientation?: 'landscape' | 'portrait';
  companyName?: string;
  reportTitle?: string;
  includeDriverBreakdown?: boolean;
  includeSignatures?: boolean;
}

export interface GeneratedPDFResult {
  doc: jsPDF;
  filename: string;
  blob: Blob;
  totalTrips: number;
  totalBags: number;
  totalKg: number;
  activeDriversCount: number;
}

/**
 * Generates a high-fidelity, professional logistics transportation manifest PDF
 */
export async function generateTransportationReportPDF(
  trips: Trip[],
  customers: Customer[],
  helpers: Helper[],
  options: PDFExportOptions
): Promise<GeneratedPDFResult> {
  const {
    date,
    driverFilter = 'all',
    orientation = 'landscape',
    companyName = 'HỆ THỐNG ĐIỀU VẬN & LOGISTICS ĐỘI XE',
    reportTitle = 'BẢNG ĐIỀU PHỐI VẬN TẢI & LỆNH GIAO HÀNG HÀNG NGÀY',
    includeDriverBreakdown = true,
    includeSignatures = true
  } = options;

  // Filter trips by date and optional driver
  let filteredTrips = trips.filter(t => t.date === date);
  if (driverFilter && driverFilter !== 'all') {
    filteredTrips = filteredTrips.filter(t => t.driver === driverFilter);
  }

  // Sort trips by driver name, then trip number
  filteredTrips.sort((a, b) => {
    const dComp = (a.driver || '').localeCompare(b.driver || '', 'vi');
    if (dComp !== 0) return dComp;
    return (a.tripNumber || 0) - (b.tripNumber || 0);
  });

  const totalTrips = filteredTrips.length;
  const totalBags = filteredTrips.reduce((s, t) => s + (Number(t.bags) || 0), 0);
  const totalKg = filteredTrips.reduce((s, t) => s + getTripKg(t), 0);
  const activeDrivers = Array.from(new Set(filteredTrips.map(t => t.driver || 'Chưa xếp xe'))).filter(d => d !== 'Chưa xếp xe');
  const activeDriversCount = activeDrivers.length;

  const doc = await getPdfDoc({
    orientation,
    unit: 'mm',
    format: 'a4'
  });

  doc.setProperties({
    title: `${reportTitle} - ${date}`,
    subject: `Lệnh điều phối xe vận tải ngày ${date}`,
    author: companyName,
    creator: 'AI Studio Logistics Fleet Manager'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;

  // Formatted date string (dd/mm/yyyy)
  const dateParts = date.split('-');
  const formattedDate = dateParts.length === 3 ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}` : date;
  const exportTimestamp = new Date().toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  // ================= 1. HEADER SECTION =================
  let currentY = margin;

  // Top header company banner
  doc.setFont('Roboto', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59); // Slate-800
  doc.text(companyName.toUpperCase(), margin, currentY);

  doc.setFont('Roboto', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139); // Slate-500
  doc.text(`Thời gian xuất: ${exportTimestamp}`, pageWidth - margin, currentY, { align: 'right' });

  currentY += 6;

  // Main Document Title
  doc.setFont('Roboto', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42); // Slate-900
  const titleText = driverFilter !== 'all' 
    ? `LỆNH VẬN CHUYỂN & GIAO HÀNG - XE ${driverFilter.toUpperCase()}`
    : reportTitle;
  doc.text(titleText, pageWidth / 2, currentY, { align: 'center' });

  currentY += 5.5;

  // Subtitle / Date & Driver Scope
  doc.setFont('Roboto', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105); // Slate-600
  const scopeText = driverFilter !== 'all'
    ? `Ngày vận chuyển: ${formattedDate}  |  Tài xế nhận lệnh: ${driverFilter}`
    : `Ngày điều phối: ${formattedDate}  |  Phạm vi: Toàn bộ đội xe (${activeDriversCount} xe vận hành)`;
  doc.text(scopeText, pageWidth / 2, currentY, { align: 'center' });

  currentY += 5;

  // ================= 2. KPI SUMMARY BANNER =================
  const kpiBoxHeight = 11;
  doc.setFillColor(248, 250, 252); // Slate-50
  doc.setDrawColor(226, 232, 240); // Slate-200
  doc.roundedRect(margin, currentY, pageWidth - margin * 2, kpiBoxHeight, 2, 2, 'FD');

  const kpiItems = [
    { label: 'TỔNG CHUYẾN', val: `${totalTrips} chuyến` },
    { label: 'TỔNG SỐ BAO', val: `${totalBags.toLocaleString()} bao` },
    { label: 'TỔNG KHỐI LƯỢNG', val: `${(totalKg / 1000).toFixed(1)} tấn (${totalKg.toLocaleString()} kg)` },
    { label: 'XE HOẠT ĐỘNG', val: `${activeDriversCount} xe tải` }
  ];

  const colWidth = (pageWidth - margin * 2) / kpiItems.length;
  kpiItems.forEach((item, idx) => {
    const xPos = margin + idx * colWidth + colWidth / 2;
    doc.setFont('Roboto', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(item.label, xPos, currentY + 4, { align: 'center' });

    doc.setFont('Roboto', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(item.val, xPos, currentY + 8.5, { align: 'center' });
  });

  currentY += kpiBoxHeight + 4;

  // ================= 3. DETAILED TRIPS TABLE =================
  const tableRows = filteredTrips.map((t, idx) => {
    const customer = customers.find(c => c.id === t.customerId);
    const customerName = t.customerName || (customer ? customer.name : 'Khách lẻ');
    const customerCode = customer?.code ? ` [${customer.code}]` : '';
    const customerAddr = customer?.address ? `${customer.address}` : '';
    const distanceStr = customer?.distanceKm ? ` (${customer.distanceKm} km)` : '';

    const tripHelpers = (t.helperIds || []).map(hId => {
      const h = helpers.find(x => x.id === hId);
      return h ? h.name : '';
    }).filter(Boolean).join(', ') || 'Không có';

    const warehouseLabel = t.warehouse ? getWarehouseDisplayLabel(t.warehouse) : '-';
    const goodsLabel = t.unitType === 'tui' && t.customKg ? `Túi (${t.customKg}kg)` : formatUnitTypeVi(t.unitType);
    const tripKg = getTripKg(t);
    const status = getTripStatus(t);

    return [
      (idx + 1).toString(),
      t.driver || 'Chưa xếp',
      `C${t.tripNumber}`,
      `${customerName}${customerCode}`,
      `${customerAddr}${distanceStr}` || '-',
      warehouseLabel,
      goodsLabel,
      `${t.bags}`,
      `${tripKg.toLocaleString()}`,
      tripHelpers,
      status,
      t.note || ''
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [[
      'STT',
      'Tài Xế',
      'Chuyến',
      'Khách Hàng',
      'Địa Chỉ Giao Hàng',
      'Kho Xuất',
      'Quy Cách',
      'Số Bao',
      'KG',
      'Lơ Xe',
      'Trạng Thái',
      'Ghi Chú Dặn Dò'
    ]],
    body: tableRows,
    theme: 'grid',
    margin: { left: margin, right: margin, bottom: 20 },
    styles: {
      font: 'Roboto',
      fontSize: 7.5,
      cellPadding: 1.8,
      overflow: 'linebreak',
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.15
    },
    headStyles: {
      font: 'Roboto',
      fontStyle: 'bold',
      fillColor: [15, 23, 42], // Slate-900 Navy
      textColor: [255, 255, 255],
      fontSize: 8,
      halign: 'center',
      valign: 'middle'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252] // Slate-50 alternate rows
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },  // STT
      1: { halign: 'center', fontStyle: 'bold', cellWidth: 20 }, // Driver
      2: { halign: 'center', fontStyle: 'bold', cellWidth: 14 }, // Trip C1, C2
      3: { halign: 'left', fontStyle: 'bold', cellWidth: 38 },   // Customer
      4: { halign: 'left', cellWidth: 42 },   // Address
      5: { halign: 'center', cellWidth: 18 },  // Warehouse
      6: { halign: 'center', cellWidth: 22 },  // Goods type
      7: { halign: 'right', fontStyle: 'bold', cellWidth: 16 },   // Bags
      8: { halign: 'right', cellWidth: 18 },   // Kg
      9: { halign: 'center', cellWidth: 22 },  // Helpers
      10: { halign: 'center', cellWidth: 22 }, // Status
      11: { halign: 'left', cellWidth: 'auto' } // Notes
    },
    didDrawPage: (data) => {
      // Running Page Footer
      const totalPagesExp = '{total_pages_count_string}';
      const footerY = pageHeight - 8;

      doc.setFont('Roboto', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184); // Slate-400
      doc.text(
        `* Tài xế có trách nhiệm kiểm tra đúng chủng loại hàng, số bao và phiếu cân kho trước khi xe lăn bánh.`,
        margin,
        footerY
      );

      const pageStr = `Trang ${data.pageNumber} / ${totalPagesExp}`;
      doc.text(pageStr, pageWidth - margin, footerY, { align: 'right' });
    }
  });

  let finalY = (doc as any).lastAutoTable?.finalY || currentY + 50;

  // ================= 4. DRIVER SUMMARY BREAKDOWN (If showing all drivers and space permits) =================
  if (includeDriverBreakdown && driverFilter === 'all' && activeDrivers.length > 0) {
    // Check if new page is needed
    if (finalY + 35 > pageHeight - 20) {
      doc.addPage();
      finalY = margin + 5;
    } else {
      finalY += 5;
    }

    doc.setFont('Roboto', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('TỔNG HỢP SẢN LƯỢNG THEO TỪNG XE / TÀI XẾ:', margin, finalY);

    finalY += 3;

    const driverSummaryData = activeDrivers.map(drv => {
      const dTrips = filteredTrips.filter(t => t.driver === drv);
      const dBags = dTrips.reduce((s, t) => s + (Number(t.bags) || 0), 0);
      const dKg = dTrips.reduce((s, t) => s + getTripKg(t), 0);
      return [
        drv,
        `${dTrips.length} chuyến`,
        `${dBags.toLocaleString()} bao`,
        `${(dKg / 1000).toFixed(2)} tấn (${dKg.toLocaleString()} kg)`
      ];
    });

    autoTable(doc, {
      startY: finalY,
      head: [['Tài Xế', 'Số Chuyến', 'Tổng Số Bao', 'Tổng Khối Lượng']],
      body: driverSummaryData,
      theme: 'grid',
      margin: { left: margin, right: margin },
      styles: { font: 'Roboto', fontSize: 7.5, cellPadding: 1.5 },
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
      columnStyles: {
        0: { fontStyle: 'bold', halign: 'center', cellWidth: 40 },
        1: { halign: 'center', cellWidth: 30 },
        2: { halign: 'right', fontStyle: 'bold', cellWidth: 40 },
        3: { halign: 'right', cellWidth: 50 }
      }
    });

    finalY = (doc as any).lastAutoTable?.finalY || finalY + 25;
  }

  // ================= 5. SIGNATURES & VERIFICATION BLOCK =================
  if (includeSignatures) {
    if (finalY + 35 > pageHeight - 20) {
      doc.addPage();
      finalY = margin + 10;
    } else {
      finalY += 8;
    }

    const signColWidth = (pageWidth - margin * 2) / 3;
    const signPositions = [
      { title: 'NGƯỜI LẬP LỆNH', sub: '(Ký & ghi rõ họ tên)', x: margin + signColWidth * 0.5 },
      { title: 'THỦ KHO XUẤT HÀNG', sub: '(Ký & xác nhận đủ hàng)', x: margin + signColWidth * 1.5 },
      { title: 'ĐẠI DIỆN TÀI XẾ NHẬN LỆNH', sub: '(Ký & nhận lệnh vận chuyển)', x: margin + signColWidth * 2.5 }
    ];

    signPositions.forEach(pos => {
      doc.setFont('Roboto', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text(pos.title, pos.x, finalY, { align: 'center' });

      doc.setFont('Roboto', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text(pos.sub, pos.x, finalY + 4, { align: 'center' });
    });
  }

  // Replace total pages placeholder
  if (typeof (doc as any).putTotalPages === 'function') {
    (doc as any).putTotalPages('{total_pages_count_string}');
  }

  const cleanDriverSlug = driverFilter === 'all' ? 'Toan_Doi_Xe' : driverFilter.replace(/\s+/g, '_');
  const filename = `Bao_Cao_Dieu_Xe_${cleanDriverSlug}_${date}.pdf`;
  const blob = doc.output('blob');

  return {
    doc,
    filename,
    blob,
    totalTrips,
    totalBags,
    totalKg,
    activeDriversCount
  };
}

/**
 * Download the generated PDF directly
 */
export function downloadPDF(doc: jsPDF, filename: string) {
  doc.save(filename);
}

/**
 * Open print dialog for the generated PDF
 */
export function printPDF(doc: jsPDF) {
  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);
  const printWindow = window.open(blobUrl, '_blank');
  if (printWindow) {
    printWindow.addEventListener('load', () => {
      printWindow.focus();
      printWindow.print();
    });
  } else {
    // Fallback: create hidden iframe
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.src = blobUrl;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    };
  }
}

/**
 * Share PDF file or summary text via Zalo
 */
export async function sharePDFViaZalo(
  doc: jsPDF,
  filename: string,
  summary: {
    date: string;
    driverName?: string;
    totalTrips: number;
    totalBags: number;
    totalKg: number;
  }
) {
  const blob = doc.output('blob');
  const file = new File([blob], filename, { type: 'application/pdf' });

  const dateParts = summary.date.split('-');
  const fDate = dateParts.length === 3 ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}` : summary.date;

  const targetLabel = summary.driverName && summary.driverName !== 'all'
    ? `Tài xế ${summary.driverName}`
    : 'Toàn Đội Xe';

  const shareText = `📋 BẢNG LỆNH ĐIỀU PHỐI VẬN TẢI (${fDate})\n` +
    `👤 Đối tượng: ${targetLabel}\n` +
    `🚚 Số chuyến: ${summary.totalTrips} chuyến\n` +
    `📦 Số bao: ${summary.totalBags.toLocaleString()} bao (${(summary.totalKg / 1000).toFixed(1)} tấn)\n` +
    `📎 Đã xuất file PDF đính kèm: ${filename}\n` +
    `Vui lòng xem chi tiết lịch trình và ký nhận hàng!`;

  // 1. Check if native Web Share API supports file sharing (Mobile phones / Zalo App / Tablets)
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: `Lệnh Điều Xe ${summary.driverName || ''} - ${fDate}`,
        text: shareText
      });
      toast.success('Đã mở chia sẻ Zalo / Thiết bị!');
      return { method: 'native-share' };
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.warn('Share file aborted or failed, falling back to copy & download', err);
      } else {
        return { method: 'cancelled' };
      }
    }
  }

  // 2. Fallback for Desktop & Browsers without direct file share:
  // Automatically trigger download of the PDF file
  doc.save(filename);

  // Copy structured summary message to clipboard
  try {
    await navigator.clipboard.writeText(shareText);
    toast.success('Đã tải PDF và sao chép tóm tắt Zalo vào bộ nhớ tạm! Đang mở Zalo...', { duration: 4000 });
  } catch {
    toast.success('Đã tải file PDF về máy!');
  }

  // Open Zalo Web in a new tab for instant drag-and-drop / paste
  setTimeout(() => {
    window.open('https://chat.zalo.me', '_blank');
  }, 600);

  return { method: 'download-and-copy', text: shareText };
}
