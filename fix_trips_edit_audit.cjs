const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// Add edit states
const stateInjection = `  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTrip, setEditTrip] = useState<Partial<Trip>>({});`;
content = content.replace("const [isListening, setIsListening] = useState(false);", "const [isListening, setIsListening] = useState(false);\n" + stateInjection);

// Add setAuditLogs to add/remove
const handleAddReplace = `    const tripId = crypto.randomUUID();
    const tripToSave = {
      id: tripId,
      date: newTrip.date,
      driver: newTrip.driver,
      tripNumber: newTrip.tripNumber,
      bags: Number(newTrip.bags) || 0,
      customerId: newTrip.customerId,
      helperIds: newTrip.helperIds,
      note: newTrip.note
    };
    setTrips([tripToSave, ...trips]);
    setAuditLogs(prev => [{
      id: crypto.randomUUID(),
      tripId,
      action: 'CREATE',
      timestamp: new Date().toISOString(),
      user: 'Người dùng',
      details: \`Thêm chuyến \${tripToSave.tripNumber} cho tài xế \${tripToSave.driver} (\${tripToSave.bags} bao)\`
    }, ...prev]);`;

content = content.replace(/setTrips\(\[\s*\{\s*id: crypto\.randomUUID\(\),[\s\S]*?note: newTrip\.note\s*\},[\s\S]*?\.\.\.trips\s*\]\);/m, handleAddReplace);

const handleRemoveReplace = `  const handleRemove = (id: string) => {
    if (confirm('Bạn có chắc muốn xóa chuyến đi này?')) {
      const trip = trips.find(t => t.id === id);
      setTrips(trips.filter(t => t.id !== id));
      if (trip) {
        setAuditLogs(prev => [{
          id: crypto.randomUUID(),
          tripId: id,
          action: 'DELETE',
          timestamp: new Date().toISOString(),
          user: 'Người dùng',
          details: \`Xóa chuyến \${trip.tripNumber} của \${trip.driver}\`
        }, ...prev]);
      }
    }
  };`;
content = content.replace(/  const handleRemove = \(id: string\) => \{[\s\S]*?\};\n/m, handleRemoveReplace + '\n');

// For image upload
const imgUploadReplace = `        setTrips(prev => [...newTrips, ...prev]);
        setAuditLogs(prev => [
          ...newTrips.map(t => ({
            id: crypto.randomUUID(),
            tripId: t.id,
            action: 'CREATE' as any,
            timestamp: new Date().toISOString(),
            user: 'AI Assistant',
            details: \`Trích xuất ảnh: Thêm chuyến \${t.tripNumber} cho \${t.driver}\`
          })),
          ...prev
        ]);`;
content = content.replace("        setTrips(prev => [...newTrips, ...prev]);", imgUploadReplace);

// Handle save edit
const handleSaveEdit = `  const handleSaveEdit = (id: string) => {
    const original = trips.find(t => t.id === id);
    setTrips(trips.map(t => t.id === id ? { ...t, ...editTrip } as Trip : t));
    setEditingId(null);
    if (original) {
      setAuditLogs(prev => [{
        id: crypto.randomUUID(),
        tripId: id,
        action: 'UPDATE',
        timestamp: new Date().toISOString(),
        user: 'Người dùng',
        details: \`Cập nhật chuyến \${original.tripNumber} của \${original.driver}\`
      }, ...prev]);
    }
  };`;
content = content.replace("  const handleRemove", handleSaveEdit + "\n\n  const handleRemove");

// Replace Trash2 button with Edit and Trash2 buttons in the table
const buttonsReplace = `                    <td className="px-3 py-2 text-right">
                      {editingId === t.id ? (
                        <div className="flex gap-1 justify-end">
                          <button onClick={() => handleSaveEdit(t.id)} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded">Lưu</button>
                          <button onClick={() => setEditingId(null)} className="p-1 text-slate-400 hover:bg-slate-50 rounded">Hủy</button>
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
                    </td>`;

content = content.replace(/                    <td className="px-3 py-2 text-right">[\s\S]*?<\/td>/m, buttonsReplace);

// Update table row to handle editing states
const trReplace = `                  <tr key={t.id} className={rowClass}>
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
                  </tr>`;

content = content.replace(/                  <tr key=\{t\.id\} className=\{rowClass\}>[\s\S]*?<\/tr>/m, trReplace);

fs.writeFileSync('src/pages/Trips.tsx', content);
