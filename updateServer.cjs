const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf8');

content = content.replace(
  'For each trip, include: date (YYYY-MM-DD), driver (string), tripNumber (integer, 1 for C1, 2 for C2, etc.), bags (integer, number of bags), customerName (string), customerId (string - match carefully from the list below based on abbreviations or short names), distanceKm (integer).',
  'For each trip, include: date (YYYY-MM-DD), driver (string), tripNumber (integer, 1 for C1, 2 for C2, etc.), bags (integer, number of bags), customerName (string), customerId (string - match carefully from the list below based on abbreviations or short names), distanceKm (integer), warehouse (string, extract the warehouse from the first column if present. e.g. A, B, C. If multiple letters like AC, standardize it to "A C", for ABC standardize to "A B C", for A standardize to "A", etc).'
);

fs.writeFileSync('server.ts', content);
console.log('server.ts updated');
