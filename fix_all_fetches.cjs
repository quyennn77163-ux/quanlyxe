const fs = require('fs');

function patchFile(file) {
  let content = fs.readFileSync(file, 'utf8');
  
  // Replace Trips.tsx error handling
  content = content.replace(
    /if \(\!response\.ok\) \{ const text = await response\.text\(\); throw new Error\(`API Error: \$\{response\.status\} \$\{text\}`\); \} const contentType = response\.headers\.get\("content-type"\); if \(\!contentType \|\| contentType\.indexOf\("application\/json"\) === -1\) \{ const txt = await response\.text\(\); throw new Error\(`API returned non-JSON response. Status: \$\{response\.status\}. Content-Type: \$\{contentType\}. Body: \$\{txt\.substring\(0, 100\)\}`\); \} const data = await response\.json\(\);/g,
    `if (!response.ok) {
        let errStr = \`API Error: \${response.status}\`;
        try {
          const errData = await response.json();
          errStr += " " + (errData.details || errData.error || "");
        } catch(e) {
          errStr += " " + await response.text();
        }
        throw new Error(errStr);
      }
      const contentType = response.headers.get("content-type");
      if (!contentType || contentType.indexOf("application/json") === -1) {
        throw new Error("API returned non-JSON response");
      }
      const data = await response.json();`
  );
  
  fs.writeFileSync(file, content);
}

patchFile('src/pages/Trips.tsx');

// Now for Customers.tsx
let cust = fs.readFileSync('src/pages/Customers.tsx', 'utf8');
cust = cust.replace(
  /const contentType = response\.headers\.get\("content-type"\);\s*if \(response\.ok && contentType && contentType\.includes\("application\/json"\)\) \{\s*distanceData = await response\.json\(\);\s*\}/g,
  `if (!response.ok) {
     let errStr = \`Lỗi API: \${response.status}\`;
     try { const errData = await response.json(); errStr += " " + (errData.details || errData.error || ""); } catch(e) {}
     throw new Error(errStr);
  }
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
     distanceData = await response.json();
  }`
);

cust = cust.replace(
  /const contentType = response\.headers\.get\("content-type"\);\s*if \(response\.ok && contentType && contentType\.includes\("application\/json"\)\) \{\s*distanceData = await response\.json\(\);\s*\} else \{\s*const txt = await response\.text\(\);\s*console\.error\("Non-JSON or error response:", txt\);\s*throw new Error\("API returned non-JSON response"\);\s*\}/g,
  `if (!response.ok) {
     let errStr = \`Lỗi API: \${response.status}\`;
     try { const errData = await response.json(); errStr += " " + (errData.details || errData.error || ""); } catch(e) {}
     throw new Error(errStr);
  }
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
     distanceData = await response.json();
  }`
);

fs.writeFileSync('src/pages/Customers.tsx', cust);

console.log('patched fetches');
