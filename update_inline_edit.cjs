const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

content = content.replace(
  /<td className="px-3 py-2 font-bold text-slate-800">\s*\{editingId === t\.id \? <select value=\{editTrip\.driver \|\| ''\} onChange=\{e => setEditTrip\(\{\.\.\.editTrip, driver: e\.target\.value\}\)\} className="border rounded px-1 w-24 text-\[10px\]">/g,
  `<td className="px-3 py-2 font-bold text-slate-800 cursor-pointer group" onClick={() => { if(editingId !== t.id) { setEditingId(t.id); setEditTrip(t); } }}>
                      {editingId === t.id ? <select value={editTrip.driver || ''} onChange={e => setEditTrip({...editTrip, driver: e.target.value})} className="border rounded px-1 w-24 text-[10px]" autoFocus>`
);

content = content.replace(
  /<\/select> : t\.driver === 'Khách' \? <span className="text-rose-600 font-bold">Khách<\/span> : t\.driver === 'Chưa xếp xe' \? <span className="text-slate-400 italic">Chưa xếp xe<\/span> : t\.driver\}\s*<\/td>/g,
  `</select> : t.driver === 'Khách' ? <span className="text-rose-600 font-bold group-hover:text-primary-600 flex items-center gap-1">Khách <span className="hidden group-hover:inline text-[10px]">✎</span></span> : t.driver === 'Chưa xếp xe' ? <span className="text-slate-400 italic group-hover:text-primary-600 flex items-center gap-1">Chưa xếp xe <span className="hidden group-hover:inline text-[10px]">✎</span></span> : <span className="group-hover:text-primary-600 flex items-center gap-1">{t.driver} <span className="hidden group-hover:inline text-[10px] text-primary-400">✎</span></span>}
                    </td>`
);

content = content.replace(
  /<td className="px-3 py-2">\s*\{editingId === t\.id \?/g,
  `<td className="px-3 py-2 cursor-pointer group" onClick={() => { if(editingId !== t.id) { setEditingId(t.id); setEditTrip(t); } }}>
                      {editingId === t.id ?`
);

content = content.replace(
  /\{customer \?\ \(\s*<span className="font-bold text-slate-800">\{customer\.name\}<\/span>\s*\) : \(\s*<span className="text-red-500 italic font-medium">⚠️ Chưa chọn KH<\/span>\s*\)\}/g,
  `{customer ? (
                            <span className="font-bold text-slate-800 group-hover:text-primary-600 flex items-center gap-1">{customer.name} <span className="hidden group-hover:inline text-[10px] text-primary-400">✎</span></span>
                          ) : (
                            <span className="text-red-500 italic font-medium group-hover:text-primary-600 flex items-center gap-1">⚠️ Chưa chọn KH <span className="hidden group-hover:inline text-[10px]">✎</span></span>
                          )}`
);

fs.writeFileSync('src/pages/Trips.tsx', content);
