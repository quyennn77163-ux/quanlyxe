const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// The column header for actions is empty, let's find it.
// <th className="px-3 py-2 text-right"></th>
content = content.replace(
  '<th className="px-3 py-2 text-right"></th>',
  '<th className="px-3 py-2 text-right print:hidden"></th>'
);

// The td for actions
// <td className="px-3 py-2 text-right">
//   <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
content = content.replace(
  '<td className="px-3 py-2 text-right">',
  '<td className="px-3 py-2 text-right print:hidden">'
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Trips table actions hidden on print');
