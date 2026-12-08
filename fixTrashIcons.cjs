const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const trashBlock = `        <div className="ml-auto flex items-center print:hidden">
          <button 
            onClick={() => setIsBulkDeleteModalOpen(true)}
            className="p-1.5 text-red-500 hover:bg-red-50 hover:text-red-600 rounded transition-colors"
            title="Xóa dữ liệu hàng loạt"
          >
            <Trash2 size={20} />
          </button>
        </div>`;

// Replace double occurrence with single occurrence
content = content.replace(trashBlock + '\n' + trashBlock, trashBlock);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Fixed trash icons');
