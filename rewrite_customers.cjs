const fs = require('fs');

let content = fs.readFileSync('current_customers.tsx', 'utf8');

// 1. Add icons to imports
content = content.replace(
  "import { MapPin, Plus, Trash2, Upload, FileSpreadsheet, Loader2 } from 'lucide-react';",
  "import { MapPin, Plus, Trash2, Upload, FileSpreadsheet, Loader2, Search, Eye, EyeOff, ArrowUpDown, Filter } from 'lucide-react';"
);

// 2. Add states
content = content.replace(
  "const [isAdding, setIsAdding] = useState(false);",
  "const [isAdding, setIsAdding] = useState(false);\n  const [showAddress, setShowAddress] = useState(true);\n  const [searchTerm, setSearchTerm] = useState('');\n  const [sortDistance, setSortDistance] = useState<'none' | 'asc' | 'desc'>('none');\n  const [filterDistance, setFilterDistance] = useState('');"
);

// 3. Update newCustomer state
content = content.replace(
  "const [newCustomer, setNewCustomer] = useState({ name: '', address: '', distanceKm: '' });",
  "const [newCustomer, setNewCustomer] = useState({ code: '', name: '', address: '', distanceKm: '' });"
);

// 4. Update handleAdd
content = content.replace(
  /id: crypto\.randomUUID\(\),\s*name: newCustomer\.name,\s*address: newCustomer\.address,\s*distanceKm: Number\(newCustomer\.distanceKm\) \|\| 0/,
  `id: crypto.randomUUID(),\n        code: newCustomer.code || \`KH\${Math.floor(Math.random() * 10000)}\`,\n        name: newCustomer.name,\n        address: newCustomer.address,\n        distanceKm: Number(newCustomer.distanceKm) || 0`
);
content = content.replace(
  "setNewCustomer({ name: '', address: '', distanceKm: '' });",
  "setNewCustomer({ code: '', name: '', address: '', distanceKm: '' });"
);

// 5. Update displayedCustomers logic before return (
const logic = `
  const displayedCustomers = customers
    .filter(c => {
      const matchSearch = (c.name.toLowerCase() + ' ' + (c.code || '').toLowerCase()).includes(searchTerm.toLowerCase());
      const matchDist = filterDistance === '' || c.distanceKm.toString() === filterDistance;
      return matchSearch && matchDist;
    })
    .sort((a, b) => {
      if (sortDistance === 'asc') return a.distanceKm - b.distanceKm;
      if (sortDistance === 'desc') return b.distanceKm - a.distanceKm;
      return 0;
    });

  return (
`;
content = content.replace("return (", logic);

// 6. Update add form
const addFormGrid = `<div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mã KH (Tuỳ chọn)</label>
              <input 
                type="text" 
                className="w-full border border-slate-300 rounded p-1.5 text-xs focus:border-indigo-500 outline-none"
                value={newCustomer.code}
                onChange={e => setNewCustomer({...newCustomer, code: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tên khách hàng</label>`;
content = content.replace(/<div className="grid grid-cols-1 md:grid-cols-3 gap-3">\s*<div>\s*<label className="block text-\[10px\] font-bold text-slate-500 uppercase mb-1">Tên khách hàng<\/label>/, addFormGrid);

