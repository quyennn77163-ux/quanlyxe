import React, { useState } from 'react';
import { Trip, Customer, Helper } from '../types';
import { Search, Calendar, User, History as HistoryIcon, Download, FileSpreadsheet, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import { formatDateVN, getLocalDateString, parseLocalDate } from '../utils/date';

interface Props {
  trips: Trip[];
  customers: Customer[];
  helpers: Helper[];
}

export default function History({ trips, customers, helpers }: Props) {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const filteredTrips = trips.filter(t => {
    const q = searchTerm.toLowerCase();
    const customer = customers.find(c => c.id === t.customerId);
    const customerName = (customer?.name || t.customerName || '').toLowerCase();
    const matchesSearch = !q || t.driver.toLowerCase().includes(q) || customerName.includes(q);
    const matchesDate = dateFilter ? t.date === dateFilter : true;
    return matchesSearch && matchesDate;
  }).sort((a, b) => parseLocalDate(b.date).getTime() - parseLocalDate(a.date).getTime());

  const exportCSV = () => {
    if (filteredTrips.length === 0) {
      toast.error('Không có dữ liệu phù hợp để xuất CSV.');
      return;
    }
    const headers = ['ID', 'Ngày', 'Tài xế', 'Chuyến', 'Tên khách hàng', 'ID Khách hàng', 'Số bao', 'Lơ xe'];
    const rows = filteredTrips.map(t => {
      const customer = customers.find(c => c.id === t.customerId);
      const helperNames = (t.helperIds || []).map(id => helpers.find(h => h.id === id)?.name).filter(Boolean);
      if (t.helperId) {
        const legacyHelper = helpers.find(h => h.id === t.helperId);
        if (legacyHelper && !helperNames.includes(legacyHelper.name)) helperNames.push(legacyHelper.name);
      }
      return [
        t.id,
        t.date,
        `"${(t.driver || '').replace(/"/g, '""')}"`,
        t.tripNumber,
        `"${(customer?.name || t.customerName || '').replace(/"/g, '""')}"`,
        t.customerId || '',
        t.bags,
        `"${helperNames.join(', ').replace(/"/g, '""')}"`,
      ].join(',');
    });
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `LichSuChuyenXe_${getLocalDateString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Đã xuất ${filteredTrips.length} chuyến ra file CSV.`);
  };

  const exportExcel = () => {
    if (filteredTrips.length === 0) {
      toast.error('Không có dữ liệu phù hợp để xuất Excel.');
      return;
    }
    const worksheetData = filteredTrips.map(t => {
      const customer = customers.find(c => c.id === t.customerId);
      const helperNames = (t.helperIds || []).map(id => helpers.find(h => h.id === id)?.name).filter(Boolean);
      if (t.helperId) {
        const legacyHelper = helpers.find(h => h.id === t.helperId);
        if (legacyHelper && !helperNames.includes(legacyHelper.name)) helperNames.push(legacyHelper.name);
      }
      return {
        'ID': t.id,
        'Ngày': t.date,
        'Tài xế': t.driver,
        'Chuyến': t.tripNumber,
        'Tên khách hàng': customer?.name || t.customerName || '',
        'ID Khách hàng': t.customerId || '',
        'Số bao': t.bags,
        'Lơ xe': helperNames.join(', '),
      };
    });
    const ws = XLSX.utils.json_to_sheet(worksheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'LichSu');
    XLSX.writeFile(wb, `LichSuChuyenXe_${getLocalDateString()}.xlsx`);
    toast.success(`Đã xuất ${filteredTrips.length} chuyến ra file Excel.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h2 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
          <HistoryIcon size={18} className="text-primary-600 dark:text-primary-400" />
          LỊCH SỬ CHUYẾN ĐI
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
            {filteredTrips.length}
          </span>
        </h2>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={exportCSV}
            className="flex-1 sm:flex-initial min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-xs"
          >
            <Download size={14} />
            <span>Xuất CSV</span>
          </button>
          <button
            type="button"
            onClick={exportExcel}
            className="flex-1 sm:flex-initial min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors shadow-xs"
          >
            <FileSpreadsheet size={14} />
            <span>Xuất Excel</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row gap-4 items-end">
        <div className="w-full md:w-1/3">
          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Tìm kiếm Tài xế / Khách hàng</label>
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Nhập tên tài xế hoặc khách hàng..."
              className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg py-2 pl-8 pr-8 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="w-full md:w-1/4">
          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Lọc theo ngày</label>
          <div className="relative">
            <Calendar size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg py-2 pl-8 pr-2 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
            />
          </div>
        </div>

        {(searchTerm || dateFilter) && (
          <button
            type="button"
            onClick={() => { setSearchTerm(''); setDateFilter(''); }}
            className="min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
          >
            Đặt lại bộ lọc
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse whitespace-nowrap">
            <thead className="bg-slate-100/80 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400">Ngày</th>
                <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400">Tài xế</th>
                <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 text-center w-16">Chuyến</th>
                <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400">Khách hàng</th>
                <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 text-right w-20">Số bao</th>
                <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 text-center w-32">Lơ xe</th>
                <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
              {filteredTrips.map(t => {
                const customer = customers.find(c => c.id === t.customerId);
                let helperNames = (t.helperIds || [])
                  .map(id => helpers.find(h => h.id === id)?.name)
                  .filter(Boolean)
                  .join(', ');

                if (!helperNames && t.helperId) {
                  const legacyHelper = helpers.find(h => h.id === t.helperId);
                  if (legacyHelper) helperNames = legacyHelper.name;
                }

                return (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                    <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400 tabular-nums">{formatDateVN(t.date)}</td>
                    <td className="px-3 py-2.5 font-bold text-slate-800 dark:text-slate-100">
                      <div className="flex items-center gap-1.5">
                        <User size={12} className="text-slate-400" />
                        {t.driver}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 tabular-nums">
                        Lần {t.tripNumber}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-800 dark:text-slate-100">{customer?.name || t.customerName || '-'}</div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-800 dark:text-slate-100 tabular-nums">{t.bags}</td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 text-center">{helperNames || '-'}</td>
                    <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400 italic max-w-[200px] truncate" title={t.note}>
                      {t.note || '-'}
                    </td>
                  </tr>
                );
              })}
              {filteredTrips.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-10 text-center text-slate-400 dark:text-slate-500 italic">
                    Không tìm thấy dữ liệu chuyến đi phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
