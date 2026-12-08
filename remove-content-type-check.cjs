const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

code = code.replace(
  'const contentType = response.headers.get("content-type");\n      if (!contentType || contentType.indexOf("application/json") === -1) {\n        const text = await response.text(); throw new Error("API returned non-JSON response. Status: " + response.status + ", Content: " + text.substring(0, 150));\n      }',
  ''
);
code = code.replace(
  'const contentType = response.headers.get("content-type");\n      if (!contentType || contentType.indexOf("application/json") === -1) {\n        const text = await response.text(); throw new Error("API returned non-JSON response. Status: " + response.status + ", Content: " + text.substring(0, 150));\n      }',
  ''
);

fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('removed content type check');
