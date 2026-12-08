const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

const targetStr = `Extract the trip data from this image of a schedule/record. Return a JSON array of objects representing trips.`;
const newStr = `Extract the trip data from this image of a schedule/record. Return a JSON array of objects representing trips. Note: If driver name is "Tính" or "Tỉnh", standardize it to "Tình".`;

if (content.includes(targetStr)) {
  content = content.replace(targetStr, newStr);
  fs.writeFileSync('server.ts', content);
  console.log("Replaced successfully");
} else {
  console.log("Target string not found");
}
