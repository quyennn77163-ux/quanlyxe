const fs = require('fs');
let content = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

content = content.replace(
  /\} catch\(e\) \{\s*console\.error\("Sync error:", e\);\s*\}/g,
  `} catch(e: any) {
          console.error("Sync error:", e);
          alert("Lỗi khi cập nhật khoảng cách: " + (e.message || ""));
          break; // Stop syncing if there's an error (e.g. quota limit)
       }`
);

content = content.replace(
  /\} catch \(err\) \{\s*console\.error\("Chunk processing failed:", err\);\s*\/\/ push with 0 distance\s*finalCustomers\.push\(\.\.\.chunk\.map\(c => \(\{.*?\}\)\)\);\s*\}/g,
  `} catch (err: any) {
            console.error("Chunk processing failed:", err);
            alert("Lỗi khi tính khoảng cách: " + (err.message || ""));
            // push with 0 distance
            finalCustomers.push(...chunk.map(c => ({...c, distanceKm: 0})));
            break;
         }`
);

fs.writeFileSync('src/pages/Customers.tsx', content);
console.log("Patched alerts");
