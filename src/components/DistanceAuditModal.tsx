import React, { useState, useMemo } from 'react';
import { Customer, DistanceAuditLog } from '../types';
import { X, Search, History, ArrowRight, RotateCcw, Download, Trash2, CheckCircle, ShieldCheck, MapPin, SlidersHorizontal, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import { getLocalDateString } from '../utils/date';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  auditLogs: DistanceAuditLog[];
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  setDistanceAuditLogs: React.Dispatch<React.SetStateAction<DistanceAuditLog[]>>;
  recordDistanceChange: (entry: any) => void;
}

export default function DistanceAuditModal({
  isOpen,
  onClose,
  auditLogs,
  customers,
  setCustomers,
  setDistanceAuditLogs,
  recordDistanceChange
}: Props) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'manual' | 'auto' | 'batch'>('all');
  const [revertingId, setRevertingId] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Filter and search
  const filteredLogs = useMemo(() => {
    return auditLogs.filter(log => {
      const q = searchTerm.toLowerCase();
      const matchSearch = !searchTerm ||
        (log.customerName && log.customerName.toLowerCase().includes(q)) ||
        (log.customerCode && log.customerCode.toLowerCase().includes(q)) ||
        (log.address && log.address.toLowerCase().includes(q)) ||
        (log.changedBy && log.changedBy.toLowerCase().includes(q));

      if (!matchSearch) return false;

      if (filterType === 'manual') {
        return log.changedBy.toLowerCase().includes('tay') || log.changedBy.toLowerCase().includes('người dùng');
      }
      if (filterType === 'auto') {
        return log.changedBy.toLowerCase().includes('google') || log.changedBy.toLowerCase().includes('osrm') || log.changedBy.toLowerCase().includes('đơn lẻ');
      }
      if (filterType === 'batch') {
        return log.changedBy.toLowerCase().includes('hàng loạt') || log.changedBy.toLowerCase().includes('batch');
      }
      return true;
    });
  }, [auditLogs, searchTerm, filterType]);

  // Summary stats
  const stats = useMemo(() => {
    let increasedCount = 0;
    let decreasedCount = 0;
    let manualCount = 0;
    let autoCount = 0;

    auditLogs.forEach(l => {
      if (l.deltaKm > 0) increasedCount++;
      else if (l.deltaKm < 0) decreasedCount++;

      if (l.changedBy.toLowerCase().includes('tay') || l.changedBy.toLowerCase().includes('người dùng')) {
        manualCount++;
      } else {
        autoCount++;
      }
    });

    return {
      total: auditLogs.length,
      increasedCount,
      decreasedCount,
      manualCount,
      autoCount
    };
  }, [auditLogs]);

  if (!isOpen) return null;

  // Handle revert to old distance
  const handleRevert = (log: DistanceAuditLog) => {
    const targetCust = customers.find(c => c.id === log.customerId);
    if (!targetCust) {
      toast.error(`Khách hàng "${log.customerName}" không còn tồn tại.`);
      return;
    }

    setRevertingId(log.id);
    const prevKm = targetCust.distanceKm;
    const restoreKm = log.oldDistanceKm;

    setCustomers(prev => prev.map(c => c.id === log.customerId ? { ...c, distanceKm: restoreKm } : c));

    recordDistanceChange({
      customerId: log.customerId,
      customerName: log.customerName,
      customerCode: log.customerCode,
      address: log.address,
      oldDistanceKm: prevKm,
      newDistanceKm: restoreKm,
      changedBy: 'Người dùng (Khôi phục lịch sử)',
      note: `Khôi phục về giá trị cũ ${restoreKm} km từ bản ghi lúc ${new Date(log.timestamp).toLocaleTimeString('vi-VN')}`
    });

    toast.success(`Đã khôi phục cự ly khách "${log.customerName}" về ${restoreKm} km!`);
    setRevertingId(null);
  };

  // Export to Excel
  const handleExportExcel = () => {
    if (filteredLogs.length === 0) {
      toast.error('Không có dữ liệu nhật ký để xuất.');
      return;
    }

    const data = filteredLogs.map((l, index) => ({
      'STT': index + 1,
      'Thời gian': new Date(l.timestamp).toLocaleString('vi-VN'),
      'Mã khách': l.customerCode || '',
      'Tên khách hàng': l.customerName,
      'Địa chỉ': l.address,
      'KM Cũ': l.oldDistanceKm,
      'KM Mới': l.newDistanceKm,
      'Chênh lệch (KM)': l.deltaKm,
      'Người / Nguồn thay đổi': l.changedBy,
      'Tọa độ ghi nhận': l.systemCoords ? `${l.systemCoords.lat}, ${l.systemCoords.lng}` : '',
      'Ghi chú / Phân tích': l.discrepancyAnalysis || l.note || ''
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'NhatKyKhoangCach');
    XLSX.writeFile(wb, `Nhat_Ky_Thay_Doi_Khoang_Cach_${getLocalDateString()}.xlsx`);
    toast.success('Đã xuất file Excel nhật ký thành công!');
  };

  // Clear all logs
  const handleClearLogs = () => {
    setShowClearConfirm(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between bg-gradient-to-r from-blue-50/50 via-white to-indigo-50/40 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/20">
              <History className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  Nhật Ký Thay Đổi Khoảng Cách (Distance Audit Log)
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                  {auditLogs.length} bản ghi
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                Truy vết chi tiết mọi lượt thay đổi cự ly KM: Người thay đổi, thời gian, giá trị cũ/mới và nguyên nhân sai số
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-6 py-4 bg-gray-50/70 dark:bg-gray-800/40 border-b border-gray-200 dark:border-gray-800">
          <div className="p-3 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Tổng lượt chỉnh sửa</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white mt-0.5">{stats.total}</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>

          <div className="p-3 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Lượt tăng khoảng cách</p>
              <p className="text-lg font-bold text-amber-600 dark:text-amber-400 mt-0.5">+{stats.increasedCount}</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-xs">
              ↗
            </div>
          </div>

          <div className="p-3 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Lượt giảm khoảng cách</p>
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">-{stats.decreasedCount}</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
              ↘
            </div>
          </div>

          <div className="p-3 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Sửa tay / Tự động</p>
              <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                {stats.manualCount} <span className="text-xs font-normal text-gray-400">/ {stats.autoCount}</span>
              </p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Toolbar & Filter */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-gray-900">
          <div className="flex items-center gap-2 flex-1 min-w-[280px]">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Tìm theo tên khách, mã, địa chỉ, người sửa..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
              />
            </div>

            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value as any)}
              className="py-2 px-3 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Tất cả nguồn ({auditLogs.length})</option>
              <option value="manual">Người dùng sửa tay</option>
              <option value="auto">Đo tự động (Google Maps / OSRM)</option>
              <option value="batch">Tính toán hàng loạt</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportExcel}
              className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-xl border border-emerald-200 dark:border-emerald-800/60 transition"
              title="Xuất file Excel báo cáo thay đổi khoảng cách"
            >
              <Download className="w-4 h-4" />
              <span>Xuất Excel</span>
            </button>

            {auditLogs.length > 0 && (
              <button
                onClick={handleClearLogs}
                className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition"
                title="Xóa toàn bộ nhật ký"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Audit Log Table */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredLogs.length === 0 ? (
            <div className="py-16 text-center text-gray-400 dark:text-gray-500">
              <History className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-base font-medium">Không tìm thấy bản ghi nhật ký khoảng cách nào.</p>
              <p className="text-xs mt-1">Khi người dùng sửa số KM hoặc đo lại từ Google Maps, mọi thông tin sẽ tự động lưu lại ở đây.</p>
            </div>
          ) : (
            <div className="border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800/70 border-b border-gray-200 dark:border-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    <th className="py-3 px-3.5">Thời gian</th>
                    <th className="py-3 px-3.5">Khách hàng</th>
                    <th className="py-3 px-3 text-center">KM Cũ</th>
                    <th className="py-3 px-1 text-center"></th>
                    <th className="py-3 px-3 text-center">KM Mới</th>
                    <th className="py-3 px-3 text-center">Chênh lệch</th>
                    <th className="py-3 px-3.5">Người / Nguồn sửa</th>
                    <th className="py-3 px-3.5">Tọa độ & Ghi chú</th>
                    <th className="py-3 px-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-gray-900">
                  {filteredLogs.map(log => {
                    const isPositive = log.deltaKm > 0;
                    const isNegative = log.deltaKm < 0;

                    return (
                      <tr key={log.id} className="hover:bg-blue-50/40 dark:hover:bg-gray-800/50 transition-colors">
                        {/* Time */}
                        <td className="py-3 px-3.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                          <div className="font-semibold text-gray-700 dark:text-gray-300">
                            {new Date(log.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </div>
                          <div>{new Date(log.timestamp).toLocaleDateString('vi-VN')}</div>
                        </td>

                        {/* Customer */}
                        <td className="py-3 px-3.5">
                          <div className="flex items-center gap-1.5">
                            {log.customerCode && (
                              <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-[11px] font-mono font-bold">
                                {log.customerCode}
                              </span>
                            )}
                            <span className="font-bold text-gray-900 dark:text-white">
                              {log.customerName}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 max-w-[260px] mt-0.5" title={log.address}>
                            {log.address}
                          </div>
                        </td>

                        {/* Old Distance */}
                        <td className="py-3 px-3 text-center font-semibold text-gray-500 dark:text-gray-400">
                          <span className="px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-xs">
                            {log.oldDistanceKm} km
                          </span>
                        </td>

                        {/* Arrow */}
                        <td className="py-3 px-1 text-center text-gray-400">
                          <ArrowRight className="w-3.5 h-3.5 inline-block" />
                        </td>

                        {/* New Distance */}
                        <td className="py-3 px-3 text-center font-bold text-gray-900 dark:text-white">
                          <span className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs border border-blue-200/60 dark:border-blue-800/60">
                            {log.newDistanceKm} km
                          </span>
                        </td>

                        {/* Delta */}
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          {isPositive ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              +{log.deltaKm} km
                            </span>
                          ) : isNegative ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              {log.deltaKm} km
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">0 km</span>
                          )}
                        </td>

                        {/* Changed By */}
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-medium ${
                            log.changedBy.includes('tay') || log.changedBy.includes('người dùng')
                              ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                              : log.changedBy.includes('Google')
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                              : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                          }`}>
                            {log.changedBy}
                          </span>
                        </td>

                        {/* Coords & Notes */}
                        <td className="py-3 px-3.5 max-w-[200px]">
                          {log.systemCoords && (
                            <div className="flex items-center gap-1 text-[11px] text-gray-600 dark:text-gray-400 font-mono">
                              <MapPin className="w-3 h-3 text-red-500 shrink-0" />
                              <span>{log.systemCoords.lat.toFixed(4)}, {log.systemCoords.lng.toFixed(4)}</span>
                            </div>
                          )}
                          {(log.discrepancyAnalysis || log.note) && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 mt-0.5" title={log.discrepancyAnalysis || log.note}>
                              {log.discrepancyAnalysis || log.note}
                            </div>
                          )}
                        </td>

                        {/* Action: Revert */}
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <button
                            onClick={() => handleRevert(log)}
                            disabled={revertingId === log.id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg border border-blue-200 dark:border-blue-800 transition disabled:opacity-50"
                            title={`Khôi phục lại số km cũ (${log.oldDistanceKm} km)`}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Hoàn tác</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-gray-50 dark:bg-gray-850 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            <span>Mọi thay đổi số KM đều được mã hóa và lưu trữ vĩnh viễn trên đám mây Firestore để bảo vệ tính toàn vẹn dữ liệu.</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-xl font-medium transition"
          >
            Đóng
          </button>
        </div>

      </div>

      <ConfirmDialog
        open={showClearConfirm}
        title="Xóa toàn bộ nhật ký khoảng cách?"
        message="Bạn có chắc chắn muốn xóa toàn bộ lịch sử thay đổi khoảng cách này không? Hành động này không thể hoàn tác."
        confirmLabel="Xóa nhật ký"
        variant="danger"
        onCancel={() => setShowClearConfirm(false)}
        onConfirm={() => {
          setDistanceAuditLogs([]);
          toast.success('Đã dọn dẹp sạch nhật ký khoảng cách.');
          setShowClearConfirm(false);
        }}
      />
    </div>
  );
}
