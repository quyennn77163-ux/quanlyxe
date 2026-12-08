import re

with open('src/pages/Trips.tsx', 'r') as f:
    content = f.read()

content = re.sub(r'menuPosition="fixed"\s*menuPosition="fixed"', 'menuPosition="fixed"', content)

with open('src/pages/Trips.tsx', 'w') as f:
    f.write(content)

with open('src/components/SimpleAddTripWizard.tsx', 'r') as f:
    content = f.read()

content = re.sub(r'menuPosition="fixed"\s*menuPosition="fixed"', 'menuPosition="fixed"', content)

with open('src/components/SimpleAddTripWizard.tsx', 'w') as f:
    f.write(content)

