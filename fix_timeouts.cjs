const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

// Replace any existing timeout with a larger one
content = content.replace(/timeout: \d+/g, 'timeout: 120000');

// Add timeout: 120000 to configs if not present
// For calculate-distances
content = content.replace(
  /responseSchema: \{\s*type: Type\.ARRAY,\s*items: \{\s*type: Type\.OBJECT,\s*properties: \{\s*id: \{ type: Type\.STRING \},\s*distanceKm: \{ type: Type\.INTEGER \},\s*\},\s*required: \["id", "distanceKm"\]\s*\}\s*\}\s*\}/g,
  `responseSchema: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    distanceKm: { type: Type.INTEGER },
                  },
                  required: ["id", "distanceKm"]
                }
              },
              httpOptions: { timeout: 120000 }
            }`
);

fs.writeFileSync('server.ts', content);
