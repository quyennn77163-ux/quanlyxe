const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const oldFilters = `      {/* --- Filter Section --- */}
      <div className="flex flex-wrap gap-2 mb-2 print:hidden"> 
        <button onClick={() => { setFilterMode('day'); setFilterDateStr(today); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'day' && filterDateStr === today ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Hôm nay</button>
        <button onClick={() => { setFilterMode('week'); setFilterDateStr(today); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'week' && filterDateStr === today ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Tuần này</button>
        <button onClick={() => { setFilterMode('month'); setFilterDateStr(today); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'month' && filterDateStr.substring(0,7) === today.substring(0,7) ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Tháng này</button>
        <button onClick={() => { setFilterMode('all'); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'all' ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Tất cả thời gian</button>
      </div>`;

const newFilters = `      {/* --- Filter Section --- */}
      <div className="flex flex-wrap gap-2 mb-2 print:hidden"> 
        <button onClick={() => { setFilterMode('day'); setFilterDateStr(today); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'day' && filterDateStr === today ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Hôm nay</button>
        <button onClick={() => { 
          const d = new Date(); d.setDate(d.getDate() + 1); 
          const tomorrow = d.toISOString().split('T')[0];
          setFilterMode('day'); setFilterDateStr(tomorrow); 
        }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'day' && filterDateStr === (new Date(Date.now() + 86400000).toISOString().split('T')[0]) ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Ngày mai</button>
        <button onClick={() => { setFilterMode('week'); setFilterDateStr(today); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'week' && filterDateStr === today ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Tuần này</button>
        <button onClick={() => { setFilterMode('month'); setFilterDateStr(today); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'month' && filterDateStr.substring(0,7) === today.substring(0,7) ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Tháng này</button>
        <button onClick={() => { setFilterMode('all'); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'all' ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Tất cả</button>
      </div>`;

code = code.replace(oldFilters, newFilters);
code = code.replace(/\\`/g, '`');
code = code.replace(/\\\$/g, '$');
fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('updated trips quick filters');
