const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

content = content.replace(
  `    const customersStr = req.body.customers || "[]";`,
  `    const customersStr = req.body.customers || "[]";
    const targetDate = req.body.targetDate || new Date().toISOString().split('T')[0];`
);

const oldPromptRule = `For each trip, include: date (YYYY-MM-DD), driver (string), tripNumber (integer, 1 for C1, 2 for C2, etc. If missing, default to 1), bags (integer, number of bags), customerName (string), customerId (string - match carefully from the list below based on abbreviations or short names), distanceKm (integer), warehouse (string, extract the warehouse from the first column if present. e.g. A, B, C. If multiple letters like AC, standardize it to "A C", for ABC standardize to "A B C", for A standardize to "A", etc).`;

const newPromptRule = `For each trip, include: date (MUST BE EXACTLY "\${targetDate}"), driver (string), tripNumber (integer, 1 for C1, 2 for C2, etc. If missing, default to 1), bags (integer, number of bags), customerName (string), customerId (string - match carefully from the list below based on abbreviations or short names), distanceKm (integer), warehouse (string, extract the warehouse from the first column if present. e.g. A, B, C. If multiple letters like AC, standardize it to "A C", for ABC standardize to "A B C", for A standardize to "A", etc).`;

content = content.replace(oldPromptRule, newPromptRule);

fs.writeFileSync('server.ts', content);
console.log('Fixed server.ts to use targetDate');
