const fs = require('fs');
let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

const oldTotal = `<p className="text-xl font-mono font-bold text-slate-800">{totalBagsToday}</p>`;
const newTotal = `<p className="text-xl font-mono font-bold text-slate-800">{totalBagsToday} <span className="text-sm text-slate-500 font-normal">({totalBagsToday * 25}kg)</span></p>`;

content = content.replace(oldTotal, newTotal);
fs.writeFileSync('src/pages/Dashboard.tsx', content);
