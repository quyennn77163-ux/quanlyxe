const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// 1. Update table, thead, tbody classes
content = content.replace(
  '<table className="w-full text-xs text-left border-collapse">',
  '<table className="w-full text-xs text-left border-collapse block md:table">'
);
content = content.replace(
  '<thead className="bg-slate-100 sticky top-0 border-b border-slate-200">',
  '<thead className="bg-slate-100 sticky top-0 border-b border-slate-200 hidden md:table-header-group">'
);
content = content.replace(
  '<tbody className="divide-y divide-slate-100">',
  '<tbody className="divide-y divide-slate-100 block md:table-row-group relative">'
);

// 2. Update tr
content = content.replace(
  /<tr key=\{t.id\} className=\{rowClass\} ref=\{rowVirtualizer\.measureElement\} data-index=\{virtualRow\.index\}>/g,
  `<tr key={t.id} className={\`block md:table-row border border-slate-200 rounded-lg shadow-sm mb-3 md:mb-0 md:border-x-0 md:border-t-0 md:border-b md:rounded-none md:shadow-none p-3 md:p-0 bg-white md:bg-transparent \${rowClass}\`} ref={rowVirtualizer.measureElement} data-index={virtualRow.index}>`
);

// 3. Update tds with mobile labels
// td 1: Ngày
content = content.replace(
  /<td className="px-3 py-2 text-slate-500 whitespace-nowrap">/g,
  `<td className="px-0 py-2 md:px-3 md:py-2 text-slate-500 whitespace-nowrap block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell"><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Ngày</span>`
);

// td 2: Tài xế
content = content.replace(
  /<td className="px-3 py-2 font-bold text-slate-800 cursor-pointer group" onClick=\{/g,
  `<td className="px-0 py-2 md:px-3 md:py-2 font-bold text-slate-800 cursor-pointer group block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell" onClick={`
);
// Insert label right inside td 2
content = content.replace(
  /onClick=\{\(\) => \{ if\(editingId !== t\.id\) \{ setEditingId\(t\.id\); setEditTrip\(t\); \} \}\}>\s*\{editingId/g,
  `onClick={() => { if(editingId !== t.id) { setEditingId(t.id); setEditTrip(t); } }}><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Tài xế</span> {editingId`
);

// td 3: Chuyến
content = content.replace(
  /<td className="px-3 py-2 text-center">/g,
  `<td className="px-0 py-2 md:px-3 md:py-2 text-center block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell"><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Chuyến</span>`
);

// td 4: Khách hàng
content = content.replace(
  /<td className="px-3 py-2 cursor-pointer group" onClick=\{/g,
  `<td className="px-0 py-2 md:px-3 md:py-2 cursor-pointer group block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell" onClick={`
);
content = content.replace(
  /onClick=\{\(\) => \{ if\(editingId !== t\.id\) \{ setEditingId\(t\.id\); setEditTrip\(t\); \} \}\}>\s*\{editingId/g,
  `onClick={() => { if(editingId !== t.id) { setEditingId(t.id); setEditTrip(t); } }}><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Khách hàng</span> <div className="text-right md:text-left">{editingId`
);
// Close div for td 4
content = content.replace(
  /\{!editingId && t\.note && <div className="text-\[10px\] text-red-500 font-bold mt-0\.5">⚠️ \{t\.note\}<\/div>\}\s*<\/td>/g,
  `{!editingId && t.note && <div className="text-[10px] text-red-500 font-bold mt-0.5">⚠️ {t.note}</div>}</div></td>`
);


// td 5: Số bao
content = content.replace(
  /<td className="px-3 py-2 text-right font-mono font-bold text-slate-800">/g,
  `<td className="px-0 py-2 md:px-3 md:py-2 text-right font-mono font-bold text-slate-800 block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell"><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Số bao</span>`
);

// td 6: Số KM
content = content.replace(
  /<td className="px-3 py-2 text-right font-mono font-bold text-primary-600">/g,
  `<td className="px-0 py-2 md:px-3 md:py-2 text-right font-mono font-bold text-primary-600 block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell"><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Số KM</span>`
);

// td 7: Lơ xe
content = content.replace(
  /<td className="px-3 py-2 text-slate-600">/g,
  `<td className="px-0 py-2 md:px-3 md:py-2 text-slate-600 block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell"><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Lơ xe</span>`
);

// td 8: Actions
content = content.replace(
  /<td className="px-3 py-2 text-right">/g,
  `<td className="px-0 py-2 md:px-3 md:py-2 text-right block flex justify-between items-center md:table-cell"><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Thao tác</span>`
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Mobile layout applied');
