const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

content = content.replace(/!confirm\(/g, '!window.confirm(');

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Fixed confirm to window.confirm');
