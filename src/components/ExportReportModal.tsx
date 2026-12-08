import React, { useState, useMemo, useEffect } from 'react';
import { Trip, Customer, Helper, Vehicle, MaintenanceRecord, Driver } from '../types';
import { 
  X, FileSpreadsheet, Printer, Users, Truck, Wrench, 
  Calendar, CheckCircle2, Filter, Layers, Download, Clock,
  ArrowRight, Sparkles, ShieldCheck, DollarSign
} from 'lucide-react';
import toast from 'react-hot-toast';
import { 
  filterTripsForReport, 
  filterMaintenanceForReport,
  exportDriversReportToExcel, 
  exportTripsReportToExcel, 
  exportFleetMaintenanceReportToExcel, 
  printReportToPdfA4 
} from '../utils/exportReportUtils';
import { getTripKg } from '../utils/calculations';
import { calculateDriverKms } from '../utils/distance';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'drivers' | 'trips' | 'maintenance';
  drivers: Driver[];
  trips: Trip[];
  customers: Customer[];
  vehicles: Vehicle[];
  maintenanceRecords: MaintenanceRecord[];
  helpers?: Helper[];
}

export default function ExportReportModal({
  isOpen,
  onClose,
  defaultTab = 'trips',
  drivers = [],
  trips = [],
  customers = [],
  vehicles = [],
  maintenanceRecords = [],
  helpers = []
}: Props) {
  const [activeTab, setActiveTab] = useState<'drivers' | 'trips' | 'maintenance'>(defaultTab);

  useEffect(() => {
    if (isOpen && defaultTab) {
      setActiveTab(defaultTab);
    }
  }, [isOpen, defaultTab]);

  // Time filters
  const currentMonthStr = new Date().toISOString().substring(0, 7);
  const [timeMode, setTimeMode] = useState<'all' | 'this_month' | 'month' | 'range'>('this_month');
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);
  const [startDate, setStartDate] = useState(new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  // Secondary filters
  const [selectedDriver, setSelectedDriver] = useState<string>('all');
  const [selectedVehicle, setSelectedVehicle] = useState<string>('all');

  // Filtered trips
  const filteredTrips = useMemo(() => {
    return filterTripsForReport(trips, {
      timeMode,
      selectedMonth,
      startDate,
      endDate,
      driver: selectedDriver,
      vehicle: selectedVehicle
    });
  }, [trips, timeMode, selectedMonth, startDate, endDate, selectedDriver, selectedVehicle]);

  // Filtered maintenance records
  const filteredMaint = useMemo(() => {
    return filterMaintenanceForReport(maintenanceRecords, {
      timeMode,
      selectedMonth,
      startDate,
      endDate,
      vehiclePlate: selectedVehicle
    });
  }, [maintenanceRecords, timeMode, selectedMonth, startDate, endDate, selectedVehicle]);

  // Period label for titles
  const periodLabel = useMemo(() => {
    if (timeMode === 'all') return 'Toàn bộ thời gian';
    if (timeMode === 'this_month') return `Tháng ${currentMonthStr.split('-')[1]}/${currentMonthStr.split('-')[0]}`;
    if (timeMode === 'month') return `Tháng ${selectedMonth.split('-')[1]}/${selectedMonth.split('-')[0]}`;
    if (timeMode === 'range') return `Từ ${startDate.split('-').reverse().join('/')} đến ${endDate.split('-').reverse().join('/')}`;
    return 'Tùy chọn';
  }, [timeMode, currentMonthStr, selectedMonth, startDate, endDate]);

  if (!isOpen) return null;

  // Handle Excel Export
  const handleExportExcel = () => {
    try {
      if (activeTab === 'drivers') {
        exportDriversReportToExcel(drivers, trips, customers);
        toast.success('Đã xuất báo cáo danh sách tài xế ra file Excel (.xlsx)');
      } else if (activeTab === 'trips') {
        exportTripsReportToExcel(filteredTrips, customers, helpers, periodLabel);
        toast.success(`Đã xuất ${filteredTrips.length} chuyến xe ra file Excel (.xlsx)`);
      } else {
        exportFleetMaintenanceReportToExcel(vehicles, trips, customers, maintenanceRecords);
        toast.success('Đã xuất kế hoạch & lịch bảo trì đội xe ra file Excel (.xlsx)');
      }
    } catch (err: any) {
      toast.error('Lỗi khi xuất file Excel: ' + (err?.message || err));
    }
  };

  // Handle PDF Print A4
  const handlePrintPdf = () => {
    try {
      if (activeTab === 'drivers') {
        printReportToPdfA4({
          reportType: 'drivers',
          title: 'BÁO CÁO DANH SÁCH TÀI XẾ & HIỆU SUẤT VẬN HÀNH',
          subtitle: `Tổng cộng ${drivers.length} tài xế trong hệ thống quản lý`,
          periodText: 'Toàn bộ danh mục',
          drivers,
          trips,
          customers
        });
      } else if (activeTab === 'trips') {
        printReportToPdfA4({
          reportType: 'trips',
          title: 'BÁO CÁO LỊCH SỬ CHUYẾN XE VẬN CHUYỂN',
          subtitle: `Chi tiết danh sách chuyến xe giao hàng (${filteredTrips.length} chuyến)`,
          periodText: periodLabel,
          trips: filteredTrips,
          customers
        });
      } else {
        printReportToPdfA4({
          reportType: 'maintenance',
          title: 'BÁO CÁO KẾ HOẠCH BẢO TRÌ & ĐỊNH MỨC ĐỘI XE',
          subtitle: `Dự báo bảo dưỡng theo tiêu chuẩn kỹ thuật hãng Hino, Isuzu, Hyundai, Thaco (${vehicles.length} xe)`,
          periodText: periodLabel,
          vehicles,
          trips,
          customers,
          maintenanceRecords
        });
      }
      toast.success('Đang mở trang xem trước và in PDF chuẩn A4...');
    } catch (err: any) {
      toast.error('Lỗi khi mở bản in PDF: ' + (err?.message || err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div 
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col my-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4.5 bg-gradient-to-r from-slate-900 via-slate-850 to-primary-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary-600/30 text-primary-400 border border-primary-500/30 shadow-2xs">
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                Trung Tâm Xuất Báo Cáo Doanh Nghiệp
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Hỗ trợ trích xuất Excel (.xlsx) chi tiết & Bản in PDF chuẩn khổ A4 văn phòng
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-5 text-xs">
          {/* Report Type Selector Tabs */}
          <div>
            <label className="text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 block mb-2 tracking-wider">
              1. Chọn Loại Báo Cáo Cần Xuất
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('trips')}
                className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                  activeTab === 'trips'
                    ? 'border-primary-500 bg-primary-50/70 dark:bg-primary-950/40 text-primary-900 dark:text-primary-100 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`p-2 rounded-xl ${activeTab === 'trips' ? 'bg-primary-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                    <Truck size={16} />
                  </div>
                  {activeTab === 'trips' && <CheckCircle2 size={16} className="text-primary-600" />}
                </div>
                <div className="mt-2.5">
                  <div className="font-black text-xs">Lịch Sử Chuyến Đi</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{trips.length} chuyến đã lưu</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('drivers')}
                className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                  activeTab === 'drivers'
                    ? 'border-primary-500 bg-primary-50/70 dark:bg-primary-950/40 text-primary-900 dark:text-primary-100 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`p-2 rounded-xl ${activeTab === 'drivers' ? 'bg-primary-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                    <Users size={16} />
                  </div>
                  {activeTab === 'drivers' && <CheckCircle2 size={16} className="text-primary-600" />}
                </div>
                <div className="mt-2.5">
                  <div className="font-black text-xs">Danh Sách Tài Xế</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{drivers.length} tài xế & năng suất</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('maintenance')}
                className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                  activeTab === 'maintenance'
                    ? 'border-primary-500 bg-primary-50/70 dark:bg-primary-950/40 text-primary-900 dark:text-primary-100 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`p-2 rounded-xl ${activeTab === 'maintenance' ? 'bg-primary-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                    <Wrench size={16} />
                  </div>
                  {activeTab === 'maintenance' && <CheckCircle2 size={16} className="text-primary-600" />}
                </div>
                <div className="mt-2.5">
                  <div className="font-black text-xs">Lịch Bảo Trì Đội Xe</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{vehicles.length} xe & mốc định mức</div>
                </div>
              </button>
            </div>
          </div>

          {/* Time & Scope Filters (for trips & maintenance) */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-3.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-black uppercase text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Calendar size={14} className="text-primary-600" />
                2. Phạm Vi Thời Gian & Bộ Lọc
              </label>
              <span className="text-[11px] font-bold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/60 px-2.5 py-0.5 rounded-full border border-primary-200 dark:border-primary-800">
                {periodLabel}
              </span>
            </div>

            {/* Time mode selector */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTimeMode('this_month')}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  timeMode === 'this_month'
                    ? 'bg-primary-600 text-white shadow-2xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                Tháng Hiện Tại
              </button>
              <button
                type="button"
                onClick={() => setTimeMode('month')}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  timeMode === 'month'
                    ? 'bg-primary-600 text-white shadow-2xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                Chọn Tháng Khác
              </button>
              <button
                type="button"
                onClick={() => setTimeMode('range')}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  timeMode === 'range'
                    ? 'bg-primary-600 text-white shadow-2xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                Khoảng Ngày Tùy Chọn
              </button>
              <button
                type="button"
                onClick={() => setTimeMode('all')}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  timeMode === 'all'
                    ? 'bg-primary-600 text-white shadow-2xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                Toàn Bộ Lịch Sử
              </button>
            </div>

            {/* Dynamic Inputs depending on Time Mode */}
            {timeMode === 'month' && (
              <div className="flex items-center gap-2 pt-1">
                <span className="text-slate-500 font-semibold">Chọn tháng cần xuất:</span>
                <input 
                  type="month"
                  value={selectedMonth}
                  onChange={e => setSelectedMonth(e.target.value)}
                  className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-bold"
                />
              </div>
            )}

            {timeMode === 'range' && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Từ ngày:</label>
                  <input 
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Đến ngày:</label>
                  <input 
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-mono font-bold"
                  />
                </div>
              </div>
            )}

            {/* Secondary filters for Trips: Driver & Vehicle */}
            {activeTab === 'trips' && (
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-700/60">
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Lọc theo tài xế:</label>
                  <select
                    value={selectedDriver}
                    onChange={e => setSelectedDriver(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-bold"
                  >
                    <option value="all">Tất cả tài xế ({drivers.length})</option>
                    {drivers.map(d => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Lọc theo biển số xe:</label>
                  <select
                    value={selectedVehicle}
                    onChange={e => setSelectedVehicle(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-bold"
                  >
                    <option value="all">Tất cả xe ({vehicles.length})</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.plate}>{v.plate} ({v.tonnageTon}T)</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Quick Summary Pill before Export */}
          <div className="p-3 bg-slate-100/80 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Layers size={15} className="text-primary-600" />
              <span>Dữ liệu sẵn sàng xuất:</span>
            </div>
            <div className="font-black text-slate-900 dark:text-slate-100">
              {activeTab === 'trips' && `${filteredTrips.length} chuyến xe`}
              {activeTab === 'drivers' && `${drivers.length} tài xế trong hệ thống`}
              {activeTab === 'maintenance' && `${vehicles.length} xe & ${maintenanceRecords.length} nhật ký`}
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-850 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            Đóng
          </button>

          <div className="flex items-center gap-2.5">
            {/* Export Excel Button */}
            <button
              type="button"
              onClick={handleExportExcel}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-all shadow-xs cursor-pointer"
            >
              <FileSpreadsheet size={16} />
              <span>Xuất File Excel (.xlsx)</span>
            </button>

            {/* Print / Export A4 PDF Button */}
            <button
              type="button"
              onClick={handlePrintPdf}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black transition-all shadow-xs cursor-pointer"
            >
              <Printer size={16} />
              <span>In / Xuất Bản PDF A4</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
