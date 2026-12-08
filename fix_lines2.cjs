const fs = require('fs');
let lines = fs.readFileSync('src/pages/Customers.tsx', 'utf8').split('\n');

let startIndex = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('{c.code ||')) {
    startIndex = i;
    break;
  }
}

if (startIndex !== -1) {
  lines[startIndex] = '                <td className="px-3 py-2 font-mono font-bold text-slate-600">{c.code || \'-\'}</td>';
  lines[startIndex + 1] = '                <td className="px-3 py-2 font-bold text-slate-800">{c.name}</td>';
  lines[startIndex + 2] = '                {showAddress && (';
  lines[startIndex + 3] = '                  <td className="px-3 py-2 text-slate-600">';
  
  // if there's an extra line inserted by mistake, remove it
  if (lines[startIndex + 4].includes('{c.address ? (')) {
    // it's fine
  } else if (lines[startIndex + 5].includes('{c.address ? (')) {
    lines.splice(startIndex + 4, 1);
  }
}

fs.writeFileSync('src/pages/Customers.tsx', lines.join('\n'));
