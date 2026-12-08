const fs = require('fs');
let content = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

content = content.replace(/<td className="px-3 py-2 font-bold text-slate-800">\{c\.name\}<\/td>.*\{showAddress (.*?)\(\n/g, '<td className="px-3 py-2 font-bold text-slate-800">{c.name}</td>\\n                {showAddress && (\\n');

// Try a more robust regex if the above didn't match perfectly, let's just use string replacement on what's actually there
