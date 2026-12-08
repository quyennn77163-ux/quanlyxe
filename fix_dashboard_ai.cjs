const fs = require('fs');
let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

// Add imports
content = content.replace("import React from 'react';", "import React, { useState } from 'react';\nimport { Bot, Sparkles, Calendar, Loader2 } from 'lucide-react';\nimport Markdown from 'react-markdown';\nimport { getWeekRange } from '../utils/date';");

// Add states inside the component
const stateStr = `  const today = new Date().toISOString().split('T')[0];
  const [filterMode, setFilterMode] = useState<'day' | 'week' | 'month' | 'year' | 'range' | 'all'>('week');
  const [filterDateStr, setFilterDateStr] = useState(today);
  const [filterStartDate, setFilterStartDate] = useState(today);
  const [filterEndDate, setFilterEndDate] = useState(today);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Filter trips for AI
  const filteredTrips = trips.filter(t => {
    if (filterMode === 'all') return true;
    if (filterMode === 'day' && t.date !== filterDateStr) return false;
    if (filterMode === 'month' && t.date.substring(0, 7) !== filterDateStr.substring(0, 7)) return false;
    if (filterMode === 'year' && t.date.substring(0, 4) !== filterDateStr.substring(0, 4)) return false;
    if (filterMode === 'week') {
      const { start, end } = getWeekRange(filterDateStr);
      if (t.date < start || t.date > end) return false;
    }
    if (filterMode === 'range' && (t.date < filterStartDate || t.date > filterEndDate)) return false;
    return true;
  });

  const filteredDriverStats = filteredTrips.reduce((acc, trip) => {
    if (!acc[trip.driver]) {
      acc[trip.driver] = { driver: trip.driver, trips: 0, bags: 0, km: 0 };
    }
    acc[trip.driver].trips += 1;
    acc[trip.driver].bags += trip.bags;
    acc[trip.driver].km += (driverKms[trip.driver] || 0) / (driverStats[trip.driver]?.trips || 1); // approximate km per trip for the filtered view
    return acc;
  }, {} as Record<string, { driver: string, trips: number, bags: number, km: number }>);
  
  // Real km calculation for filtered trips:
  const filteredDriverKms = calculateDriverKms(filteredTrips, customers);
  Object.keys(filteredDriverStats).forEach(driver => {
      filteredDriverStats[driver].km = filteredDriverKms[driver] || 0;
  });

  const handleGetAiAdvice = async () => {
    setIsAiLoading(true);
    setAiAdvice(null);
    try {
      const statsPayload = Object.values(filteredDriverStats).map(s => ({
        driver: s.driver,
        trips: s.trips,
        bags: s.bags,
        tons: (s.bags * 25) / 1000,
        km: s.km
      }));
      
      const timeContext = filterMode === 'all' ? 'Tất cả thời gian' : 
                          filterMode === 'day' ? 'Ngày ' + filterDateStr : 
                          filterMode === 'week' ? 'Tuần của ' + filterDateStr : 
                          filterMode === 'month' ? 'Tháng ' + filterDateStr : 
                          filterMode === 'year' ? 'Năm ' + filterDateStr : 
                          'Từ ' + filterStartDate + ' đến ' + filterEndDate;

      const response = await fetch('/api/ai/dispatch-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stats: statsPayload, timeContext })
      });
      if (!response.ok) throw new Error('Failed to fetch AI advice');
      const data = await response.json();
      setAiAdvice(data.advice);
    } catch (e) {
      alert('Có lỗi xảy ra khi gọi AI');
    } finally {
      setIsAiLoading(false);
    }
  };

`;

content = content.replace("const today = new Date().toISOString().split('T')[0];", stateStr);

// Now, insert the UI for AI at the top of the dashboard space-y-4 div
const uiStr = `
      <div className="bg-white rounded-lg shadow-sm border border-indigo-200 overflow-hidden mb-6">
        <div className="bg-indigo-50 border-b border-indigo-100 p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot size={18} className="text-indigo-600" />
            <h2 className="font-bold text-sm text-indigo-800 uppercase tracking-wide">AI Điều Phối & Phân Tích</h2>
          </div>
        </div>
        
        <div className="p-4 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Thời gian</label>
              <select 
                className="border border-slate-300 rounded p-1.5 text-xs outline-none focus:border-indigo-500 bg-slate-50"
                value={filterMode}
                onChange={e => setFilterMode(e.target.value as any)}
              >
                <option value="day">Theo Ngày</option>
                <option value="week">Theo Tuần</option>
                <option value="range">Theo Tuần Gãy (Tùy chọn)</option>
                <option value="month">Theo Tháng</option>
                <option value="year">Theo Năm</option>
                <option value="all">Tất Cả</option>
              </select>
            </div>
            
            {(filterMode === 'day' || filterMode === 'week') && (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chọn ngày</label>
                <input type="date" className="border border-slate-300 rounded p-1.5 text-xs outline-none" value={filterDateStr} onChange={e => setFilterDateStr(e.target.value)} />
              </div>
            )}
            
            {filterMode === 'month' && (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chọn tháng</label>
                <input type="month" className="border border-slate-300 rounded p-1.5 text-xs outline-none" value={filterDateStr.substring(0, 7)} onChange={e => setFilterDateStr(e.target.value + '-01')} />
              </div>
            )}
            
            {filterMode === 'year' && (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chọn năm</label>
                <input type="number" min="2000" max="2100" className="border border-slate-300 rounded p-1.5 text-xs outline-none" value={filterDateStr.substring(0, 4)} onChange={e => setFilterDateStr(e.target.value + '-01-01')} />
              </div>
            )}
            
            {filterMode === 'range' && (
              <>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Từ ngày</label>
                  <input type="date" className="border border-slate-300 rounded p-1.5 text-xs outline-none" value={filterStartDate} onChange={e => setFilterStartDate(e.target.value)} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Đến ngày</label>
                  <input type="date" className="border border-slate-300 rounded p-1.5 text-xs outline-none" value={filterEndDate} onChange={e => setFilterEndDate(e.target.value)} />
                </div>
              </>
            )}

            <button 
              onClick={handleGetAiAdvice}
              disabled={isAiLoading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 rounded text-xs font-semibold shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {isAiLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {isAiLoading ? 'Đang phân tích...' : 'Phân Tích'}
            </button>
          </div>
          
          {aiAdvice && (
            <div className="bg-indigo-50/50 rounded border border-indigo-100 p-4 mt-4">
              <div className="prose prose-sm max-w-none text-slate-700 prose-headings:text-indigo-900 prose-a:text-indigo-600 prose-strong:text-indigo-800">
                 <Markdown>{aiAdvice}</Markdown>
              </div>
            </div>
          )}
        </div>
      </div>
`;

content = content.replace('<div className="space-y-4">', '<div className="space-y-4">\n' + uiStr);

fs.writeFileSync('src/pages/Dashboard.tsx', content);
