const fs = require('fs');
let code = fs.readFileSync('src/pages/TVTracking.tsx', 'utf8');

// Add Maximize icon
code = code.replace(
  "import { Clock, Calendar, Truck, MapPin, Users, Package } from 'lucide-react';",
  "import { Clock, Calendar, Truck, MapPin, Users, Package, Maximize, Minimize } from 'lucide-react';"
);

// Add state for fullscreen
code = code.replace(
  "const [currentTime, setCurrentTime] = useState(new Date());",
  "const [currentTime, setCurrentTime] = useState(new Date());\n  const [isFullscreen, setIsFullscreen] = useState(false);\n\n  const toggleFullScreen = () => {\n    if (!document.fullscreenElement) {\n      document.documentElement.requestFullscreen().catch(err => console.log(err));\n      setIsFullscreen(true);\n    } else {\n      if (document.exitFullscreen) {\n        document.exitFullscreen();\n        setIsFullscreen(false);\n      }\n    }\n  };"
);

// Update header to add Fullscreen button
const oldHeader = `<div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="bg-primary-600 p-3 rounded-xl shadow-lg shadow-primary-900/50 hover:bg-primary-500 transition-colors cursor-pointer active:scale-95"
            title="Quay lại bảng điều khiển"
          >
            <Truck size={32} className="text-white" />
          </button>`;

const newHeader = `<div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="bg-primary-600 p-3 rounded-xl shadow-lg shadow-primary-900/50 hover:bg-primary-500 transition-colors cursor-pointer active:scale-95"
            title="Quay lại bảng điều khiển"
          >
            <Truck size={32} className="text-white" />
          </button>
          <button 
            onClick={toggleFullScreen}
            className="bg-slate-700 p-3 rounded-xl shadow-lg hover:bg-slate-600 transition-colors cursor-pointer active:scale-95"
            title="Toàn màn hình"
          >
            {isFullscreen ? <Minimize size={32} className="text-white" /> : <Maximize size={32} className="text-white" />}
          </button>`;

code = code.replace(oldHeader, newHeader);
fs.writeFileSync('src/pages/TVTracking.tsx', code);
console.log('done tv tracking');
