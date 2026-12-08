const fs = require('fs');
let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

content = content.replaceAll(
  '<h2 className="font-bold text-sm text-slate-700 uppercase">', 
  '<h2 className="font-extrabold text-sm text-transparent bg-clip-text bg-gradient-to-r from-indigo-700 to-violet-600 uppercase tracking-wide">'
);

fs.writeFileSync('src/pages/Dashboard.tsx', content);
