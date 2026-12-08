with open('src/pages/Dashboard.tsx', 'r') as f:
    content = f.read()

import re

# Update props interface
content = content.replace(
    "import { Trip, Customer } from '../types';",
    "import { Trip, Customer, Settings } from '../types';"
)

content = content.replace(
    """  setGlobalCargoFilter?: (val: 'all'|'bao25'|'bao20'|'tui') => void;
}""",
    """  setGlobalCargoFilter?: (val: 'all'|'bao25'|'bao20'|'tui') => void;
  settings?: Settings;
}"""
)

# Replace hardcoded KM_WARNING_THRESHOLD
content = content.replace(
    "const KM_WARNING_THRESHOLD = 200; // KM",
    ""
)

content = content.replace(
    """export default function Dashboard({ 
  trips, 
  customers,""",
    """export default function Dashboard({ 
  trips, 
  customers,
  settings,"""
)

content = content.replace(
    "isWarning: data.km > KM_WARNING_THRESHOLD",
    "isWarning: data.km > (settings?.kmWarningThreshold || 300)"
)

content = content.replace(
    "tài xế &gt; {KM_WARNING_THRESHOLD}km",
    "tài xế &gt; {settings?.kmWarningThreshold || 300}km"
)

# And one more place where KM is warned
content = content.replace(
    "if (km > 200) warnings++;",
    "if (km > (settings?.kmWarningThreshold || 300)) warnings++;"
)

with open('src/pages/Dashboard.tsx', 'w') as f:
    f.write(content)
