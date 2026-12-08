import React, { useState, useEffect } from 'react';
import { Trip, Customer, Helper } from '../types';
import { Clock, Calendar, Truck, MapPin, Users, Package, Maximize, Minimize, Table, LayoutGrid } from 'lucide-react';
import { getWarehouseDisplayLabel } from '../utils/warehouse';

interface Props {
  trips: Trip[];
  customers: Customer[];
  helpers: Helper[];
  onBack?: () => void;
}


const getLocalDateString = (d: Date) => {
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().split('T')[0];
};

export default function TVTracking({ trips, customers, helpers, onBack }: Props) {
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString(new Date()));

  const [currentTime, setCurrentTime] = useState(new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showOnlyTransfer, setShowOnlyTransfer] = useState(false);
  const [displayMode, setDisplayMode] = useState<'matrix' | 'cards'>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return 'matrix';
    return 'matrix'; // Mặc định 1 khung hình cho cả mobile & tablet
  });

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => console.log(err));
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  let todayTrips = trips.filter(t => t.date === selectedDate);
  if (showOnlyTransfer) { todayTrips = todayTrips.filter(t => t.isTransfer); }
  
  // Group by driver
  const tripsByDriver = todayTrips.reduce((acc, trip) => {
    const driver = trip.driver || 'Chưa xếp xe';
    if (!acc[driver]) {
      acc[driver] = [];
    }
    acc[driver].push(trip);
    return acc;
  }, {} as Record<string, Trip[]>);

  // Filter out "Khách" and "Chưa xếp xe", sort alphabetically
  const sortedDrivers = Object.keys(tripsByDriver)
    .filter(d => d !== 'Chưa xếp xe' && d !== 'Khách' && d.trim() !== '')
    .sort((a, b) => a.localeCompare(b));

  const timeString = currentTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateString = currentTime.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });

  return (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100 overflow-hidden absolute inset-0 z-50">
      {/* Responsive Header */}
      <div className="bg-slate-800 p-2.5 sm:p-4 border-b border-slate-700 flex flex-wrap justify-between items-center gap-2 shadow-lg shrink-0">
        <div className="flex items-center gap-2 sm:gap-4">
          <button 
            onClick={onBack}
            className="bg-primary-600 p-2 sm:p-3 rounded-xl shadow-lg shadow-primary-900/50 hover:bg-primary-500 transition-colors cursor-pointer active:scale-95"
            title="Quay lại bảng điều khiển"
          >
            <Truck size={22} className="text-white" />
          </button>
          <button 
            onClick={toggleFullScreen}
            className="bg-slate-700 p-2 sm:p-3 rounded-xl shadow-lg hover:bg-slate-600 transition-colors cursor-pointer active:scale-95"
            title="Toàn màn hình"
          >
            {isFullscreen ? <Minimize size={22} className="text-white" /> : <Maximize size={22} className="text-white" />}
          </button>

          {/* Mode Switcher */}
          <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-700 text-xs font-bold">
            <button
              onClick={() => setDisplayMode('matrix')}
              className={`px-2 py-1 rounded-md flex items-center gap-1 transition-colors ${
                displayMode === 'matrix' ? 'bg-primary-600 text-white font-black' : 'text-slate-400 hover:text-white'
              }`}
              title="Ma trận 1 khung hình: Thấy toàn bộ xe và chuyến xe trong 1 màn hình"
            >
              <Table size={13} />
              <span className="hidden sm:inline">1 Khung Hình</span>
            </button>
            <button
              onClick={() => setDisplayMode('cards')}
              className={`px-2 py-1 rounded-md flex items-center gap-1 transition-colors ${
                displayMode === 'cards' ? 'bg-primary-600 text-white font-black' : 'text-slate-400 hover:text-white'
              }`}
              title="Lưới thẻ TV cỡ lớn"
            >
              <LayoutGrid size={13} />
              <span className="hidden sm:inline">Lưới TV Lớn</span>
            </button>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="bg-gradient-to-r from-primary-400 to-emerald-400 bg-clip-text text-transparent font-black text-base sm:text-2xl uppercase tracking-wider">
                LỊCH TRÌNH
              </span>
              <input 
                type="date" 
                value={selectedDate} 
                onChange={e => setSelectedDate(e.target.value)}
                className="bg-slate-900 text-white text-xs sm:text-base p-1 sm:p-1.5 rounded-lg border border-slate-700 focus:border-primary-500 outline-none cursor-pointer"
              />
            </div>
            <div className="flex items-center gap-1 mt-1">
              <button 
                onClick={() => {
                  const d = new Date(); d.setDate(d.getDate() - 1);
                  setSelectedDate(getLocalDateString(d));
                }} 
                className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-700 text-slate-300 hover:text-white transition-colors"
              >
                Hôm qua
              </button>
              <button 
                onClick={() => setSelectedDate(getLocalDateString(new Date()))} 
                className="text-[10px] font-bold px-2 py-0.5 rounded bg-primary-900 text-primary-300 hover:bg-primary-800 transition-colors"
              >
                Hôm nay
              </button>
              <button 
                onClick={() => {
                  const d = new Date(); d.setDate(d.getDate() + 1);
                  setSelectedDate(getLocalDateString(d));
                }} 
                className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-700 text-slate-300 hover:text-white transition-colors"
              >
                Ngày mai
              </button>
            </div>
          </div>
        </div>
        
        <div className="flex items-center sm:items-end flex-col gap-1">
          <div className="flex items-center gap-2 text-2xl sm:text-4xl font-mono font-bold text-white tracking-widest drop-shadow-md">
            <Clock size={24} className="text-primary-400 animate-pulse" />
            {timeString}
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 bg-slate-900 border border-slate-700 px-2 py-1 rounded-lg cursor-pointer hover:bg-slate-700 transition-colors">
              <input 
                type="checkbox" 
                checked={showOnlyTransfer} 
                onChange={e => setShowOnlyTransfer(e.target.checked)} 
                className="w-3.5 h-3.5 rounded border-slate-600 text-orange-500 focus:ring-orange-500 bg-slate-800" 
              />
              <span>Chỉ Tăng bo</span>
            </label>
            <div className="text-emerald-400 font-bold tracking-wide text-xs flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span> REALTIME
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto p-2 sm:p-4 bg-slate-900">
        {showOnlyTransfer ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 h-full auto-rows-max">
            {todayTrips.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center p-16 text-yellow-500/50">
                 <Truck size={64} className="mb-4 opacity-50" />
                 <p className="text-2xl font-bold">Không có chuyến Tăng bo nào trong ngày này</p>
              </div>
            )}
            {todayTrips.map(trip => {
              let customerName = trip.customerName || 'Chưa chọn KH';
              if (trip.customerId) {
                const found = customers.find(c => c.id === trip.customerId);
                if (found) customerName = found.name;
              }
              const isTransferNeeded = !trip.transferDriver;
              
              return (
                <div key={trip.id} className={`rounded-xl border-2 p-4 flex flex-col justify-between transition-all ${
                  isTransferNeeded
                    ? 'bg-yellow-950/40 border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.5)] animate-pulse'
                    : 'bg-slate-800 border-yellow-500 shadow-md'
                }`}>
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <div className="text-yellow-400 font-bold text-base flex items-center gap-1.5">
                        <Package size={18} /> {trip.bags} bao
                      </div>
                      <div className="text-slate-400 font-bold text-xs flex items-center gap-1 bg-slate-900/50 px-2 py-0.5 rounded border border-slate-700/50">
                        Chính: <span className="text-white">{trip.driver}</span>
                      </div>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-white leading-tight mb-3 line-clamp-2 uppercase">
                      {customerName}
                    </h2>
                  </div>
                  
                  <div className={`mt-auto rounded-lg p-2.5 flex items-center justify-center gap-2 ${
                    isTransferNeeded 
                      ? 'bg-red-500/20 text-red-400 border border-red-500/50' 
                      : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/50'
                  }`}>
                    <Truck size={24} className={isTransferNeeded ? 'animate-bounce' : ''} />
                    <span className="text-lg sm:text-xl font-black uppercase tracking-wider truncate">
                      {isTransferNeeded ? 'CẦN TÀI XẾ' : trip.transferDriver}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : displayMode === 'matrix' ? (
          /* SINGLE FRAME MATRIX FOR TV & MOBILE & TABLET */
          <div className="h-full flex flex-col space-y-2">
            {/* Mobile View: High Density Strips */}
            <div className="block sm:hidden flex-1 overflow-y-auto space-y-1.5">
              {sortedDrivers.map(driver => {
                const driverTrips = tripsByDriver[driver] || [];
                const driverTotalBags = driverTrips.reduce((s, t) => s + (Number(t.bags) || 0), 0);
                return (
                  <div key={driver} className="bg-slate-800/80 border border-slate-700 rounded-lg p-1.5 flex items-center justify-between gap-1.5 shadow-xs">
                    <div className="flex items-center gap-1 shrink-0">
                      <Truck size={13} className="text-sky-400" />
                      <span className="text-[11px] font-bold text-white truncate max-w-[65px]">{driver}</span>
                      <span className="text-[9px] font-mono font-bold bg-slate-700 text-emerald-400 px-1 py-0.2 rounded">
                        {driverTotalBags}b
                      </span>
                    </div>
                    <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar justify-end">
                      {driverTrips.map(trip => (
                        <div
                          key={trip.id}
                          className="shrink-0 px-1.5 py-1 rounded bg-slate-700/80 border border-slate-600 text-[10px] font-bold text-white flex items-center gap-1 shadow-2xs"
                        >
                          <span className="text-sky-400 font-mono">C{trip.tripNumber}</span>
                          <span className="text-emerald-300">{trip.bags}b</span>
                          <span className="max-w-[70px] truncate text-slate-300">{trip.customerName || 'KH'}</span>
                          {trip.isTransfer && <span className="text-yellow-400 font-black">⚡</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Tablet & Desktop: Matrix Table fitting 100% screen */}
            <div className="hidden sm:flex flex-col flex-1 min-h-0 bg-slate-800/60 rounded-xl border border-slate-700 shadow-xl overflow-hidden">
              <div className="overflow-x-auto flex-1 min-h-0">
                <table className="w-full text-left border-collapse text-xs text-slate-200">
                  <thead>
                    <tr className="bg-slate-800 border-b border-slate-700 text-[11px] text-slate-400 font-bold uppercase tracking-wider sticky top-0 z-10">
                      <th className="py-2.5 px-3 w-40">Tài Xế</th>
                      <th className="py-2.5 px-2">Chuyến 1 (C1)</th>
                      <th className="py-2.5 px-2">Chuyến 2 (C2)</th>
                      <th className="py-2.5 px-2">Chuyến 3 (C3)</th>
                      <th className="py-2.5 px-2">Chuyến 4+</th>
                      <th className="py-2.5 px-3 w-32 text-right">Tổng Tải</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {sortedDrivers.map(driver => {
                      const driverTrips = tripsByDriver[driver] || [];
                      const driverTotalBags = driverTrips.reduce((s, t) => s + (Number(t.bags) || 0), 0);
                      const c1 = driverTrips.find(t => t.tripNumber === 1);
                      const c2 = driverTrips.find(t => t.tripNumber === 2);
                      const c3 = driverTrips.find(t => t.tripNumber === 3);
                      const c4 = driverTrips.filter(t => t.tripNumber >= 4);

                      const renderMiniTrip = (trip: Trip) => (
                        <div className="p-1.5 rounded-lg border border-slate-700 bg-slate-800/90 shadow-2xs hover:border-slate-500 transition-colors">
                          <div className="flex justify-between items-center gap-1 mb-0.5">
                            <span className="px-1 py-0.2 rounded text-[9px] font-black bg-sky-950 text-sky-400 border border-sky-800">
                              C{trip.tripNumber}
                            </span>
                            <span className="font-mono font-bold text-emerald-400 text-[11px]">
                              {trip.bags} bao
                            </span>
                          </div>
                          <div className="font-bold text-white text-[11px] truncate">
                            {trip.customerName || 'KH'}
                          </div>
                          {trip.isTransfer && (
                            <span className="text-[8px] font-bold text-yellow-400 flex items-center gap-0.5 mt-0.5">
                              ⚡ Tăng bo {trip.transferDriver ? `(${trip.transferDriver})` : '⚠️'}
                            </span>
                          )}
                        </div>
                      );

                      return (
                        <tr key={driver} className="hover:bg-slate-700/20 transition-colors">
                          <td className="py-2 px-3 align-middle font-bold text-white">
                            <div className="flex items-center gap-2">
                              <Truck size={15} className="text-sky-400" />
                              <span className="text-sm">{driver}</span>
                            </div>
                          </td>
                          <td className="py-1 px-2 align-middle">{c1 ? renderMiniTrip(c1) : <div className="h-8 rounded border border-dashed border-slate-700/60 flex items-center justify-center text-slate-600 text-[10px]">-</div>}</td>
                          <td className="py-1 px-2 align-middle">{c2 ? renderMiniTrip(c2) : <div className="h-8 rounded border border-dashed border-slate-700/60 flex items-center justify-center text-slate-600 text-[10px]">-</div>}</td>
                          <td className="py-1 px-2 align-middle">{c3 ? renderMiniTrip(c3) : <div className="h-8 rounded border border-dashed border-slate-700/60 flex items-center justify-center text-slate-600 text-[10px]">-</div>}</td>
                          <td className="py-1 px-2 align-middle">
                            {c4.length > 0 ? (
                              <div className="space-y-1">{c4.map(t => renderMiniTrip(t))}</div>
                            ) : (
                              <div className="h-8 rounded border border-dashed border-slate-700/60 flex items-center justify-center text-slate-600 text-[10px]">-</div>
                            )}
                          </td>
                          <td className="py-2 px-3 align-middle text-right">
                            <span className="font-mono font-bold text-emerald-400 text-sm block">{driverTotalBags} bao</span>
                            <span className="text-[10px] text-slate-400">{driverTrips.length} chuyến</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 auto-rows-max h-full">
          {sortedDrivers.length === 0 && (
             <div className="col-span-full flex flex-col items-center justify-center p-20 text-slate-500">
                <Truck size={64} className="opacity-20 mb-4" />
                <p className="text-2xl font-bold">Chưa có chuyến xe nào trong ngày này</p>
             </div>
          )}
          {sortedDrivers.map(driver => (
            <div key={driver} className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden shadow-xl backdrop-blur-sm flex flex-col hover:border-slate-500/50 hover:shadow-sky-500/5 transition-all duration-500">
              <div className="bg-slate-800 p-2.5 border-b border-slate-700 flex justify-between items-center">
                <h2 className="text-xl font-black text-white flex items-center gap-2 truncate">
                  <div className="bg-slate-700 p-1.5 rounded-md shrink-0">
                    <Users size={18} className="text-sky-400" />
                  </div>
                  <span className="truncate">{driver}</span>
                </h2>
                <div className="bg-slate-700 px-2 py-0.5 rounded text-slate-300 font-bold text-xs shrink-0">
                  {tripsByDriver[driver].length} chuyến
                </div>
              </div>
              
              <div className="p-1.5 flex flex-col gap-1.5">
                {tripsByDriver[driver].sort((a,b) => a.tripNumber - b.tripNumber).map(trip => {
                  
                  let customerName = trip.customerName || 'Chưa chọn KH';
                  if (trip.customerId) {
                    const found = customers.find(c => c.id === trip.customerId);
                    if (found) customerName = found.name;
                  }

                  const tripHelpers = (trip.helperIds || []).map(id => {
                    const h = helpers.find(x => x.id === id);
                    return h ? h.name : '';
                  }).filter(Boolean);

                                      const isTransferNeeded = trip.isTransfer && !trip.transferDriver;
                    const isTransferAssigned = trip.isTransfer && trip.transferDriver;
                    return (
                    <div key={trip.id} className={`border rounded-lg p-2 flex gap-2.5 items-center hover:-translate-y-0.5 transition-all duration-300 ${
                      isTransferNeeded ? 'bg-yellow-950/40 border-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.6)] animate-pulse' :
                      isTransferAssigned ? 'bg-slate-800 border-yellow-500/80 shadow-[0_0_8px_rgba(250,204,21,0.3)] hover:bg-slate-700/80' :
                      'bg-slate-800 border-slate-700 hover:bg-slate-700/80 hover:shadow-lg hover:shadow-sky-500/10'
                    }`}>
                      {/* Trip Badge */}
                      <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center text-base font-black shadow-inner ${
                        trip.tripNumber === 1 ? 'bg-blue-900/50 text-blue-400 border border-blue-700/50' :
                        trip.tripNumber === 2 ? 'bg-emerald-900/50 text-emerald-400 border border-emerald-700/50' :
                        trip.tripNumber === 3 ? 'bg-amber-900/50 text-amber-400 border border-amber-700/50' :
                        'bg-purple-900/50 text-purple-400 border border-purple-700/50'
                      }`}>
                        C{trip.tripNumber}
                      </div>
                      
                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1">
                          <h3 className="text-sm font-bold text-white truncate pr-2">
                            {customerName}
                          </h3>
                          <div className="flex items-center gap-1 text-sm font-mono font-bold text-emerald-400 bg-emerald-900/30 px-1.5 py-0.5 rounded border border-emerald-800/50 shrink-0">
                            <Package size={14} />
                            {trip.bags}
                          </div>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-1.5">
                          {trip.warehouse && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold border bg-slate-800 text-amber-300 border-slate-700 shadow-xs">
                              {getWarehouseDisplayLabel(trip.warehouse)}
                            </span>
                          )}
                          
                          {tripHelpers.length > 0 && (
                            <div className="flex items-center gap-1 text-[10px] text-slate-300 bg-slate-900/50 px-1.5 py-0.5 rounded border border-slate-700/50">
                              <Users size={10} className="text-slate-500" />
                              <span className="font-medium text-white truncate max-w-[120px]">{tripHelpers.join(', ')}</span>
                            </div>
                          )}
                                                  </div>
                          {trip.isTransfer && (
                            <div className={`mt-1.5 flex items-center justify-center gap-1.5 text-xs px-2 py-1 rounded-md border ${
                              !trip.transferDriver 
                                ? 'bg-yellow-500/20 text-yellow-300 border-yellow-400 animate-pulse shadow-[0_0_8px_rgba(250,204,21,0.5)]' 
                                : 'bg-yellow-900/40 text-yellow-400 border-yellow-500/50'
                            }`}>
                              <Truck size={14} className={!trip.transferDriver ? "text-yellow-400" : "text-yellow-500"} />
                              <span className="font-bold uppercase tracking-wide">
                                {!trip.transferDriver ? '⚠️ CẦN XE TĂNG BO' : `TĂNG BO: ${trip.transferDriver}`}
                              </span>
                            </div>
                          )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        )}
      </div>
    </div>
  );
}
