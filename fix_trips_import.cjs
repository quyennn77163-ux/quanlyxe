const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

if (!content.includes("import { getWeekRange }")) {
  content = content.replace("import { Trash2,", "import { getWeekRange } from '../utils/date';\nimport { Trash2,");
  
  // Remove the inline definition
  const regex = /  const getWeekRange = \(dateStr: string\) => \{[\s\S]*?\};\n/g;
  content = content.replace(regex, "");
  
  fs.writeFileSync('src/pages/Trips.tsx', content);
}
