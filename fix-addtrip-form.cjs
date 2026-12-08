const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const oldFormNote = `              <div className="flex-1 flex flex-col">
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
              </div>`;

const newFormNote = `              <div className="flex items-center gap-2 mb-1 mt-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-orange-600 cursor-pointer bg-orange-50 px-2 py-1 rounded-lg border border-orange-200 hover:bg-orange-100 transition-colors w-max">
                  <input type="checkbox" checked={newTrip.isTransfer || false} onChange={e => setNewTrip({...newTrip, isTransfer: e.target.checked})} className="accent-orange-500 w-3 h-3" />
                  Cần Tăng Bo
                </label>
                {newTrip.isTransfer && (
                  <input type="text" value={newTrip.transferDriver || ''} onChange={e => setNewTrip({...newTrip, transferDriver: e.target.value})} placeholder="Tên tài xế tăng bo..." className="border border-orange-300 rounded-lg px-2 py-1 flex-1 text-xs outline-none focus:ring-1 focus:ring-orange-400 focus:border-orange-400" />
                )}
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
              </div>`;

code = code.replace(oldFormNote, newFormNote);
fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('done updating form note');
