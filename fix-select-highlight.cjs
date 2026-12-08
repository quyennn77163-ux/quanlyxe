const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const formatOptionCode = `
  const formatOptionLabel = ({ label }: any, { inputValue }: any) => {
    if (!inputValue) return label;
    const matchStart = label.toLowerCase().indexOf(inputValue.toLowerCase());
    if (matchStart === -1) return label;
    
    const before = label.substring(0, matchStart);
    const match = label.substring(matchStart, matchStart + inputValue.length);
    const after = label.substring(matchStart + inputValue.length);
    
    return (
      <span>
        {before}
        <span className="bg-yellow-200 font-bold text-yellow-900">{match}</span>
        {after}
      </span>
    );
  };
`;

code = code.replace('  const [editTrip, setEditTrip] = useState<Partial<Trip>>({});', '  const [editTrip, setEditTrip] = useState<Partial<Trip>>({});\n' + formatOptionCode);

code = code.replace(/<Select\s+required\s+options=\{customers\.map\(c => \(\{ value: c\.id, label: c\.name \}\)\)\}/, `<Select\n                required\n                formatOptionLabel={formatOptionLabel}\n                options={customers.map(c => ({ value: c.id, label: c.name }))}`);

code = code.replace(/<Select\n                           options=\{customers\.map\(c => \(\{ value: c\.id, label: c\.name \}\)\)\}/, `<Select\n                           formatOptionLabel={formatOptionLabel}\n                           options={customers.map(c => ({ value: c.id, label: c.name }))}`);

// Also fix colors for tags
code = code.replace('bg-primary-50 text-primary-700 font-bold border border-primary-200">C1: Chính</span>', 'bg-blue-100 text-blue-700 font-bold border border-blue-200">C1: Chính</span>');
code = code.replace('bg-teal-50 text-teal-700 font-bold border border-primary-200">C2: Chuyến 2</span>', 'bg-emerald-100 text-emerald-700 font-bold border border-emerald-200">C2: Chuyến 2</span>');
code = code.replace('bg-cyan-50 text-cyan-700 font-bold border border-primary-200">C3: Chuyến 3</span>', 'bg-amber-100 text-amber-700 font-bold border border-amber-200">C3: Chuyến 3</span>');
code = code.replace('bg-sky-50 text-sky-700 font-bold border border-primary-200">C4: Chuyến 4</span>', 'bg-purple-100 text-purple-700 font-bold border border-purple-200">C4: Chuyến 4+</span>');

code = code.replace(/t\.tripNumber === 1 \? 'bg-primary-50 text-primary-700' : t\.tripNumber === 2 \? 'bg-teal-50 text-teal-700' : t\.tripNumber === 3 \? 'bg-cyan-50 text-cyan-700' : t\.tripNumber === 4 \? 'bg-sky-50 text-sky-700'/g, 
  "t.tripNumber === 1 ? 'bg-blue-100 text-blue-700 border-blue-200' : t.tripNumber === 2 ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : t.tripNumber === 3 ? 'bg-amber-100 text-amber-700 border-amber-200' : t.tripNumber >= 4 ? 'bg-purple-100 text-purple-700 border-purple-200'");

// Update rowClass
code = code.replace("const rowClass = t.tripNumber === 1 ? 'hover:bg-primary-50' : t.tripNumber === 2 ? 'hover:bg-teal-50 bg-teal-50/30' : t.tripNumber === 3 ? 'hover:bg-cyan-50 bg-cyan-50/30' : t.tripNumber === 4 ? 'hover:bg-sky-50 bg-sky-50/30' : 'hover:bg-slate-50 bg-slate-50/30';",
"const rowClass = t.tripNumber === 1 ? 'hover:bg-blue-50/30' : t.tripNumber === 2 ? 'hover:bg-emerald-50 bg-emerald-50/20' : t.tripNumber === 3 ? 'hover:bg-amber-50 bg-amber-50/20' : t.tripNumber >= 4 ? 'hover:bg-purple-50 bg-purple-50/20' : 'hover:bg-slate-50 bg-slate-50/30';");


fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('done select highlight');
