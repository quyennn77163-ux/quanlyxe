const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf8');

content = content.replace(
  '                        distanceKm: { type: Type.INTEGER },\n                      },\n                      required: ["date", "driver", "tripNumber", "bags", "customerName", "customerId", "distanceKm"]',
  '                        distanceKm: { type: Type.INTEGER },\n                        warehouse: { type: Type.STRING },\n                      },\n                      required: ["date", "driver", "tripNumber", "bags", "customerName", "customerId", "distanceKm", "warehouse"]'
);

fs.writeFileSync('server.ts', content);
console.log('Schema updated');
