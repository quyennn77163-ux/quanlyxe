import re

with open('src/components/SimpleAddTripWizard.tsx', 'r') as f:
    content = f.read()

# Replace the hidden div for Kho
content = re.sub(r'<div className="hidden">.*?</button>\s*\);\s*}\)}\s*</div>', '', content, flags=re.DOTALL)

with open('src/components/SimpleAddTripWizard.tsx', 'w') as f:
    f.write(content)
