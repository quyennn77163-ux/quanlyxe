const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// 1. Hide buttons at the top right
content = content.replace(
  '<div className="flex gap-2">',
  '<div className="flex gap-2 print:hidden">'
);

// 2. Hide filter chips "Hôm nay, Tuần này..."
content = content.replace(
  '<div className="flex flex-wrap gap-2 mb-2">',
  '<div className="flex flex-wrap gap-2 mb-2 print:hidden">'
);

// 3. Hide filter bar
content = content.replace(
  '<div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3 flex flex-wrap gap-4 items-end mb-4">',
  '<div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3 flex flex-wrap gap-4 items-end mb-4 print:hidden">'
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Trips print hidden updated');
