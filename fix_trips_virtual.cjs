const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// 1. Import
content = content.replace("import { getWeekRange } from '../utils/date';", "import { getWeekRange } from '../utils/date';\nimport { useVirtualizer } from '@tanstack/react-virtual';");

// 2. Setup Virtualizer
const stateVars = `
  const parentRef = React.useRef<HTMLDivElement>(null);
  
  const rowVirtualizer = useVirtualizer({
    count: displayedTrips.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 64, // 64px approx row height
    overscan: 5
  });
`;

content = content.replace(/  const \[editingId, setEditingId\] = useState<string \| null>\(null\);/m, "  const [editingId, setEditingId] = useState<string | null>(null);\n" + stateVars);

// 3. Update Table
const oldTableDiv = `<div className="overflow-x-auto">`;
const newTableDiv = `<div className="overflow-x-auto overflow-y-auto max-h-[500px]" ref={parentRef}>`;
content = content.replace(oldTableDiv, newTableDiv);

// 4. Update Tbody rendering
const tbodyStart = `<tbody className="divide-y divide-slate-100">`;
const tbodyLogic = `<tbody className="divide-y divide-slate-100">
              {rowVirtualizer.getVirtualItems().length > 0 && (
                <tr>
                  <td colSpan={8} style={{ height: \`\${rowVirtualizer.getVirtualItems()[0].start}px\`, padding: 0, border: 0 }}></td>
                </tr>
              )}
              {rowVirtualizer.getVirtualItems().map(virtualRow => {
                const t = displayedTrips[virtualRow.index];
                const customer = customers.find(c => c.id === t.customerId);
                let helperNames = (t.helperIds || [])
                  .map(id => helpers.find(h => h.id === id)?.name)
                  .filter(Boolean)
                  .join(', ');
                if (!helperNames && t.helperId) {
                   helperNames = helpers.find(h => h.id === t.helperId)?.name || '';
                }
                const rowClass = t.tripNumber === 1 ? 'hover:bg-blue-50' : t.tripNumber === 2 ? 'hover:bg-orange-50 bg-orange-50/10' : 'hover:bg-purple-50 bg-purple-50/10';

                return (
                  <tr key={t.id} className={rowClass} ref={rowVirtualizer.measureElement} data-index={virtualRow.index}>
                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                      {editingId === t.id ? <input type="date" value={editTrip.date || ''} onChange={e => setEditTrip({...editTrip, date: e.target.value})} className="border rounded px-1 w-24 text-[10px]" /> : new Date(t.date).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-3 py-2 font-bold text-slate-800">
                      {editingId === t.id ? <input type="text" value={editTrip.driver || ''} onChange={e => setEditTrip({...editTrip, driver: e.target.value})} className="border rounded px-1 w-20 text-[10px]" /> : t.driver}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {editingId === t.id ? <input type="number" value={editTrip.tripNumber || ''} onChange={e => setEditTrip({...editTrip, tripNumber: Number(e.target.value)})} className="border rounded px-1 w-12 text-[10px]" /> : (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                          C{t.tripNumber}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {editingId === t.id ? (
                         <select value={editTrip.customerId || ''} onChange={e => setEditTrip({...editTrip, customerId: e.target.value})} className="border rounded px-1 w-32 text-[10px]">
                           <option value="">Chọn KH</option>
                           {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                         </select>
                      ) : (
                        <div>
                          {customer ? (
                            <span className="font-bold text-slate-800">{customer.name}</span>
                          ) : (
                            <span className="text-red-500 italic font-medium">⚠️ Chưa chọn KH</span>
                          )}
                        </div>
                      )}
                      {!editingId && t.note && <div className="text-[10px] text-red-500 font-bold mt-0.5">⚠️ {t.note}</div>}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-slate-800">
                      {editingId === t.id ? <input type="number" value={editTrip.bags || ''} onChange={e => setEditTrip({...editTrip, bags: Number(e.target.value)})} className="border rounded px-1 w-16 text-[10px]" /> : <>{t.bags} <span className="text-slate-500 font-normal text-[10px]">({t.bags * 25}kg)</span></>}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-indigo-600">{customer ? customer.distanceKm : 0}</td>
                    <td className="px-3 py-2 text-slate-600">
                      {editingId === t.id ? (
                        <select multiple value={editTrip.helperIds || []} onChange={e => setEditTrip({...editTrip, helperIds: Array.from(e.target.selectedOptions, option => option.value)})} className="border rounded px-1 w-24 text-[10px] h-12">
                           {helpers.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                        </select>
                      ) : helperNames || '-'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {editingId === t.id ? (
                        <div className="flex gap-1 justify-end">
                          <button onClick={() => handleSaveEdit(t.id)} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded text-[10px] font-bold">Lưu</button>
                          <button onClick={() => setEditingId(null)} className="p-1 text-slate-400 hover:bg-slate-50 rounded text-[10px] font-bold">Hủy</button>
                        </div>
                      ) : (
                        <div className="flex gap-1 justify-end">
                          <button onClick={() => {
                            setEditingId(t.id);
                            setEditTrip(t);
                          }} className="p-1 text-blue-500 hover:bg-blue-50 rounded text-[10px] font-bold">Sửa</button>
                          <button 
                            onClick={() => handleRemove(t.id)}
                            className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {rowVirtualizer.getVirtualItems().length > 0 && (
                <tr>
                  <td colSpan={8} style={{ height: \`\${rowVirtualizer.getTotalSize() - rowVirtualizer.getVirtualItems()[rowVirtualizer.getVirtualItems().length - 1].end}px\`, padding: 0, border: 0 }}></td>
                </tr>
              )}
`;

content = content.replace(/<tbody className="divide-y divide-slate-100">[\s\S]*?\{displayedTrips\.length === 0 && \(/m, tbodyLogic + '\n              {displayedTrips.length === 0 && (');

fs.writeFileSync('src/pages/Trips.tsx', content);
