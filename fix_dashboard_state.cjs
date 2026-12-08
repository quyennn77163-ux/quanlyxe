const fs = require('fs');
let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

const filterVars = `
  const [filterDriver, setFilterDriver] = useState<string>('all');
  const [filterHelper, setFilterHelper] = useState<string>('all');
  const [filterTripNumber, setFilterTripNumber] = useState<string>('all');
  const [minBags, setMinBags] = useState<string>('');
  const [maxBags, setMaxBags] = useState<string>('');
  const [minKm, setMinKm] = useState<string>('');
  const [maxKm, setMaxKm] = useState<string>('');
`;

content = content.replace("  const [showNotification, setShowNotification] = useState(false);", "  const [showNotification, setShowNotification] = useState(false);\n" + filterVars);

fs.writeFileSync('src/pages/Dashboard.tsx', content);
