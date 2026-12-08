const fs = require('fs');

function patchFile(file) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(
    /throw new Error\("API returned non-JSON response"\);/g,
    'const txt = await response.text(); throw new Error(`API returned non-JSON response. Status: ${response.status}. Content-Type: ${contentType}. Body: ${txt.substring(0, 100)}`);'
  );
  fs.writeFileSync(file, content);
}

patchFile('src/pages/Trips.tsx');
console.log('patched');
