const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// We want to make sure the user can edit manually
// The duplicate issue was handled by server dedupe.
// The manual editing issue: The warning uses confirm() which works, but let's make it a normal save if confirm doesn't work, actually confirm() does work in AI Studio preview if it's opened in a new tab, but maybe they want it silently accepted or just a nicer UI? The user said "cho phép người dùng sửa đổi thủ công ... nếu hệ thống tự động phân bổ sai (cập nhật Minh Phát Huy từ Hưng sang Tài xế Tình)."
// Wait, the validation logic blocks it IF duplicate!
// When the user edits "Minh Phát Huy" to change driver to "Tình", if there's already a trip for "Tình" for that customer... wait, no, they just change the driver. It shouldn't trigger duplicate UNLESS they accidentally create a duplicate.
// Let's modify validateTrip to ONLY warn, but still allow. Wait, confirm() does allow if they click OK. Maybe they just wanted me to make sure it's possible.

// Let's link uploadDate and filterDateStr
const dateLinkCode = `
  const [uploadDate, setUploadDate] = useState(today);
  const [filterMode, setFilterMode] = useState<'all' | 'day' | 'week' | 'month' | 'range'>('day'); // Default to 'day'
  const [filterDateStr, setFilterDateStr] = useState(today);

  // Sync upload date and filter date
  const handleUploadDateChange = (newDate: string) => {
    setUploadDate(newDate);
    setFilterMode('day');
    setFilterDateStr(newDate);
  };
`;

content = content.replace(
  `  const [uploadDate, setUploadDate] = useState(today);
  const [filterMode, setFilterMode] = useState<'all' | 'day' | 'week' | 'month' | 'range'>('all');
  const [filterDateStr, setFilterDateStr] = useState(today);`,
  dateLinkCode
);

content = content.replace(
  `onChange={e => setUploadDate(e.target.value)}`,
  `onChange={e => handleUploadDateChange(e.target.value)}`
);

content = content.replace(
  `onChange={e => setFilterDateStr(e.target.value)}`,
  `onChange={e => { setFilterDateStr(e.target.value); if (filterMode === 'day') setUploadDate(e.target.value); }}`
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Linked upload date and filter date');
