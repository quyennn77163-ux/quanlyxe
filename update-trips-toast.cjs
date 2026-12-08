const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

if (!code.includes("import toast from 'react-hot-toast';")) {
  code = code.replace(
    "import autoTable from 'jspdf-autotable';",
    "import autoTable from 'jspdf-autotable';\nimport toast from 'react-hot-toast';"
  );
}

// Add toast to handleAdd
const oldAdd = `    setTrips([tripToSave, ...trips]);
    setAuditLogs(prev => [{`;
const newAdd = `    setTrips([tripToSave, ...trips]);
    toast.success(\`Đã phân bổ chuyến \${tripToSave.tripNumber} cho tài xế \${tripToSave.driver}\`, { icon: '🚀', duration: 4000 });
    setAuditLogs(prev => [{`;
code = code.replace(oldAdd, newAdd);

// Add toast to handleSaveEdit
const oldEdit = `    setTrips(trips.map(t => {
      if (t.id === id) { 
         const updated = { ...t, ...editTrip } as Trip;
         updated.driver = normalizeDriverName(updated.driver);
         return updated;
      }
      return t;
    }));
    setEditingId(null);`;

const newEdit = `    setTrips(trips.map(t => {
      if (t.id === id) { 
         const updated = { ...t, ...editTrip } as Trip;
         updated.driver = normalizeDriverName(updated.driver);
         
         if (original && original.driver !== updated.driver) {
           toast.success(\`Đã đổi tài xế thành \${updated.driver} cho chuyến C\${updated.tripNumber}\`, { icon: '🔄', duration: 4000 });
         } else {
           toast.success('Đã cập nhật thông tin chuyến xe', { icon: '💾', duration: 3000 });
         }
         
         return updated;
      }
      return t;
    }));
    setEditingId(null);`;
code = code.replace(oldEdit, newEdit);

// Update trip card hover effect in Trips.tsx
// Let's find the card rendering in Trips.tsx
const oldCardClass = `className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col"`;
const newCardClass = `className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col hover:shadow-lg hover:shadow-primary-500/10 hover:-translate-y-1 transition-all duration-300"`;
code = code.replace(new RegExp(oldCardClass.replace(/[.*+?^$\\{\\}()|[\\]\\\\]/g, '\\\\$&'), 'g'), newCardClass);

fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('done updating Trips.tsx with toast and hover');
