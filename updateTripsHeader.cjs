const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

content = content.replace(
  '<th className="px-3 py-2 font-semibold text-slate-500">Khách hàng</th>',
  '<th className="px-3 py-2 font-semibold text-slate-500">Khách hàng</th>\n                <th className="px-3 py-2 font-semibold text-slate-500 w-16">Kho</th>'
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Trips header updated');
