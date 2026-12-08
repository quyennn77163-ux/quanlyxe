import React, { useState } from 'react';
import { Trip, Customer, Helper } from '../types';
import { X, FileText, Download, Printer, Share2, Check, AlertCircle, Users, Truck, Calendar, Sparkles, MessageCircle } from 'lucide-react';
import { generateTransportationReportPDF, downloadPDF, printPDF, sharePDFViaZalo } from '../utils/pdfExportService';
import toast from 'react-hot-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  trips: Trip[];
  customers: Customer[];
  helpers: Helper[];
  selectedDate: string;
  defaultDriver?: string;
  driversList: string[];
}

export default function DispatchPdfModal({
  isOpen,
  onClose,
  trips,
  customers,
  helpers,
  selectedDate,
  defaultDriver = 'all',
  driversList
}: Props) {
  const [driverFilter, setDriverFilter] = useState<string>(defaultDriver);
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [includeDriverBreakdown, setIncludeDriverBreakdown] = useState(true);
  const [includeSignatures, setIncludeSignatures] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen) return null;

  // Filter trips by date and driver for preview count
  const dateTrips = trips.filter(t => t.date === selectedDate);
  const targetTrips = driverFilter === 'all' 
    ? dateTrips 
    : dateTrips.filter(t => t.driver === driverFilter);

  const totalBags = targetTrips.reduce((s, t) => s + (Number(t.bags) || 0), 0);
  const totalTrips = targetTrips.length;

  // Format date dd/mm/yyyy
  const dateParts = selectedDate.split('-');
  const formattedDate = dateParts.length === 3 ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}` : selectedDate;

  const handleDownload = async () => {
    if (targetTrips.length === 0) {
      toast.error('Không có chuyến xe nào để xuất PDF.');
      return;
    }
    setIsGenerating(true);
    try {
      const res = await generateTransportationReportPDF(trips, customers, helpers, {
        date: selectedDate,
        driverFilter,
        orientation,
        includeDriverBreakdown,
        includeSignatures
      });
      downloadPDF(res.doc, res.filename);
      toast.success(`Đã tải xuống file PDF: ${res.filename}`);
      onClose();
    } catch (err: any) {
      toast.error('Lỗi tạo PDF: ' + (err?.message || err));
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = async () => {
    if (targetTrips.length === 0) {
      toast.error('Không có chuyến xe nào để in.');
      return;
    }
    setIsGenerating(true);
    try {
      const res = await generateTransportationReportPDF(trips, customers, helpers, {
        date: selectedDate,
        driverFilter,
        orientation,
        includeDriverBreakdown,
        includeSignatures
      });
      printPDF(res.doc);
      toast.success('Đang mở hộp thoại in...');
      onClose();
    } catch (err: any) {
      toast.error('Lỗi khi mở lệnh in: ' + (err?.message || err));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleShareZalo = async () => {
    if (targetTrips.length === 0) {
      toast.error('Không có chuyến xe nào để gửi.');
      return;
    }
    setIsGenerating(true);
    try {
      const res = await generateTransportationReportPDF(trips, customers, helpers, {
        date: selectedDate,
        driverFilter,
        orientation,
        includeDriverBreakdown,
        includeSignatures
      });
      await sharePDFViaZalo(res.doc, res.filename, {
        date: selectedDate,
        driverName: driverFilter,
        totalTrips: res.totalTrips,
        totalBags: res.totalBags,
        totalKg: res.totalKg
      });
      onClose();
    } catch (err: any) {
      toast.error('Lỗi chia sẻ Zalo: ' + (err?.message || err));
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4">
      <div 
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-700 to-primary-900 p-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-xs">
              <FileText size={20} className="text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-base leading-tight">Xuất Báo Cáo Vận Tải PDF</h3>
              <p className="text-primary-200 text-xs mt-0.5">In ấn lệnh điều xe hoặc chia sẻ nhanh qua Zalo</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-primary-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Quick Summary Badge */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/80 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Calendar size={14} className="text-primary-600 dark:text-primary-400" />
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Ngày: <span className="font-mono text-primary-600 dark:text-primary-400">{formattedDate}</span>
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono">
              <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-bold">
                {totalTrips} chuyến
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                {totalBags} bao
              </span>
            </div>
          </div>

          {/* Option 1: Select Driver Scope */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Phạm Vi Báo Cáo & Đối Tượng Nhận
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDriverFilter('all')}
                className={`p-2.5 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer ${
                  driverFilter === 'all'
                    ? 'border-primary-500 bg-primary-50/40 dark:bg-primary-950/40 text-primary-800 dark:text-primary-200 ring-2 ring-primary-500/20'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Toàn Bộ Đội Xe</span>
                  {driverFilter === 'all' && <Check size={14} className="text-primary-600" />}
                </div>
                <span className="text-[10px] font-normal text-slate-500 block mt-0.5">
                  Tổng hợp tất cả tài xế ({dateTrips.length} chuyến)
                </span>
              </button>

              <div className="relative">
                <select
                  value={driverFilter === 'all' ? '' : driverFilter}
                  onChange={(e) => setDriverFilter(e.target.value || 'all')}
                  className={`w-full p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer outline-none ${
                    driverFilter !== 'all'
                      ? 'border-primary-500 bg-primary-50/40 dark:bg-primary-950/40 text-primary-800 dark:text-primary-200 ring-2 ring-primary-500/20'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <option value="">Chọn riêng 1 tài xế...</option>
                  {driversList.map(d => {
                    const c = dateTrips.filter(t => t.driver === d).length;
                    return (
                      <option key={d} value={d}>
                        Tài xế {d} ({c} chuyến)
                      </option>
                    );
                  })}
                </select>
                <span className="text-[10px] text-slate-500 block mt-0.5 px-1 truncate">
                  {driverFilter !== 'all' ? `Đang chọn: ${driverFilter}` : 'Lập phiếu riêng cho tài xế'}
                </span>
              </div>
            </div>
          </div>

          {/* Option 2: Orientation */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Định Dạng Khổ Giấy (A4)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrientation('landscape')}
                className={`p-2 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer transition-all ${
                  orientation === 'landscape'
                    ? 'border-primary-500 bg-primary-50/40 dark:bg-primary-950/40 text-primary-800 dark:text-primary-200 ring-2 ring-primary-500/20'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div>
                  <span>Khổ Ngang (Landscape)</span>
                  <span className="text-[10px] font-normal text-slate-500 block">Đầy đủ 12 cột chi tiết nhất</span>
                </div>
                {orientation === 'landscape' && <Check size={14} className="text-primary-600" />}
              </button>

              <button
                type="button"
                onClick={() => setOrientation('portrait')}
                className={`p-2 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer transition-all ${
                  orientation === 'portrait'
                    ? 'border-primary-500 bg-primary-50/40 dark:bg-primary-950/40 text-primary-800 dark:text-primary-200 ring-2 ring-primary-500/20'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div>
                  <span>Khổ Dọc (Portrait)</span>
                  <span className="text-[10px] font-normal text-slate-500 block">Chuẩn kẹp hồ sơ chứng từ</span>
                </div>
                {orientation === 'portrait' && <Check size={14} className="text-primary-600" />}
              </button>
            </div>
          </div>

          {/* Additional Options */}
          <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
            <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeDriverBreakdown}
                onChange={e => setIncludeDriverBreakdown(e.target.checked)}
                className="rounded text-primary-600 w-4 h-4 cursor-pointer"
              />
              <span>Kèm bảng tổng hợp sản lượng theo từng xe (Subtotal Driver)</span>
            </label>

            <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeSignatures}
                onChange={e => setIncludeSignatures(e.target.checked)}
                className="rounded text-primary-600 w-4 h-4 cursor-pointer"
              />
              <span>Kèm khung chữ ký xác nhận (Người lập, Thủ kho, Tài xế)</span>
            </label>
          </div>

          {targetTrips.length === 0 && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
              <AlertCircle size={16} className="shrink-0 text-amber-600" />
              <span>Không tìm thấy chuyến xe nào phù hợp với bộ lọc ngày và tài xế này.</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 dark:bg-slate-850 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Đóng
          </button>

          <div className="w-full sm:w-auto flex items-center gap-2">
            {/* Print Button */}
            <button
              type="button"
              disabled={isGenerating || targetTrips.length === 0}
              onClick={handlePrint}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 hover:border-slate-400 flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:opacity-50"
              title="Mở trình in ấn trực tiếp"
            >
              <Printer size={15} className="text-slate-600 dark:text-slate-300" />
              <span>In Ấn</span>
            </button>

            {/* Zalo Share Button */}
            <button
              type="button"
              disabled={isGenerating || targetTrips.length === 0}
              onClick={handleShareZalo}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:opacity-50"
              title="Gửi file PDF và tin nhắn tóm tắt qua Zalo"
            >
              <MessageCircle size={15} />
              <span>Gửi Zalo</span>
            </button>

            {/* Download PDF Button */}
            <button
              type="button"
              disabled={isGenerating || targetTrips.length === 0}
              onClick={handleDownload}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer disabled:opacity-50"
              title="Tải file PDF về máy"
            >
              <Download size={15} />
              <span>Tải PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
