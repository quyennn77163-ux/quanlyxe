const fs = require('fs');
let content = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

const regex = /if \(response\.ok && contentType && contentType\.includes\("application\/json"\)\) \{\s*distanceData = await response\.json\(\);\s*\} else \{\s*const txt = await response\.text\(\);\s*console\.error\("Non-JSON or error response:", txt\);\s*throw new Error\("API returned non-JSON response"\);\s*\}/g;

const replacement = `if (!response.ok) {
               const txt = await response.text();
               console.error("API Error:", response.status, txt);
               throw new Error(\`API Error \${response.status}: \${txt}\`);
            }
            if (contentType && contentType.includes("application/json")) {
               distanceData = await response.json();
            } else {
               const txt = await response.text();
               throw new Error("API returned non-JSON response");
            }`;

content = content.replace(regex, replacement);
fs.writeFileSync('src/pages/Customers.tsx', content);
console.log('Fixed Customers.tsx');
