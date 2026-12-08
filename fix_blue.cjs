const fs = require('fs');

const files = [
  'src/pages/Dashboard.tsx',
  'src/pages/Trips.tsx',
  'src/pages/Customers.tsx',
  'src/pages/DriverStats.tsx'
];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/blue/g, 'emerald');
  content = content.replace(/orange/g, 'teal');
  content = content.replace(/purple/g, 'cyan');
  content = content.replace(/pink/g, 'sky');
  fs.writeFileSync(file, content);
});
console.log("Colors updated across pages!");
