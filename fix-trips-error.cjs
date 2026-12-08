const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

code = code.replace(
  'throw new Error("API returned non-JSON response");',
  'const text = await response.text(); throw new Error("API returned non-JSON response. Status: " + response.status + ", Content: " + text.substring(0, 150));'
);
code = code.replace(
  'throw new Error("API returned non-JSON response");',
  'const text = await response.text(); throw new Error("API returned non-JSON response. Status: " + response.status + ", Content: " + text.substring(0, 150));'
);

fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('patched error handler');