// 7. Add filter UI before table
const filterUI = `
      {/* Search and Filters */}
      <div className="bg-white p-3 rounded-lg shadow-sm border border-slate-200 mb-4 flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tìm kiếm KH (Tên, Mã)</label>
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Nhập tên hoặc mã..." 
              className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded text-xs focus:border-indigo-500 outline-none"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Khoảng cách (KM)</label>
          <div className="relative">
            <Filter size={14} className="absolute left-2.5 top-2 text-slate-400" />
            <input 
              type="number" 
              placeholder="Chính xác..." 
              className="w-32 pl-8 pr-3 py-1.5 border border-slate-300 rounded text-xs focus:border-indigo-500 outline-none"
              value={filterDistance}
              onChange={e => setFilterDistance(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Sắp xếp KM</label>
          <button 
            onClick={() => setSortDistance(prev => prev === 'none' ? 'asc' : prev === 'asc' ? 'desc' : 'none')}
            className="px-3 py-1.5 border border-slate-300 rounded text-xs font-bold flex items-center gap-2 hover:bg-slate-50 bg-white"
          >
            <ArrowUpDown size={14} />
            {sortDistance === 'none' ? 'Mặc định' : sortDistance === 'asc' ? 'Gần nhất' : 'Xa nhất'}
          </button>
        </div>
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Địa chỉ</label>
          <button 
            onClick={() => setShowAddress(!showAddress)}
            className="px-3 py-1.5 border border-slate-300 rounded text-xs font-bold flex items-center gap-2 hover:bg-slate-50 bg-white"
          >
            {showAddress ? <EyeOff size={14} /> : <Eye size={14} />}
            {showAddress ? 'Ẩn địa chỉ' : 'Hiện địa chỉ'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
`;
content = content.replace(/<div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">/, filterUI);

// 8. Update table
const thead = `<thead className="bg-slate-100 border-b border-slate-200">
            <tr>
              <th className="px-3 py-2 font-semibold text-slate-500 uppercase w-24">Mã KH</th>
              <th className="px-3 py-2 font-semibold text-slate-500 uppercase">Khách hàng</th>
              {showAddress && <th className="px-3 py-2 font-semibold text-slate-500 uppercase">Địa chỉ</th>}
              <th className="px-3 py-2 font-semibold text-slate-500 uppercase w-32">Khoảng cách</th>
              <th className="px-3 py-2 font-semibold text-slate-500 uppercase text-right w-16"></th>
            </tr>
          </thead>`;
content = content.replace(/<thead className="bg-slate-100 border-b border-slate-200">[\s\S]*?<\/thead>/, thead);

const oldTbody = `<tbody className="divide-y divide-slate-100">
            {customers.map(c => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-3 py-2 font-bold text-slate-800">{c.name}</td>
                <td className="px-3 py-2 text-slate-600">
                  <div className="flex items-center gap-1 text-slate-500">
                    <MapPin size={12} />
                    {c.address || '-'}
                  </div>
                </td>
                <td className="px-3 py-2 font-mono text-slate-700">{c.distanceKm} km</td>
                <td className="px-3 py-2 text-right">
                  <button 
                    onClick={() => handleRemove(c.id)}
                    className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-slate-400 italic">
                  Chưa có dữ liệu khách hàng.
                </td>
              </tr>
            )}
          </tbody>`;

const newTbody = `<tbody className="divide-y divide-slate-100">
            {displayedCustomers.map(c => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-3 py-2 font-mono font-bold text-slate-600">{c.code || '-'}</td>
                <td className="px-3 py-2 font-bold text-slate-800">{c.name}</td>
                {showAddress && (
                  <td className="px-3 py-2 text-slate-600">
                    {c.address ? (
                      <a 
                        href={\`https://www.google.com/maps/dir/?api=1&origin=\${encodeURIComponent(baseAddress)}&destination=\${encodeURIComponent(c.address)}\`} 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center gap-1 text-slate-500 hover:text-indigo-600 hover:underline transition-colors w-fit"
                        title="Xem đường đi trên Google Maps"
                      >
                        <MapPin size={12} className="flex-shrink-0" />
                        <span className="truncate max-w-[200px] sm:max-w-xs">{c.address}</span>
                      </a>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                )}
                <td className="px-3 py-2 font-mono text-slate-700">{c.distanceKm} km</td>
                <td className="px-3 py-2 text-right">
                  <button 
                    onClick={() => handleRemove(c.id)}
                    className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {displayedCustomers.length === 0 && (
              <tr>
                <td colSpan={showAddress ? 5 : 4} className="px-3 py-8 text-center text-slate-400 italic">
                  Không tìm thấy khách hàng.
                </td>
              </tr>
            )}
          </tbody>`;

content = content.replace(oldTbody, newTbody);

fs.writeFileSync('src/pages/Customers.tsx', content);
