const fs = require('fs');

let dashboard = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');
dashboard = dashboard.replace(
  /\} catch \(e\) \{\s*alert\('Có lỗi xảy ra khi gọi AI'\);\s*\}/g,
  `} catch (e: any) {
      alert('Có lỗi xảy ra khi gọi AI: ' + (e.message || ""));
    }`
);
fs.writeFileSync('src/pages/Dashboard.tsx', dashboard);

let aiAnalysis = fs.readFileSync('src/pages/AIAnalysis.tsx', 'utf8');
aiAnalysis = aiAnalysis.replace(
  /\} catch \(err: any\) \{\s*setError\(err\.message \|\| 'Đã xảy ra lỗi khi gọi API Gemini\.'\);\s*\}/g,
  `} catch (err: any) {
      setError(err.message || 'Đã xảy ra lỗi khi gọi API Gemini.');
    }`
);
fs.writeFileSync('src/pages/AIAnalysis.tsx', aiAnalysis);

console.log("Patched other alerts");
