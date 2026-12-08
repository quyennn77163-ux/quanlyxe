const fs = require('fs');

let dashboard = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');
dashboard = dashboard.replace(
  /if \(\!response\.ok\) throw new Error\('Failed to fetch AI advice'\);/g,
  `if (!response.ok) {
     let errStr = \`Failed to fetch AI advice (Status: \${response.status})\`;
     try { const errData = await response.json(); errStr += " " + (errData.details || errData.error || ""); } catch(e) {}
     throw new Error(errStr);
  }`
);
fs.writeFileSync('src/pages/Dashboard.tsx', dashboard);

let ai = fs.readFileSync('src/pages/AIAnalysis.tsx', 'utf8');
ai = ai.replace(
  /if \(\!response\.ok\) \{ const txt = await response\.text\(\); throw new Error\(`API Error: \$\{response\.status\} \$\{txt\}`\); \}/g,
  `if (!response.ok) {
     let errStr = \`API Error: \${response.status}\`;
     try { const errData = await response.json(); errStr += " " + (errData.details || errData.error || ""); } catch(e) {}
     throw new Error(errStr);
  }`
);
fs.writeFileSync('src/pages/AIAnalysis.tsx', ai);

console.log("Patched other fetches");
