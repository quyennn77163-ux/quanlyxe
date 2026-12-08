const fs = require('fs');

let trips = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// 1. Add states
const stateInjection = `
  const today = new Date().toISOString().split('T')[0];
  const [uploadDate, setUploadDate] = useState(today);
  const [filterMode, setFilterMode] = useState<'all' | 'day' | 'week' | 'month' | 'range'>('all');
  const [filterDateStr, setFilterDateStr] = useState(today);
  const [filterStartDate, setFilterStartDate] = useState(today);
  const [filterEndDate, setFilterEndDate] = useState(today);
`;
trips = trips.replace(/const today = new Date\(\)\.toISOString\(\)\.split\('T'\)\[0\];/, stateInjection);

// 2. Change extract-trips uploadDate
trips = trips.replace(/date: t\.date \|\| today,/g, 'date: t.date || uploadDate,');

// 3. Add uploadDate UI
const uploadDateUI = `
          <div className="flex items-center gap-2 mr-2 border-r border-slate-300 pr-4">
            <label className="text-[10px] font-bold text-slate-500 uppercase">Ngày ảnh:</label>
            <input 
              type="date" 
              className="border border-slate-300 rounded p-1 text-xs outline-none" 
              value={uploadDate} 
              onChange={e => setUploadDate(e.target.value)} 
            />
          </div>
          <input 
`;
trips = trips.replace(/<input [\s\S]*?type="file"/, uploadDateUI + '<input type="file"');

