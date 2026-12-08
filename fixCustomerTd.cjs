const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// Replace the wrong 'Tài xế' inside the customer cell
content = content.replace(
  /<td className="px-0 py-2 md:px-3 md:py-2 cursor-pointer group block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell" onClick=\{\(\) => \{ if\(editingId !== t\.id\) \{ setEditingId\(t\.id\); setEditTrip\(t\); \} \}\}><span className="md:hidden font-bold uppercase text-\[10px\] text-slate-400">Tài xế<\/span> \{editingId/g,
  `<td className="px-0 py-2 md:px-3 md:py-2 cursor-pointer group block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell" onClick={() => { if(editingId !== t.id) { setEditingId(t.id); setEditTrip(t); } }}><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Khách hàng</span> <div className="text-right md:text-left">{editingId`
);

fs.writeFileSync('src/pages/Trips.tsx', content);
