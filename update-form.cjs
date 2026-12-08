const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const startStr = '{isAdding && (';
const formStartIndex = code.indexOf(startStr, code.indexOf('isAdding'));
if (formStartIndex === -1) {
  console.log('start not found');
  process.exit(1);
}

const formStrEnd = '</form>\n      )}';
const formEndIndex = code.indexOf(formStrEnd, formStartIndex) + formStrEnd.length;

const oldForm = code.substring(formStartIndex, formEndIndex);

const newForm = `{isAdding && (
        <form onSubmit={handleAdd} className="bg-white p-5 rounded-xl shadow-lg border border-slate-200 flex flex-col gap-5 animate-in fade-in slide-in-from-top-4 relative overflow-hidden mb-6">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary-400 to-primary-600"></div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Card 1: Thông tin cơ bản */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-4 shadow-sm hover:border-primary-300 transition-colors">
              <h3 className="font-bold text-slate-700 text-xs border-b border-slate-200 pb-2 flex items-center gap-2"><Truck size={16} className="text-primary-500" /> THÔNG TIN CƠ BẢN</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Ngày đi</label>
                  <input 
                    required
                    type="date" 
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-shadow"
                    value={newTrip.date}
                    onChange={e => setNewTrip({...newTrip, date: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tài xế</label>
                  <select required className="w-full border border-slate-300 rounded-lg p-2 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-shadow" value={newTrip.driver} onChange={e => handleDriverChange(e.target.value)}>
                    <option value="">Chọn tài xế</option>
                    <optgroup label="Tài xế nội bộ">
                      <option value="Thắng">Thắng</option>
                      <option value="Sương">Sương</option>
                      <option value="Thuận">Thuận</option>
                      <option value="Tình">Tình</option>
                      <option value="Hưng">Hưng</option>
                      <option value="Tường">Tường</option>
                    </optgroup>
                    <optgroup label="Khác">
                      <option value="Khách">Khách</option>
                      <option value="Chưa xếp xe">Chưa xếp xe</option>
                    </optgroup>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chuyến</label>
                  <div className="flex gap-1 h-[34px]">
                    {[1, 2, 3, 4].map(num => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setNewTrip({...newTrip, tripNumber: num})}
                        className={\`flex-1 rounded-lg text-xs font-bold transition-all border \${
                          newTrip.tripNumber === num
                            ? (num === 1 ? 'bg-blue-100 text-blue-700 border-blue-300 shadow-sm' : 
                               num === 2 ? 'bg-emerald-100 text-emerald-700 border-emerald-300 shadow-sm' :
                               num === 3 ? 'bg-amber-100 text-amber-700 border-amber-300 shadow-sm' :
                                           'bg-purple-100 text-purple-700 border-purple-300 shadow-sm')
                            : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                        }\`}
                      >
                        C{num}{num===4 && '+'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Số bao</label>
                  <input 
                    required
                    type="number" 
                    min="0"
                    className={\`w-full border rounded-lg p-2 text-xs outline-none font-mono transition-shadow \${Number(newTrip.bags) > 300 ? 'border-red-500 focus:ring-red-500 focus:border-red-500 text-red-600 bg-red-50' : 'border-slate-300 focus:border-primary-500 focus:ring-1 focus:ring-primary-500'}\`}
                    value={newTrip.bags}
                    onChange={e => setNewTrip({...newTrip, bags: e.target.value})}
                  />
                  {Number(newTrip.bags) > 300 && (
                    <p className="text-[10px] text-red-500 font-bold mt-1">⚠️ Vượt quá 300 bao!</p>
                  )}
                </div>
                
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kho xuất hàng</label>
                  <div className="flex gap-2">
                    {['A', 'B', 'C'].map(kho => {
                       const currentWarehouses = newTrip.warehouse ? newTrip.warehouse.split(',').map(s=>s.trim()).filter(Boolean) : [];
                       const isSelected = currentWarehouses.includes(kho);
                       return (
                         <button
                           key={kho}
                           type="button"
                           onClick={() => {
                             let newWarehouses = [...currentWarehouses];
                             if (isSelected) {
                               newWarehouses = newWarehouses.filter(w => w !== kho);
                             } else {
                               newWarehouses.push(kho);
                             }
                             setNewTrip({...newTrip, warehouse: newWarehouses.join(', ')});
                           }}
                           className={\`flex-1 rounded-lg text-xs font-bold transition-all border py-1.5 shadow-sm \${
                             isSelected
                               ? (kho === 'A' ? 'bg-red-100 text-red-700 border-red-300 scale-[1.02]' :
                                  kho === 'B' ? 'bg-indigo-100 text-indigo-700 border-indigo-300 scale-[1.02]' :
                                                'bg-pink-100 text-pink-700 border-pink-300 scale-[1.02]')
                               : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                           }\`}
                         >
                           Kho {kho}
                         </button>
                       );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Lộ trình & Ghi chú */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-4 shadow-sm hover:border-rose-300 transition-colors">
              <h3 className="font-bold text-slate-700 text-xs border-b border-slate-200 pb-2 flex items-center gap-2"><MapPin size={16} className="text-rose-500" /> LỘ TRÌNH ĐIỂM ĐẾN</h3>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Khách hàng</label>
                <Select
                  required
                  formatOptionLabel={formatOptionLabel}
                  options={customers.map(c => ({ value: c.id, label: c.name }))}
                  value={customers.find(c => c.id === newTrip.customerId) ? { value: newTrip.customerId, label: customers.find(c => c.id === newTrip.customerId)?.name } : null}
                  onChange={(option: any) => setNewTrip({...newTrip, customerId: option?.value || ''})}
                  placeholder="Tìm và chọn Khách hàng..."
                  className="text-xs"
                  styles={{
                    control: (base) => ({ ...base, minHeight: '34px', borderRadius: '0.5rem', borderColor: '#cbd5e1' }),
                    menu: (base) => ({ ...base, zIndex: 9999, borderRadius: '0.5rem', overflow: 'hidden' }),
                    option: (base, state) => ({ ...base, backgroundColor: state.isFocused ? '#f1f5f9' : 'white', color: '#334155' })
                  }}
                />
              </div>
              <div className="flex-1 flex flex-col">
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Ghi chú sự cố (nếu có)</label>
                <div className="relative flex-1 flex flex-col">
                  <textarea 
                    placeholder="Xe hỏng, đường cấm, đợi lâu..."
                    className="w-full border border-slate-300 rounded-lg p-2 text-xs focus:border-rose-400 focus:ring-1 focus:ring-rose-400 outline-none pr-8 resize-none flex-1 min-h-[60px]"
                    value={newTrip.note}
                    onChange={e => setNewTrip({...newTrip, note: e.target.value})}
                  />
                  <button
                    type="button"
                    onClick={startListening}
                    className={\`absolute right-2 bottom-2 p-1.5 rounded-full transition-colors shadow-sm border \${isListening ? 'text-red-600 bg-red-100 border-red-200 animate-pulse' : 'text-slate-500 bg-white border-slate-200 hover:text-rose-600 hover:bg-rose-50'}\`}
                    title="Đọc ghi chú bằng giọng nói"
                  >
                    {isListening ? <MicOff size={14} /> : <Mic size={14} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Card 3: Phân công Lơ xe */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-4 shadow-sm hover:border-teal-300 transition-colors">
              <h3 className="font-bold text-slate-700 text-xs border-b border-slate-200 pb-2 flex items-center gap-2"><Users size={16} className="text-teal-500" /> PHÂN CÔNG LƠ XE</h3>
              <p className="text-[10px] text-slate-500 mb-[-8px]">Chọn các thành viên đi cùng (thường 2 người)</p>
              <div className="flex flex-wrap gap-2 max-h-[160px] overflow-y-auto content-start">
                {helpers.map(h => {
                  const isSelected = newTrip.helperIds.includes(h.id);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setNewTrip(prev => ({
                          ...prev,
                          helperIds: isSelected 
                            ? prev.helperIds.filter(id => id !== h.id)
                            : [...prev.helperIds, h.id]
                        }));
                      }}
                      className={\`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border shadow-sm \${
                        isSelected 
                          ? 'bg-teal-100 text-teal-800 border-teal-300 scale-[1.02]' 
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                      }\`}
                    >
                      {h.name} {h.isBackup && <span className="text-[9px] text-slate-400 font-normal ml-1">(Dự bị)</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-2 border-t border-slate-100 pt-4">
            <button 
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-6 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-bold transition-colors shadow-sm"
            >
              HỦY THÊM
            </button>
            <button 
              type="submit"
              className="px-6 py-2 bg-gradient-to-r from-primary-600 to-primary-500 text-white rounded-lg hover:from-primary-700 hover:to-primary-600 text-xs font-bold transition-all shadow-md hover:shadow-lg flex items-center gap-2"
            >
              <Plus size={16} /> LƯU CHUYẾN MỚI
            </button>
          </div>
        </form>
      )}`;

code = code.replace(oldForm, newForm);

fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('done form replace script');