// 4. Update filtering & grouping logic before the return statement
const filterLogic = `
  // --- Filtering Logic ---
  const getWeekRange = (dateStr: string) => {
    const d = new Date(dateStr);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const start = new Date(d.setDate(diff));
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return {
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0]
    };
  };

  const displayedTrips = trips.filter(t => {
    if (filterMode === 'all') return true;
    if (filterMode === 'day') return t.date === filterDateStr;
    if (filterMode === 'month') return t.date.substring(0, 7) === filterDateStr.substring(0, 7);
    if (filterMode === 'week') {
      const { start, end } = getWeekRange(filterDateStr);
      return t.date >= start && t.date <= end;
    }
    if (filterMode === 'range') return t.date >= filterStartDate && t.date <= filterEndDate;
    return true;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // --- Summary Calculations ---
  const driverStats: Record<string, { trips: number, bags: number, km: number }> = {};
  const helperStats: Record<string, { trips: number, bags: number, km: number }> = {};

  const groups: Record<string, Trip[]> = {};
  displayedTrips.forEach(t => {
    const key = \`\${t.date}_\${t.driver}_\${t.tripNumber}\`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(t);
  });

  for (const key in groups) {
    const groupTrips = groups[key];
    const driver = groupTrips[0].driver;
    
    if (!driverStats[driver]) driverStats[driver] = { trips: 0, bags: 0, km: 0 };
    driverStats[driver].trips += 1; // 1 physical trip
    
    const bagsInGroup = groupTrips.reduce((sum, t) => sum + Number(t.bags), 0);
    driverStats[driver].bags += bagsInGroup;
    
    const distances = groupTrips.map(t => {
      const c = customers.find(c => c.id === t.customerId);
      return c ? c.distanceKm : 0;
    }).sort((a, b) => b - a);
    
    let groupKm = 0;
    if (distances.length > 0) {
      groupKm = distances[0] * 2;
      for (let i = 1; i < distances.length; i++) groupKm += distances[i] * 0.4;
    }
    
    driverStats[driver].km += groupKm;

    const helperIdSet = new Set<string>();
    groupTrips.forEach(t => {
      if (t.helperIds) t.helperIds.forEach(id => helperIdSet.add(id));
      if (t.helperId) helperIdSet.add(t.helperId);
    });
    
    helperIdSet.forEach(hId => {
      const helper = helpers.find(h => h.id === hId);
      if (helper) {
        if (!helperStats[helper.name]) helperStats[helper.name] = { trips: 0, bags: 0, km: 0 };
        helperStats[helper.name].trips += 1;
        helperStats[helper.name].bags += bagsInGroup;
        helperStats[helper.name].km += groupKm;
      }
    });
  }

  return (
`;
trips = trips.replace(/return \(/, filterLogic);

// 5. Add Filter UI
const filterUI = `
      {/* --- Filter Section --- */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3 flex flex-wrap gap-4 items-end mb-4">
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Lọc xem theo</label>
          <select 
            className="border border-slate-300 rounded p-1.5 text-xs outline-none focus:border-indigo-500 bg-slate-50"
            value={filterMode}
            onChange={e => setFilterMode(e.target.value as any)}
          >
            <option value="all">Tất cả</option>
            <option value="day">Ngày</option>
            <option value="week">Tuần gãy</option>
            <option value="month">Tháng</option>
            <option value="range">Khoảng ngày</option>
          </select>
        </div>
        
        {(filterMode === 'day' || filterMode === 'week') && (
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chọn mốc thời gian</label>
            <input type="date" className="border border-slate-300 rounded p-1.5 text-xs outline-none" value={filterDateStr} onChange={e => setFilterDateStr(e.target.value)} />
          </div>
        )}

        {filterMode === 'month' && (
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chọn tháng</label>
            <input type="month" className="border border-slate-300 rounded p-1.5 text-xs outline-none" value={filterDateStr.substring(0,7)} onChange={e => setFilterDateStr(e.target.value + '-01')} />
          </div>
        )}

        {filterMode === 'range' && (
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
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden flex flex-col mb-4">
`;
trips = trips.replace(/<div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden flex flex-col">/, filterUI);

// 6. Update Table Headers & Cells
// Remove Tải trọng, Add Số KM
trips = trips.replace(
  /<th className="px-3 py-2 font-semibold text-slate-500 w-32 text-center">Tải trọng<\/th>/,
  '<th className="px-3 py-2 font-semibold text-slate-500 text-right w-20">Số KM</th>'
);

// We need to map over displayedTrips instead of trips
trips = trips.replace(/\{trips\.map\(t => \{/, '{displayedTrips.map(t => {');
trips = trips.replace(/\{trips\.length === 0/, '{displayedTrips.length === 0');

const rowOld = /<td className="px-3 py-2">\s*<div className="w-full bg-slate-200 rounded-full h-1.5 mt-1">\s*<div className=\{`h-1.5 rounded-full \$\{t.bags > 300 \? 'bg-red-500' : 'bg-emerald-500'\}`\} style=\{\{ width: `\$\{loadPercent\}%` \}\}><\/div>\s*<\/div>\s*<div className="text-\[9px\] text-slate-500 mt-0.5 text-center">\{Math.round\(loadPercent\)\}% \(Max 300\)<\/div>\s*<\/td>/;
const rowNew = '<td className="px-3 py-2 text-right font-mono font-bold text-indigo-600">{customer ? customer.distanceKm : 0}</td>';
trips = trips.replace(rowOld, rowNew);

// 7. Add Summary Tables A & B at the end
const summaryTables = `
      {/* --- Summary Tables --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        {/* Table A: Drivers */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-slate-50 px-3 py-2 border-b border-slate-200">
            <h3 className="font-bold text-sm text-slate-800">Phần A: Tổng kết Tài xế</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100">
                <tr>
                  <th className="px-3 py-2 font-semibold text-slate-500">Tài xế</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 text-right">Tổng chuyến</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 text-right">Tổng bao (Tấn)</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 text-right">Tổng KM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Object.entries(driverStats).map(([name, stats]) => (
                  <tr key={name} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-bold text-slate-800">{name}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700">{stats.trips}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700">
                      {stats.bags} <span className="text-slate-400 font-normal">({(stats.bags * 50 / 1000).toFixed(1)}T)</span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-indigo-600">{Math.round(stats.km)}</td>
                  </tr>
                ))}
                {Object.keys(driverStats).length === 0 && (
                  <tr><td colSpan={4} className="px-3 py-4 text-center text-slate-400 italic">Không có dữ liệu</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table B: Helpers */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-slate-50 px-3 py-2 border-b border-slate-200">
            <h3 className="font-bold text-sm text-slate-800">Phần B: Tổng kết Lơ xe</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100">
                <tr>
                  <th className="px-3 py-2 font-semibold text-slate-500">Lơ xe</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 text-right">Tổng chuyến</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 text-right">Tổng bao (Tấn)</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 text-right">Tổng KM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Object.entries(helperStats).map(([name, stats]) => (
                  <tr key={name} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-bold text-slate-800">{name}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700">{stats.trips}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700">
                      {stats.bags} <span className="text-slate-400 font-normal">({(stats.bags * 50 / 1000).toFixed(1)}T)</span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-indigo-600">{Math.round(stats.km)}</td>
                  </tr>
                ))}
                {Object.keys(helperStats).length === 0 && (
                  <tr><td colSpan={4} className="px-3 py-4 text-center text-slate-400 italic">Không có dữ liệu</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
`;
trips = trips.replace(/<\/div>\s*<\/div>\s*<\/div>\s*\);\s*\}\s*$/m, '      </div>\n' + summaryTables + '\n}');

fs.writeFileSync('src/pages/Trips.tsx', trips);
