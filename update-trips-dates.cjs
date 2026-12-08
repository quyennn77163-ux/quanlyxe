const fs = require('fs');

let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// 1. Add yesterday and tomorrow
const oldTodayDef = `  const today = new Date().toISOString().split('T')[0];`;
const newTodayDef = `  const todayDateObj = new Date();
  const offset = todayDateObj.getTimezoneOffset() * 60000;
  const localDate = new Date(todayDateObj.getTime() - offset);
  
  const today = localDate.toISOString().split('T')[0];
  
  const yesterdayDate = new Date(localDate);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = yesterdayDate.toISOString().split('T')[0];
  
  const tomorrowDate = new Date(localDate);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = tomorrowDate.toISOString().split('T')[0];`;

code = code.replace(oldTodayDef, newTodayDef);

// 2. Add buttons
const oldButtons = `<div className="flex flex-wrap gap-2 mb-2 print:hidden">
         <button onClick={() => { setFilterMode('day'); setFilterDateStr(today); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'day' && filterDateStr === today ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Hôm nay</button>`;

const newButtons = `<div className="flex flex-wrap gap-2 mb-2 print:hidden">
         <button onClick={() => { setFilterMode('day'); setFilterDateStr(yesterday); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'day' && filterDateStr === yesterday ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Hôm qua</button>
         <button onClick={() => { setFilterMode('day'); setFilterDateStr(today); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'day' && filterDateStr === today ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Hôm nay</button>
         <button onClick={() => { setFilterMode('day'); setFilterDateStr(tomorrow); }} className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors \${filterMode === 'day' && filterDateStr === tomorrow ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}\`}>Ngày mai</button>`;

code = code.replace(oldButtons, newButtons);

fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('patched Trips.tsx buttons');
