const fs = require('fs');

let content = fs.readFileSync('src/types.ts', 'utf8');

// add warehouse to Trip
content = content.replace(
  'note?: string;',
  'note?: string;\n  warehouse?: string;'
);

fs.writeFileSync('src/types.ts', content);
console.log('src/types.ts updated');
