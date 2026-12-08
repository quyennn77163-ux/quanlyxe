import re

with open('src/pages/Trips.tsx', 'r') as f:
    content = f.read()

# Add calculateHelperKPIs import
if "calculateHelperKPIs" not in content:
    content = content.replace("import { getTripKg } from '../utils/calculations';", "import { getTripKg } from '../utils/calculations';\nimport { calculateHelperKPIs } from '../utils/helperLogic';")

with open('src/pages/Trips.tsx', 'w') as f:
    f.write(content)
