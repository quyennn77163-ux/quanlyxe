const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const driverOptions = `
              <option value="">Chọn tài xế</option>
              <optgroup label="Tài xế nội bộ">
                <option value="Thắng">Thắng</option>
                <option value="Sương">Sương</option>
                <option value="Thuận">Thuận</option>
                <option value="Tình">Tình</option>
                <option value="Hưng">Hưng</option>
                <option value="Tường">Tường</option>
              </optgroup>
              <optgroup label="Khác">
                <option value="Khách">Khách</option>
                <option value="Chưa xếp xe">Chưa xếp xe</option>
              </optgroup>
`;

content = content.replace(
  /<input\s+required\s+type="text"\s+placeholder="Tên tài xế"\s+className="[^"]+"\s+value=\{newTrip.driver\}\s+onChange=\{e => handleDriverChange\(e\.target\.value\)\}\s+\/>/g,
  `<select required className="w-full border border-slate-300 rounded p-1.5 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none" value={newTrip.driver} onChange={e => handleDriverChange(e.target.value)}>${driverOptions}</select>`
);

fs.writeFileSync('src/pages/Trips.tsx', content);
