import re

with open('src/pages/Trips.tsx', 'r') as f:
    content = f.read()

# Replace minHeight: '24px' with '38px' and padding etc for inline edit.
# Let's replace specifically in the inline edit blocks.
# Actually we can just do a regex replace for minHeight: '24px' -> minHeight: '38px'
content = content.replace("minHeight: '24px'", "minHeight: '36px', padding: '2px'")

with open('src/pages/Trips.tsx', 'w') as f:
    f.write(content)
