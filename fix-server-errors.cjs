const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Fix models
code = code.replace(
  'const modelsToTry = ["gemini-3.7-flash", "gemini-3.5-flash", "gemini-3.6-flash"];',
  'const modelsToTry = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];'
);

// Fix slice issue in dispatch-suggestion
code = code.replace(
  'const recentTrips = trips.slice(0, 300);',
  'const recentTrips = (trips || []).slice(0, 300);'
);
code = code.replace(
  'const someCustomers = customers.slice(0, 300);',
  'const someCustomers = (customers || []).slice(0, 300);'
);

// Fix slice issue in analyze-trends
code = code.replace(
  '${JSON.stringify(trips.slice(0, 100).map((t: any) => ({ date: t.date, driver: t.driver, bags: t.bags, helperIds: t.helperIds })))}',
  '${JSON.stringify((trips || []).slice(0, 100).map((t: any) => ({ date: t.date, driver: t.driver, bags: t.bags, helperIds: t.helperIds })))}'
);
code = code.replace(
  '${JSON.stringify(helpers.map((h: any) => ({ name: h.name, isBackup: h.isBackup })))}',
  '${JSON.stringify((helpers || []).map((h: any) => ({ name: h.name, isBackup: h.isBackup })))}'
);

fs.writeFileSync('server.ts', code);
console.log('patched server.ts');
