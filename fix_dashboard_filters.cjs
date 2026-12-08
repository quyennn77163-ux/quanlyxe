const fs = require('fs');
let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

const filterVars = `
  const [filterMode, setFilterMode] = useState<'day' | 'week' | 'month' | 'year' | 'range' | 'all'>('week');
  const [filterDateStr, setFilterDateStr] = useState(today);
  const [filterStartDate, setFilterStartDate] = useState(today);
  const [filterEndDate, setFilterEndDate] = useState(today);

  // New filters
  const [filterDriver, setFilterDriver] = useState<string>('all');
  const [filterHelper, setFilterHelper] = useState<string>('all');
  const [filterTripNumber, setFilterTripNumber] = useState<string>('all');
  const [minBags, setMinBags] = useState<string>('');
  const [maxBags, setMaxBags] = useState<string>('');
  const [minKm, setMinKm] = useState<string>('');
  const [maxKm, setMaxKm] = useState<string>('');
`;

content = content.replace(/  const \[filterMode.*?setFilterEndDate\(today\);/s, filterVars);

const tripFilterLogic = `
  // Filter trips for AI
  const filteredTrips = trips.filter(t => {
    // Time filter
    if (filterMode === 'day' && t.date !== filterDateStr) return false;
    if (filterMode === 'month' && t.date.substring(0, 7) !== filterDateStr.substring(0, 7)) return false;
    if (filterMode === 'year' && t.date.substring(0, 4) !== filterDateStr.substring(0, 4)) return false;
    if (filterMode === 'week') {
      const { start, end } = getWeekRange(filterDateStr);
      if (t.date < start || t.date > end) return false;
    }
    if (filterMode === 'range' && (t.date < filterStartDate || t.date > filterEndDate)) return false;

    // Advanced filters
    if (filterDriver !== 'all' && t.driver !== filterDriver) return false;
    if (filterTripNumber !== 'all' && t.tripNumber.toString() !== filterTripNumber) return false;
    if (filterHelper !== 'all') {
      if (!t.helperIds?.includes(filterHelper) && t.helperId !== filterHelper) return false;
    }

    if (minBags && t.bags < Number(minBags)) return false;
    if (maxBags && t.bags > Number(maxBags)) return false;

    const customer = customers.find(c => c.id === t.customerId);
    const tripKm = customer ? customer.distanceKm * 2 : 0;
    
    if (minKm && tripKm < Number(minKm)) return false;
    if (maxKm && tripKm > Number(maxKm)) return false;

    return true;
  });
`;

content = content.replace(/  \/\/ Filter trips for AI[\s\S]*?return true;\n  \}\);\n/m, tripFilterLogic);

const advancedFilterUI = `
        <div className="p-4 bg-slate-50 border-t border-indigo-100 flex flex-col gap-3">
          <p className="text-[10px] font-bold text-slate-500 uppercase">Bộ lọc nâng cao</p>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tài xế</label>
              <select className="w-full border border-slate-300 rounded p-1.5 text-xs outline-none bg-white" value={filterDriver} onChange={e => setFilterDriver(e.target.value)}>
                <option value="all">Tất cả</option>
                {Array.from(new Set(trips.map(t => t.driver))).filter(Boolean).map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mã chuyến</label>
              <select className="w-full border border-slate-300 rounded p-1.5 text-xs outline-none bg-white" value={filterTripNumber} onChange={e => setFilterTripNumber(e.target.value)}>
                <option value="all">Tất cả</option>
                <option value="1">Lần 1</option>
                <option value="2">Lần 2</option>
                <option value="3">Lần 3</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Lơ xe</label>
              <select className="w-full border border-slate-300 rounded p-1.5 text-xs outline-none bg-white" value={filterHelper} onChange={e => setFilterHelper(e.target.value)}>
                <option value="all">Tất cả</option>
                {Array.from(new Set(trips.flatMap(t => t.helperIds || [t.helperId]))).filter(Boolean).map(h => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Khoảng Số Bao</label>
              <div className="flex items-center gap-1">
                <input type="number" placeholder="Ít nhất" className="w-full border border-slate-300 rounded p-1.5 text-xs outline-none bg-white" value={minBags} onChange={e => setMinBags(e.target.value)} />
                <span className="text-slate-400">-</span>
                <input type="number" placeholder="Nhiều nhất" className="w-full border border-slate-300 rounded p-1.5 text-xs outline-none bg-white" value={maxBags} onChange={e => setMaxBags(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Khoảng Số KM</label>
              <div className="flex items-center gap-1">
                <input type="number" placeholder="Ít nhất" className="w-full border border-slate-300 rounded p-1.5 text-xs outline-none bg-white" value={minKm} onChange={e => setMinKm(e.target.value)} />
                <span className="text-slate-400">-</span>
                <input type="number" placeholder="Nhiều nhất" className="w-full border border-slate-300 rounded p-1.5 text-xs outline-none bg-white" value={maxKm} onChange={e => setMaxKm(e.target.value)} />
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">`;

