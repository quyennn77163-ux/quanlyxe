const fs = require('fs');
let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

const oldBags = `<td className="px-3 py-2 text-right font-mono">{stats.bags}</td>`;
const newBags = `<td className="px-3 py-2 text-right font-mono">{stats.bags} <span className="text-slate-500 font-normal text-[10px]">({stats.bags * 25}kg)</span></td>`;

content = content.replace(oldBags, newBags);

fs.writeFileSync('src/pages/Dashboard.tsx', content);
