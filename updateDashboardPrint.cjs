const fs = require('fs');

let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

// Hide filter chips
content = content.replace(
  '<div className="flex flex-wrap gap-2 mb-2">',
  '<div className="flex flex-wrap gap-2 mb-2 print:hidden">'
);

// Hide filter bar
content = content.replace(
  '<div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3 flex flex-wrap gap-4 items-end mb-4">',
  '<div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3 flex flex-wrap gap-4 items-end mb-4 print:hidden">'
);

fs.writeFileSync('src/pages/Dashboard.tsx', content);
console.log('Dashboard print hidden updated');
