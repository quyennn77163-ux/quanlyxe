const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

content = content.replace(
  `<span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-bold border border-blue-200">C1: Chính</span>`,
  `<span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">C1: Chính</span>`
);
content = content.replace(
  `<span className="px-2 py-0.5 rounded bg-orange-100 text-orange-700 font-bold border border-orange-200">C2: Chuyến 2</span>`,
  `<span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 font-bold border border-emerald-200">C2: Chuyến 2</span>`
);
content = content.replace(
  `<span className="px-2 py-0.5 rounded bg-purple-100 text-purple-700 font-bold border border-purple-200">C3: Chuyến 3</span>`,
  `<span className="px-2 py-0.5 rounded bg-cyan-50 text-cyan-700 font-bold border border-emerald-200">C3: Chuyến 3</span>`
);
content = content.replace(
  `<span className="px-2 py-0.5 rounded bg-pink-100 text-pink-700 font-bold border border-pink-200">C4: Chuyến 4</span>`,
  `<span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 font-bold border border-emerald-200">C4: Chuyến 4</span>`
);

const oldRowClass = `const rowClass = t.tripNumber === 1 ? 'hover:bg-blue-50' : t.tripNumber === 2 ? 'hover:bg-orange-50 bg-orange-50/10' : t.tripNumber === 3 ? 'hover:bg-purple-50 bg-purple-50/10' : t.tripNumber === 4 ? 'hover:bg-pink-50 bg-pink-50/10' : 'hover:bg-slate-50 bg-slate-50/10';`;
const newRowClass = `const rowClass = t.tripNumber === 1 ? 'hover:bg-emerald-50' : t.tripNumber === 2 ? 'hover:bg-teal-50 bg-teal-50/30' : t.tripNumber === 3 ? 'hover:bg-cyan-50 bg-cyan-50/30' : t.tripNumber === 4 ? 'hover:bg-sky-50 bg-sky-50/30' : 'hover:bg-slate-50 bg-slate-50/30';`;
content = content.replace(oldRowClass, newRowClass);

const oldBadge = `<span className={\`px-1.5 py-0.5 rounded text-[10px] font-bold border \${t.tripNumber === 1 ? 'bg-blue-100 text-blue-700 border-blue-200' : t.tripNumber === 2 ? 'bg-orange-100 text-orange-700 border-orange-200' : t.tripNumber === 3 ? 'bg-purple-100 text-purple-700 border-purple-200' : t.tripNumber === 4 ? 'bg-pink-100 text-pink-700 border-pink-200' : 'bg-slate-100 text-slate-600 border-slate-200'}\`}>`;
const newBadge = `<span className={\`px-1.5 py-0.5 rounded text-[10px] font-bold border border-emerald-200 \${t.tripNumber === 1 ? 'bg-emerald-50 text-emerald-700' : t.tripNumber === 2 ? 'bg-teal-50 text-teal-700' : t.tripNumber === 3 ? 'bg-cyan-50 text-cyan-700' : t.tripNumber === 4 ? 'bg-sky-50 text-sky-700' : 'bg-slate-50 text-slate-600'}\`}>`;
content = content.replace(oldBadge, newBadge);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log("Colors updated!");
