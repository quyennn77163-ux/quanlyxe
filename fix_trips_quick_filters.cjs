const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const quickFilters = `      {/* --- Filter Section --- */}
      <div className="flex flex-wrap gap-2 mb-2">
         <button onClick={() => { setFilterMode('day'); setFilterDateStr(today); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'day' && filterDateStr === today ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Hôm nay</button>
         <button onClick={() => { setFilterMode('week'); setFilterDateStr(today); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'week' && filterDateStr === today ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Tuần này</button>
         <button onClick={() => { setFilterMode('month'); setFilterDateStr(today); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'month' && filterDateStr.substring(0,7) === today.substring(0,7) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Tháng này</button>
         <button onClick={() => { setFilterMode('all'); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'all' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Tất cả thời gian</button>
      </div>
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3 flex flex-wrap gap-4 items-end mb-4">`;

content = content.replace(
  `      {/* --- Filter Section --- */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3 flex flex-wrap gap-4 items-end mb-4">`,
  quickFilters
);

fs.writeFileSync('src/pages/Trips.tsx', content);
