import React, { useState } from 'react';
import { AuditLog } from '../types';
import { Clock, Search, X } from 'lucide-react';

interface Props {
  auditLogs: AuditLog[];
}

export default function AuditLogs({ auditLogs }: Props) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = auditLogs
    .filter(log =>
      log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(log.action || '').toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const getActionBadge = (rawAction: string) => {
    const action = (rawAction || '').toUpperCase();
    if (action === 'CREATE') {
      return {
        label: 'TẠO MỚI',
        classes: 'bg-primary-50 text-primary-700 border-primary-200 dark:bg-primary-900/40 dark:text-primary-300 dark:border-primary-800',
      };
    }
    if (action === 'UPDATE') {
      return {
        label: 'CẬP NHẬT',
        classes: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
      };
    }
    if (action === 'RESTORE') {
      return {
        label: 'KHÔI PHỤC',
        classes: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
      };
    }
    return {
      label: 'XÓA',
      classes: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/40 dark:text-red-300 dark:border-red-800',
    };
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
          <Clock size={18} className="text-primary-600 dark:text-primary-400" />
          NHẬT KÝ HOẠT ĐỘNG
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
            {filteredLogs.length}
          </span>
        </h2>
      </div>

      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="w-full md:w-1/3 mb-4">
          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Tìm kiếm</label>
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo nội dung, người thực hiện..."
              className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg py-2 pl-8 pr-8 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                title="Xóa tìm kiếm"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-100/80 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 w-36">Thời gian</th>
                <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 w-28">Hành động</th>
                <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 w-36">Người thực hiện</th>
                <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
              {filteredLogs.map(log => {
                const badge = getActionBadge(log.action);
                return (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                    <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {new Date(log.timestamp).toLocaleString('vi-VN')}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${badge.classes}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-700 dark:text-slate-200">{log.user}</td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{log.details}</td>
                  </tr>
                );
              })}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-10 text-center text-slate-400 dark:text-slate-500 italic">
                    Không có nhật ký nào.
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
