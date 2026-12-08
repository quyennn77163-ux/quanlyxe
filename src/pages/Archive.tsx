import React, { useState, useMemo } from 'react';
import { Trip, Customer, AuditLog } from '../types';
import { Archive as ArchiveIcon, Search, RotateCcw, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDateVN, parseLocalDate } from '../utils/date';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface Props {
  archivedTrips: Trip[];
  setArchivedTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  trips: Trip[];
  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  customers: Customer[];
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLog[]>>;
}

export default function Archive({ archivedTrips, setArchivedTrips, trips, setTrips, customers, setAuditLogs }: Props) {
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const handleRestore = (id: string) => {
    const tripToRestore = archivedTrips.find(t => t.id === id);
    if (tripToRestore) {
      setTrips(prev => [...prev, tripToRestore]);
      setArchivedTrips(prev => prev.filter(t => t.id !== id));
      setAuditLogs(prev => [{
        id: crypto.randomUUID(),
        action: 'RESTORE' as any,
        details: `Khôi phục chuyến xe C${tripToRestore.tripNumber} của tài xế ${tripToRestore.driver}`,
        timestamp: new Date().toISOString(),
        tripId: tripToRestore.id,
        user: 'Admin',
      }, ...prev]);
      toast.success(`Đã khôi phục chuyến C${tripToRestore.tripNumber} (${tripToRestore.driver})`);
    }
  };

  const handlePermanentDelete = (id: string) => {
    const trip = archivedTrips.find(t => t.id === id);
    if (trip) {
      setArchivedTrips(prev => prev.filter(t => t.id !== id));
      setAuditLogs(prev => [{
        id: crypto.randomUUID(),
        action: 'DELETE',
        details: `Xóa vĩnh viễn chuyến xe C${trip.tripNumber} của tài xế ${trip.driver} từ kho lưu trữ`,
        timestamp: new Date().toISOString(),
        tripId: trip.id,
        user: 'Admin',
      }, ...prev]);
      toast.success('Đã xóa vĩnh viễn chuyến xe khỏi kho lưu trữ');
    }
    setDeleteConfirm(null);
  };

  const filteredTrips = useMemo(() => {
    return archivedTrips.filter(t => {
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      const customerName = t.customerName || customers.find(c => c.id === t.customerId)?.name || '';
      return (
        t.driver.toLowerCase().includes(term) ||
        customerName.toLowerCase().includes(term) ||
        t.date.includes(term)
      );
    }).sort((a, b) => parseLocalDate(b.date).getTime() - parseLocalDate(a.date).getTime());
  }, [archivedTrips, searchTerm, customers]);

  return (
    <div className="p-2 md:p-4 max-w-6xl mx-auto w-full animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-5">
        <div>
          <h2 className="text-xl md:text-2xl font-extrabold text-slate-800 dark:text-white tracking-tight flex items-center gap-2.5">
            <ArchiveIcon className="text-primary-600 dark:text-primary-400" />
            Kho Lưu Trữ
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Các chuyến xe cũ hơn 3 tháng được tự động lưu trữ để bảng điều phối luôn gọn nhẹ
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 mb-5 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Tìm kiếm tài xế, ngày, khách hàng..."
            className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white dark:focus:bg-slate-900 transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X size={15} />
            </button>
          )}
        </div>
        <div className="text-sm text-slate-500 dark:text-slate-400 font-medium tabular-nums">
          Tổng cộng: <span className="font-bold text-slate-800 dark:text-white">{archivedTrips.length}</span> chuyến
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto max-h-[600px]">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-900/70 sticky top-0 border-b border-slate-200 dark:border-slate-700 z-10">
              <tr>
                <th className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">Ngày</th>
                <th className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">Tài xế</th>
                <th className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300 text-center">Chuyến</th>
                <th className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">Khách hàng</th>
                <th className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300 text-right">Số bao</th>
                <th className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
              {filteredTrips.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400 italic">
                    Không có dữ liệu lưu trữ
                  </td>
                </tr>
              ) : (
                filteredTrips.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                      {formatDateVN(t.date)}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                      {t.driver}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 tabular-nums">
                        C{t.tripNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                      {t.customerName || (customers.find(c => c.id === t.customerId)?.name) || 'Không rõ'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                      {t.bags}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => handleRestore(t.id)}
                          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center p-2 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded-lg transition-colors"
                          title="Khôi phục về danh sách chuyến"
                        >
                          <RotateCcw size={16} />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(t.id)}
                          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center p-2 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                          title="Xóa vĩnh viễn"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteConfirm}
        title="Xóa vĩnh viễn chuyến xe?"
        message="Bạn có chắc chắn muốn xóa vĩnh viễn chuyến xe này khỏi kho lưu trữ? Hành động này không thể hoàn tác."
        confirmLabel="Xóa vĩnh viễn"
        variant="danger"
        onCancel={() => setDeleteConfirm(null)}
        onConfirm={() => {
          if (deleteConfirm) handlePermanentDelete(deleteConfirm);
        }}
      />
    </div>
  );
}
