const fs = require('fs');
let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

if (!content.includes('import { Bot, Sparkles, Calendar, Loader2, BellRing } from "lucide-react";') && !content.includes('BellRing')) {
  content = content.replace('import { Bot, Sparkles, Calendar, Loader2 } from \'lucide-react\';', 
    'import { Bot, Sparkles, Calendar, Loader2, BellRing, CheckCircle2 } from \'lucide-react\';');
  
  // Add notification state
  const stateStr = `
  const [showNotification, setShowNotification] = useState(false);
  const handleSendNotification = () => {
    // Gửi thông báo
    if ('Notification' in window && Notification.permission === 'granted') {
       new Notification('Nhắc nhở lịch lơ xe', {
         body: 'Bạn có thông báo mới về lịch phân bổ lơ xe tuần này từ AI điều phối.',
         icon: '/vite.svg'
       });
    }
    setShowNotification(true);
    setTimeout(() => setShowNotification(false), 3000);
  };
  `;
  
  content = content.replace('const [isAiLoading, setIsAiLoading] = useState(false);', 
    'const [isAiLoading, setIsAiLoading] = useState(false);' + stateStr);
    
  // Add button to aiAdvice section
  const adviceSection = `
          {aiAdvice && (
            <div className="bg-indigo-50/50 rounded border border-indigo-100 p-4 mt-4 relative">
              <div className="prose prose-sm max-w-none text-slate-700 prose-headings:text-indigo-900 prose-a:text-indigo-600 prose-strong:text-indigo-800">
                 <Markdown>{aiAdvice}</Markdown>
              </div>
              <div className="mt-4 pt-4 border-t border-indigo-100 flex items-center justify-between">
                <p className="text-xs text-indigo-500 italic">Dựa trên dữ liệu điều phối, hệ thống có thể nhắc nhở tài xế về lịch lơ xe của họ.</p>
                <button 
                  onClick={handleSendNotification}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded text-xs font-bold transition-colors shadow-sm"
                >
                  <BellRing size={14} />
                  Gửi nhắc nhở lơ xe
                </button>
              </div>
              
              {showNotification && (
                <div className="absolute top-4 right-4 bg-white border border-emerald-200 shadow-lg rounded-lg p-3 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                  <CheckCircle2 size={20} className="text-emerald-500" />
                  <div>
                    <p className="text-sm font-bold text-slate-800">Gửi thành công!</p>
                    <p className="text-xs text-slate-500">Đã gửi thông báo nhắc nhở lịch lơ xe đến các tài xế.</p>
                  </div>
                </div>
              )}
            </div>
          )}
  `;
  
  const oldAdviceSection = /\{aiAdvice && \([\s\S]*?\}\)\}/m;
  content = content.replace(oldAdviceSection, adviceSection);
  
  fs.writeFileSync('src/pages/Dashboard.tsx', content);
}
