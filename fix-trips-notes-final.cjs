const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// The exact Kho cell from the previous tool output:
const oldTdKho = `<td className="px-0 py-2 md:px-3 md:py-2 cursor-pointer group block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell" onClick={() => { if(editingId !== t.id) { setEditingId(t.id); setEditTrip(t); } }}>
                      <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Kho</span>
                      <div className="text-right md:text-left flex flex-wrap gap-1 justify-end md:justify-start">
                        {editingId === t.id ? (
                          <input type="text" value={editTrip.warehouse || ''} onChange={e => setEditTrip({...editTrip, warehouse: e.target.value.toUpperCase()})} className="border rounded px-1 w-16 text-[10px] uppercase" placeholder="A, B..." />
                        ) : (
                          t.warehouse?.split(/[,s]+/).filter(Boolean).map((w, i) => {
                            const colorClass = 
                              w === 'A' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                              w === 'B' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                              w === 'C' ? 'bg-purple-100 text-purple-700 border-purple-200' :
                              'bg-slate-100 text-slate-700 border-slate-200';
                            return (
                              <span key={i} className={\`px-1.5 py-0.5 rounded text-[10px] font-bold border \${colorClass}\`}>
                                {w}
                              </span>
                            );
                          })
                        )}
                        {!editingId && (!t.warehouse || t.warehouse.trim() === '') && <span className="text-slate-300 italic text-[10px] group-hover:text-primary-400">--- <span className="hidden group-hover:inline">✎</span></span>}
                      </div>
                    </td>`;

const newTdKhoAndNote = `<td className="px-0 py-2 md:px-3 md:py-2 cursor-pointer group block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell" onClick={() => { if(editingId !== t.id) { setEditingId(t.id); setEditTrip(t); } }}>
                      <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Kho</span>
                      <div className="text-right md:text-left flex flex-wrap gap-1 justify-end md:justify-start">
                        {editingId === t.id ? (
                          <input type="text" value={editTrip.warehouse || ''} onChange={e => setEditTrip({...editTrip, warehouse: e.target.value.toUpperCase()})} className="border rounded px-1 w-16 text-[10px] uppercase" placeholder="A, B..." />
                        ) : (
                          t.warehouse?.split(/[,s]+/).filter(Boolean).map((w, i) => {
                            const colorClass = 
                              w === 'A' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                              w === 'B' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                              w === 'C' ? 'bg-purple-100 text-purple-700 border-purple-200' :
                              'bg-slate-100 text-slate-700 border-slate-200';
                            return (
                              <span key={i} className={\`px-1.5 py-0.5 rounded text-[10px] font-bold border \${colorClass}\`}>
                                {w}
                              </span>
                            );
                          })
                        )}
                        {!editingId && (!t.warehouse || t.warehouse.trim() === '') && <span className="text-slate-300 italic text-[10px] group-hover:text-primary-400">--- <span className="hidden group-hover:inline">✎</span></span>}
                      </div>
                    </td>
                    <td className="px-0 py-2 md:px-3 md:py-2 text-slate-600 block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell group cursor-pointer" onClick={() => { if(!editingId) { setEditingId(t.id); setEditTrip(t); } }}><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Ghi chú</span>
                      <div className="text-right md:text-left flex justify-end md:justify-start">
                      {editingId === t.id ? (
                        <input type="text" value={editTrip.note || ''} onChange={e => setEditTrip({...editTrip, note: e.target.value})} placeholder="Ghi chú nhanh..." className="border border-yellow-400 bg-yellow-50 rounded px-1.5 py-0.5 w-full text-[10px] outline-none text-slate-800" autoFocus />
                      ) : (
                        t.note ? (
                          <span className="inline-block px-1.5 py-0.5 bg-yellow-100 text-yellow-800 border border-yellow-300 rounded text-[10px] font-bold max-w-[150px] truncate" title={t.note}>
                            {t.note}
                          </span>
                        ) : (
                          <span className="text-slate-300 italic text-[10px] group-hover:text-primary-400">--- <span className="hidden group-hover:inline">Thêm ghi chú ✎</span></span>
                        )
                      )}
                      </div>
                    </td>`;

if (code.includes(oldTdKho)) {
    code = code.replace(oldTdKho, newTdKhoAndNote);
    fs.writeFileSync('src/pages/Trips.tsx', code);
    console.log('Successfully replaced Kho cell and added Note cell');
} else {
    // try replacing with regex ignoring whitespaces if it fails
    console.log("Fallback replacement needed.");
    const oldTdKhoRegex = /<td className="px-0 py-2 md:px-3 md:py-2 cursor-pointer group block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell" onClick=\{\(\) => \{ if\(editingId !== t\.id\) \{ setEditingId\(t\.id\); setEditTrip\(t\); \} \}\}>\s*<span className="md:hidden font-bold uppercase text-\[10px\] text-slate-400">Kho<\/span>\s*<div className="text-right md:text-left flex flex-wrap gap-1 justify-end md:justify-start">[\s\S]*?<\/td>/;
    code = code.replace(oldTdKhoRegex, newTdKhoAndNote);
    fs.writeFileSync('src/pages/Trips.tsx', code);
    console.log('Attempted regex fallback');
}
