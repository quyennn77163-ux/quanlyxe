import React, { useState, useEffect } from 'react';
import { Helper, Trip } from '../types';
import { Calendar, Users, Plus, Trash2, Edit2, Check, X, Bell, BellOff, Search, ArrowUpDown, Filter, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import { getLocalDateString } from '../utils/date';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface Props {
  helpers: Helper[];
  setHelpers: React.Dispatch<React.SetStateAction<Helper[]>>;
  trips: Trip[];
}

export default function HelpersSchedule({ helpers, setHelpers, trips }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  const [activeTab, setActiveTab] = useState<'table' | 'schedule'>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'regular' | 'backup'>('all');
  const [sortField, setSortField] = useState<'name' | 'monthTrips' | 'weekTrips'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const [isAdding, setIsAdding] = useState(false);
  const [newHelperName, setNewHelperName] = useState('');
  const [newHelperIsBackup, setNewHelperIsBackup] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if ('Notification' in window) {
      setNotificationEnabled(Notification.permission === 'granted');
    }
  }, []);

  const requestNotificationPermission = () => {
    if (!('Notification' in window)) {
      toast.error('Trình duyệt của bạn không hỗ trợ thông báo.');
      return;
    }

    Notification.requestPermission().then((permission) => {
      if (permission === 'granted') {
        setNotificationEnabled(true);
        toast.success('Đã bật thông báo nhắc nhở lịch lơ xe.');
        try {
          new Notification('Đã bật thông báo nhắc nhở', {
            body: 'Hệ thống sẽ nhắc nhở khi đến lịch phân bổ lơ xe định kỳ (Thứ 4 hàng tuần).',
            icon: '/pwa-192x192.png'
          });
        } catch {
          // Ignore Notification constructor errors in restricted frames
        }
      } else {
        toast.error('Vui lòng cấp quyền thông báo trong cài đặt trình duyệt.');
      }
    });
  };

  const weekDays = [
    { label: 'Thứ 5', index: 4 },
    { label: 'Thứ 6', index: 5 },
    { label: 'Thứ 7', index: 6 },
    { label: 'Thứ 2', index: 1 },
    { label: 'Thứ 3', index: 2 },
    { label: 'Thứ 4', index: 3 }
  ];

  const getHelperStats = (helperId: string) => {
    const now = new Date();
    const todayStr = getLocalDateString(now);

    const day = now.getDay();
    const diffToThursday = day >= 4 ? day - 4 : day + 3;
    const lastThursday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToThursday);
    const startOfWeek = getLocalDateString(lastThursday);
    const startOfMonth = getLocalDateString(new Date(now.getFullYear(), now.getMonth(), 1));

    let dayCount = 0;
    let weekCount = 0;
    let monthCount = 0;
    let totalBags = 0;

    trips.forEach(t => {
      const involvesHelper = t.helperIds?.includes(helperId) || t.helperId === helperId;
      if (involvesHelper) {
        if (t.date === todayStr) dayCount++;
        if (t.date >= startOfWeek) weekCount++;
        if (t.date >= startOfMonth) {
          monthCount++;
          totalBags += Number(t.bags) || 0;
        }
      }
    });

    return { dayCount, weekCount, monthCount, totalBags };
  };

  const helpersWithStats = helpers.map(h => ({
    ...h,
    stats: getHelperStats(h.id)
  }));

  const regularHelpers = helpers.filter(h => !h.isBackup);

  const scheduledHelperIds = new Set<string>();
  const numRegular = regularHelpers.length || 10;
  for (let idx = 0; idx < 6; idx++) {
    const h1 = regularHelpers[(idx * 4) % numRegular];
    const h2 = regularHelpers[(idx * 4 + 1) % numRegular];
    const h3 = regularHelpers[(idx * 4 + 2) % numRegular];
    const h4 = regularHelpers[(idx * 4 + 3) % numRegular];
    if (h1) scheduledHelperIds.add(h1.id);
    if (h2) scheduledHelperIds.add(h2.id);
    if (h3) scheduledHelperIds.add(h3.id);
    if (h4) scheduledHelperIds.add(h4.id);
  }

  const missedHelpers = regularHelpers.filter(h => !scheduledHelperIds.has(h.id));

  let warningMessage = '';
  if (regularHelpers.length < 4) {
    warningMessage = 'Cảnh báo rủi ro: Không đủ lơ xe chính để ghép 2 nhóm (cần tối thiểu 4 người/ngày cho 2 xe). Vui lòng bổ sung thêm lơ xe.';
  } else if (missedHelpers.length > 0) {
    warningMessage = `Cảnh báo: Lơ xe ${missedHelpers.map(h => h.name).join(', ')} bị bỏ sót và không được phân bổ ca nào trong lịch trình tuần này.`;
  } else if (regularHelpers.length % 2 !== 0) {
    warningMessage = 'Cảnh báo: Tổng số lơ xe chính đang là số lẻ, dẫn đến việc ghép nhóm 2 người/xe sẽ bị xáo trộn qua các ngày.';
  }

  const handleEdit = (helper: Helper) => {
    setEditingId(helper.id);
    setEditName(helper.name);
  };

  const handleSave = (id: string) => {
    if (!editName.trim()) return;
    setHelpers(helpers.map(h => h.id === id ? { ...h, name: editName.trim() } : h));
    setEditingId(null);
    toast.success('Đã cập nhật tên lơ xe');
  };

  const handleToggleBackup = (id: string) => {
    setHelpers(helpers.map(h => h.id === id ? { ...h, isBackup: !h.isBackup } : h));
  };

  const handleDelete = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const handleAddHelper = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHelperName.trim()) return;
    const newH: Helper = {
      id: `h_${Date.now()}`,
      name: newHelperName.trim(),
      isBackup: newHelperIsBackup
    };
    setHelpers([...helpers, newH]);
    setNewHelperName('');
    setNewHelperIsBackup(false);
    setIsAdding(false);
    toast.success(`Đã thêm lơ xe "${newH.name}"`);
  };

  const handleExportExcel = () => {
    const data = helpersWithStats.map((h, i) => ({
      'STT': i + 1,
      'Tên Lơ Xe': h.name,
      'Loại': h.isBackup ? 'Dự bị' : 'Chính thức',
      'Hôm nay (chuyến)': h.stats.dayCount,
      'Tuần này (chuyến)': h.stats.weekCount,
      'Tháng này (chuyến)': h.stats.monthCount,
      'Tổng bao tháng này': h.stats.totalBags
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Danh_Sach_Lo_Xe');
    XLSX.writeFile(wb, `Danh_Sach_Lo_Xe_${getLocalDateString()}.xlsx`);
    toast.success('Đã xuất danh sách lơ xe ra Excel');
  };

  const displayedHelpers = helpersWithStats
    .filter(h => {
      const matchSearch = h.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchType = filterType === 'all'
        ? true
        : filterType === 'regular' ? !h.isBackup : !!h.isBackup;
      return matchSearch && matchType;
    })
    .sort((a, b) => {
      let result = 0;
      if (sortField === 'name') {
        result = a.name.localeCompare(b.name, 'vi');
      } else if (sortField === 'monthTrips') {
        result = b.stats.monthCount - a.stats.monthCount;
      } else if (sortField === 'weekTrips') {
        result = b.stats.weekCount - a.stats.weekCount;
      }
      return sortOrder === 'desc' ? -result : result;
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-800 dark:text-white uppercase flex items-center gap-2">
            <Users size={16} className="text-primary-600 dark:text-primary-400" />
            Danh Sách Lơ Xe & Lịch Luân Phiên
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 italic mt-0.5">
            Quản lý danh sách đội ngũ bốc xếp và điều phối lịch 6 ngày (Thứ 5 → Thứ 4, nghỉ CN).
          </p>
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          <button
            type="button"
            onClick={requestNotificationPermission}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all duration-200 border ${
              notificationEnabled
                ? 'bg-primary-50 border-primary-200 text-primary-700 dark:bg-primary-900/40 dark:border-primary-800 dark:text-primary-300'
                : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {notificationEnabled ? <Bell size={14} className="text-primary-600 dark:text-primary-400" /> : <BellOff size={14} />}
            <span className="hidden sm:inline">
              {notificationEnabled ? 'ĐÃ BẬT NHẮC NHỞ' : 'BẬT NHẮC NHỞ'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="min-h-[36px] px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 flex items-center gap-1.5 shadow-sm transition-all duration-200"
          >
            <FileSpreadsheet size={14} />
            <span>XUẤT EXCEL</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAdding(!isAdding)}
            className="min-h-[36px] px-3 py-1.5 bg-primary-600 text-white text-xs font-bold rounded-lg hover:bg-primary-700 flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Plus size={14} />
            <span>THÊM LƠ XE</span>
          </button>
        </div>
      </div>

      {warningMessage && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 p-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm">
          <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400 flex-shrink-0" />
          <span>{warningMessage}</span>
        </div>
      )}

      {isAdding && (
        <form onSubmit={handleAddHelper} className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-3 uppercase">Thêm Lơ Xe Mới Vào Đội Ngũ</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Họ & Tên Lơ Xe</label>
              <input
                type="text"
                placeholder="VD: Nguyễn Văn A..."
                className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-xs focus:border-primary-500 outline-none"
                value={newHelperName}
                onChange={e => setNewHelperName(e.target.value)}
                autoFocus
                required
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Loại Phân Bổ</label>
              <select
                value={newHelperIsBackup ? 'backup' : 'regular'}
                onChange={e => setNewHelperIsBackup(e.target.value === 'backup')}
                className="w-full border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-xs focus:border-primary-500 outline-none bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-bold"
              >
                <option value="regular">Lơ xe chính thức (Luân phiên)</option>
                <option value="backup">Lơ xe dự bị (Tăng cường khi cần)</option>
              </select>
            </div>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="min-h-[34px] px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-xs font-bold"
            >
              HỦY
            </button>
            <button
              type="submit"
              className="min-h-[34px] px-4 py-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-xs font-bold"
            >
              LƯU LƠ XE
            </button>
          </div>
        </form>
      )}

      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('table')}
          className={`min-h-[38px] px-4 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 ${
            activeTab === 'table'
              ? 'bg-primary-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          <Users size={14} />
          <span>BẢNG DỮ LIỆU LƠ XE ({helpers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('schedule')}
          className={`min-h-[38px] px-4 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 ${
            activeTab === 'schedule'
              ? 'bg-primary-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          <Calendar size={14} />
          <span>LỊCH TRÌNH LUÂN PHIÊN (6 NGÀY)</span>
        </button>
      </div>

      {activeTab === 'table' && (
        <>
          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Tìm kiếm lơ xe</label>
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Nhập tên lơ xe..."
                  className="w-full pl-8 pr-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg text-xs focus:border-primary-500 outline-none"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Trạng thái</label>
              <div className="relative">
                <Filter size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={filterType}
                  onChange={e => setFilterType(e.target.value as any)}
                  className="w-44 pl-8 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-xs focus:border-primary-500 outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-bold"
                >
                  <option value="all">Tất cả ({helpers.length})</option>
                  <option value="regular">Chính thức ({regularHelpers.length})</option>
                  <option value="backup">Dự bị ({helpers.length - regularHelpers.length})</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Sắp xếp theo</label>
              <button
                type="button"
                onClick={() => {
                  if (sortField === 'name') setSortField('monthTrips');
                  else if (sortField === 'monthTrips') setSortField('weekTrips');
                  else setSortField('name');
                }}
                className="min-h-[34px] px-3 py-1.5 border border-slate-300 dark:border-slate-600 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              >
                <ArrowUpDown size={14} />
                {sortField === 'name' ? 'Theo tên' : sortField === 'monthTrips' ? 'Chuyến tháng' : 'Chuyến tuần'}
              </button>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Thứ tự</label>
              <button
                type="button"
                onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                className="min-h-[34px] px-3 py-1.5 border border-slate-300 dark:border-slate-600 rounded-lg text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              >
                <span>{sortOrder === 'asc' ? 'Tăng dần ↑' : 'Giảm dần ↓'}</span>
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-x-auto">
            <table className="w-full min-w-[700px] text-xs text-left border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase w-12 text-center">STT</th>
                  <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase">Tên Lơ Xe</th>
                  <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase w-28 text-center">Trạng Thái</th>
                  <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase w-24 text-right">Hôm Nay</th>
                  <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase w-28 text-right">Tuần Này</th>
                  <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase w-28 text-right">Tháng Này</th>
                  <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase w-32 text-right">Tổng Sản Lượng</th>
                  <th className="px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase text-right w-24">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                {displayedHelpers.length > 0 ? (
                  displayedHelpers.map((h, idx) => (
                    <tr key={h.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                      <td className="px-3 py-2.5 font-mono font-bold text-slate-400 dark:text-slate-500 text-center tabular-nums">{idx + 1}</td>
                      <td className="px-3 py-2.5">
                        {editingId === h.id ? (
                          <div className="flex items-center gap-1.5 max-w-xs">
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded px-2 py-1 text-xs focus:border-primary-500 outline-none w-full"
                              autoFocus
                              onKeyDown={(e) => e.key === 'Enter' && handleSave(h.id)}
                            />
                            <button type="button" onClick={() => handleSave(h.id)} className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 p-1.5">
                              <Check size={14} />
                            </button>
                            <button type="button" onClick={() => setEditingId(null)} className="text-red-500 dark:text-red-400 hover:text-red-600 p-1.5">
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800 dark:text-slate-100 text-xs">{h.name}</span>
                            <button
                              type="button"
                              onClick={() => handleEdit(h)}
                              className="text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors p-1"
                              title="Chỉnh sửa tên"
                            >
                              <Edit2 size={12} />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleBackup(h.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                            h.isBackup
                              ? 'bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100 dark:bg-orange-950/50 dark:border-orange-800 dark:text-orange-300'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                          }`}
                          title="Bấm để chuyển đổi giữa Chính thức và Dự bị"
                        >
                          {h.isBackup ? 'Dự bị' : 'Chính thức'}
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                        {h.stats.dayCount > 0 ? (
                          <span className="text-primary-600 dark:text-primary-300 bg-primary-50 dark:bg-primary-900/40 px-1.5 py-0.5 rounded">{h.stats.dayCount} chuyến</span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                        {h.stats.weekCount} chuyến
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                        {h.stats.monthCount} chuyến
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {h.stats.totalBags.toLocaleString()} bao
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(h.id, h.name)}
                          className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 p-1.5 transition-colors"
                          title="Xóa lơ xe"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-slate-400 dark:text-slate-500 text-xs">
                      Không tìm thấy lơ xe nào khớp với điều kiện tìm kiếm.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'schedule' && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="text-slate-500 dark:text-slate-400" size={16} />
              <h3 className="font-bold text-xs text-slate-700 dark:text-slate-200 uppercase">
                PHÂN BỔ CA TRỰC LUÂN PHIÊN 6 NGÀY (THỨ 5 → THỨ 4, CHỦ NHẬT NGHỈ)
              </h3>
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium italic">
              * Tự động luân phiên 4 người/ngày (2 xe 14 tấn)
            </span>
          </div>

          <div className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {weekDays.map((day, idx) => {
                const n = regularHelpers.length || 10;
                const h1 = regularHelpers[(idx * 4) % n];
                const h2 = regularHelpers[(idx * 4 + 1) % n];
                const h3 = regularHelpers[(idx * 4 + 2) % n];
                const h4 = regularHelpers[(idx * 4 + 3) % n];

                return (
                  <div key={day.label} className="border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50/80 dark:bg-slate-900/50 shadow-xs">
                    <div className="flex justify-between items-center mb-2 pb-1.5 border-b border-slate-200 dark:border-slate-700">
                      <span className="text-xs text-primary-700 dark:text-primary-400 font-bold uppercase">{day.label}</span>
                      <span className="text-[10px] bg-primary-100 dark:bg-primary-900/50 text-primary-800 dark:text-primary-300 font-mono font-bold px-2 py-0.5 rounded">
                        4 lơ xe
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="bg-white dark:bg-slate-800 p-2 rounded-lg border border-slate-200 dark:border-slate-700 shadow-xs">
                        <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase mb-1">Xe 1 (14 Tấn) - Nhóm 1</div>
                        <div className="flex justify-between items-center text-xs font-bold text-slate-800 dark:text-slate-100">
                          <span className="bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded border border-slate-100 dark:border-slate-700 flex-1 text-center truncate mr-1">
                            {h1?.name || '-'}
                          </span>
                          <span className="text-slate-400 text-[10px]">&amp;</span>
                          <span className="bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded border border-slate-100 dark:border-slate-700 flex-1 text-center truncate ml-1">
                            {h2?.name || '-'}
                          </span>
                        </div>
                      </div>

                      <div className="bg-white dark:bg-slate-800 p-2 rounded-lg border border-slate-200 dark:border-slate-700 shadow-xs">
                        <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase mb-1">Xe 2 (14 Tấn) - Nhóm 2</div>
                        <div className="flex justify-between items-center text-xs font-bold text-slate-800 dark:text-slate-100">
                          <span className="bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded border border-slate-100 dark:border-slate-700 flex-1 text-center truncate mr-1">
                            {h3?.name || '-'}
                          </span>
                          <span className="text-slate-400 text-[10px]">&amp;</span>
                          <span className="bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded border border-slate-100 dark:border-slate-700 flex-1 text-center truncate ml-1">
                            {h4?.name || '-'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Xóa lơ xe khỏi danh sách?"
        message={`Bạn có chắc chắn muốn xóa lơ xe "${deleteTarget?.name || ''}" khỏi danh sách? Lịch sử các chuyến đi trước đây vẫn được giữ nguyên.`}
        confirmLabel="Xóa lơ xe"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            setHelpers(helpers.filter(h => h.id !== deleteTarget.id));
            toast.success(`Đã xóa lơ xe "${deleteTarget.name}"`);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