content = content.replace(/          \}\)\}\n        <\/div>\n      <\/div>\n      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">/, advancedFilterUI);

// Now update the chart Data in Dashboard
const chartDataReplace = `
  const chartData = Object.values(driverStats).sort((a, b) => b.bags - a.bags).map(s => ({
    ...s,
    tons: (s.bags * 25) / 1000
  }));
`;

content = content.replace(/  const chartData = Object\.values\(driverStats\)\.sort\(\(a, b\) => b\.bags - a\.bags\);/, chartDataReplace);

const barChartReplace = `
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="driver" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '4px', fontSize: '12px', border: '1px solid #e2e8f0' }}
                  cursor={{ fill: '#f1f5f9' }}
                />
                <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                <Bar yAxisId="left" dataKey="bags" name="Tổng Số Bao" fill="#6366f1" radius={[2, 2, 0, 0]} barSize={16} />
                <Bar yAxisId="left" dataKey="tons" name="Tổng Số Tấn" fill="#f59e0b" radius={[2, 2, 0, 0]} barSize={16} />
                <Bar yAxisId="right" dataKey="trips" name="Số Chuyến" fill="#10b981" radius={[2, 2, 0, 0]} barSize={16} />
              </BarChart>
`;

content = content.replace(/              <BarChart data=\{chartData\} margin=\{\{ top: 10, right: 10, left: -20, bottom: 0 \}\}>[\s\S]*?<\/BarChart>/, barChartReplace);

// Also update the last 7 days chart to include tons
const last7DaysReplace = `
  const last7DaysData = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const dayLabel = d.toLocaleDateString('vi-VN', { weekday: 'short' });
    const dayTrips = trips.filter(t => t.date === dateStr);
    const bags = dayTrips.reduce((sum, t) => sum + t.bags, 0);
    return { name: dayLabel, date: dateStr, bags, tons: (bags * 25) / 1000 };
  });
`;

content = content.replace(/  const last7DaysData = Array\.from\(\{ length: 7 \}\)\.map\(\(_, i\) => \{[\s\S]*?  \}\);/, last7DaysReplace);

const last7DaysChartReplace = `
              <BarChart data={last7DaysData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '4px', fontSize: '12px', border: '1px solid #e2e8f0' }}
                  cursor={{ fill: '#f1f5f9' }}
                />
                <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                <Bar dataKey="bags" name="Số Bao/Ngày" fill="#f43f5e" radius={[2, 2, 0, 0]} barSize={16} />
                <Bar dataKey="tons" name="Số Tấn/Ngày" fill="#f59e0b" radius={[2, 2, 0, 0]} barSize={16} />
              </BarChart>
`;
content = content.replace(/              <BarChart data=\{last7DaysData\} margin=\{\{ top: 10, right: 10, left: -20, bottom: 0 \}\}>[\s\S]*?<\/BarChart>/, last7DaysChartReplace);

fs.writeFileSync('src/pages/Dashboard.tsx', content);
