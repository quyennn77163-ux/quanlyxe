const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// Update UI section
const oldFilterUI = `        {filterMode === 'range' && (
          <>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Từ ngày</label>
              <input type="date" className="border border-slate-300 rounded p-1.5 text-xs outline-none" value={filterStartDate} onChange={e => setFilterStartDate(e.target.value)} />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Đến ngày</label>
              <input type="date" className="border border-slate-300 rounded p-1.5 text-xs outline-none" value={filterEndDate} onChange={e => setFilterEndDate(e.target.value)} />
            </div>
          </>
        )}
      </div>`;

const newFilterUI = `        {filterMode === 'range' && (
          <>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Từ ngày</label>
              <input type="date" className="border border-slate-300 rounded p-1.5 text-xs outline-none" value={filterStartDate} onChange={e => setFilterStartDate(e.target.value)} />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Đến ngày</label>
              <input type="date" className="border border-slate-300 rounded p-1.5 text-xs outline-none" value={filterEndDate} onChange={e => setFilterEndDate(e.target.value)} />
            </div>
          </>
        )}
        
        <div className="w-full h-px bg-slate-200 my-1"></div>
        
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tài xế</label>
          <select className="border border-slate-300 rounded p-1.5 text-xs outline-none focus:border-indigo-500 bg-slate-50 min-w-[120px]" value={filterDriver} onChange={e => setFilterDriver(e.target.value)}>
            <option value="all">Tất cả tài xế</option>
            {uniqueDrivers.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Lơ xe</label>
          <select className="border border-slate-300 rounded p-1.5 text-xs outline-none focus:border-indigo-500 bg-slate-50 min-w-[120px]" value={filterHelper} onChange={e => setFilterHelper(e.target.value)}>
            <option value="all">Tất cả lơ xe</option>
            {uniqueHelpers.map(h => <option key={h} value={h}>{h}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chuyến</label>
          <select className="border border-slate-300 rounded p-1.5 text-xs outline-none focus:border-indigo-500 bg-slate-50" value={filterTripNumber} onChange={e => setFilterTripNumber(e.target.value)}>
            <option value="all">Tất cả chuyến</option>
            <option value="1">C1: Chính</option>
            <option value="2">C2: Chuyến 2</option>
            <option value="3+">C3+: Chuyến 3 trở lên</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Số bao</label>
          <select className="border border-slate-300 rounded p-1.5 text-xs outline-none focus:border-indigo-500 bg-slate-50" value={sortBags} onChange={e => {setSortBags(e.target.value as any); if(e.target.value !== 'none') setSortKm('none');}}>
            <option value="none">Mặc định</option>
            <option value="desc">Nhiều nhất</option>
            <option value="asc">Ít nhất</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Số KM</label>
          <select className="border border-slate-300 rounded p-1.5 text-xs outline-none focus:border-indigo-500 bg-slate-50" value={sortKm} onChange={e => {setSortKm(e.target.value as any); if(e.target.value !== 'none') setSortBags('none');}}>
            <option value="none">Mặc định</option>
            <option value="desc">Nhiều nhất</option>
            <option value="asc">Ít nhất</option>
          </select>
        </div>
      </div>`;

content = content.replace(oldFilterUI, newFilterUI);

const oldBagsDisplay = `<td className="px-3 py-2 text-right font-mono font-bold text-slate-800">{t.bags}</td>`;
const newBagsDisplay = `<td className="px-3 py-2 text-right font-mono font-bold text-slate-800">{t.bags} <span className="text-slate-500 font-normal text-[10px]">({t.bags * 25}kg)</span></td>`;
content = content.replace(oldBagsDisplay, newBagsDisplay);

// Also fix the Summary Tables kg calculations
const oldDriverTableKg = `{stats.bags} <span className="text-slate-400 font-normal">({(stats.bags * 50 / 1000).toFixed(1)}T)</span>`;
const newDriverTableKg = `{stats.bags} <span className="text-slate-400 font-normal">({stats.bags * 25}kg)</span>`;
content = content.replaceAll(oldDriverTableKg, newDriverTableKg);

const oldDriverTableKgHeader = `<th className="px-3 py-2 font-semibold text-slate-500 text-right">Tổng bao (Tấn)</th>`;
const newDriverTableKgHeader = `<th className="px-3 py-2 font-semibold text-slate-500 text-right">Tổng bao (kg)</th>`;
content = content.replaceAll(oldDriverTableKgHeader, newDriverTableKgHeader);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log("Fixed filtering UI and bags display.");
