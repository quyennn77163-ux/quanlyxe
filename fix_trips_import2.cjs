const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

if (!content.includes("import { getWeekRange }")) {
  content = content.replace("import { Plus, Trash2, ClipboardList, Camera, Sparkles, Loader2, Mic, MicOff } from 'lucide-react';", 
    "import { Plus, Trash2, ClipboardList, Camera, Sparkles, Loader2, Mic, MicOff } from 'lucide-react';\nimport { getWeekRange } from '../utils/date';");
  
  fs.writeFileSync('src/pages/Trips.tsx', content);
}
