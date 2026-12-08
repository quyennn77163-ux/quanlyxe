const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const khTdRegex = /<td className="px-0 py-2 md:px-3 md:py-2 cursor-pointer group block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell" onClick=\{\(\) => \{ if\(editingId !== t.id\) \{ setEditingId\(t.id\); setEditTrip\(t\); \} \}\}.*?<\/td>/s;

const khTdMatch = content.match(khTdRegex);

if (khTdMatch) {
  const khoTd = `
                    <td className="px-0 py-2 md:px-3 md:py-2 cursor-pointer group block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell" onClick={() => { if(editingId !== t.id) { setEditingId(t.id); setEditTrip(t); } }}>
                      <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Kho</span>
                      <div className="text-right md:text-left flex flex-wrap gap-1 justify-end md:justify-start">
                        {editingId === t.id ? (
                          <input type="text" value={editTrip.warehouse || ''} onChange={e => setEditTrip({...editTrip, warehouse: e.target.value.toUpperCase()})} className="border rounded px-1 w-16 text-[10px] uppercase" placeholder="A, B..." />
                        ) : (
                          t.warehouse?.split(/[,\s]+/).filter(Boolean).map((w, i) => {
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

  content = content.replace(khTdMatch[0], khTdMatch[0] + khoTd);
  fs.writeFileSync('src/pages/Trips.tsx', content);
  console.log('Trips body updated');
} else {
  console.log('Regex failed');
}

