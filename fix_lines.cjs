const fs = require('fs');
let lines = fs.readFileSync('src/pages/Customers.tsx', 'utf8').split('\n');

for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('c.name') && lines[i].includes('showAddress')) {
    lines[i] = '                <td className="px-3 py-2 font-bold text-slate-800">{c.name}</td>';
    lines.splice(i + 1, 0, '                {showAddress && (');
    break;
  }
}
fs.writeFileSync('src/pages/Customers.tsx', lines.join('\n'));
