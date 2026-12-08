with open('src/App.tsx', 'r') as f:
    content = f.read()

import re

# Update rendering of DispatchBoard
content = content.replace(
    "<DispatchBoard trips={trips} setTrips={setTrips} customers={customers} helpers={helpers} setAuditLogs={setAuditLogs} />",
    "<DispatchBoard trips={trips} setTrips={setTrips} customers={customers} helpers={helpers} setAuditLogs={setAuditLogs} />" # It's already there
)

with open('src/App.tsx', 'w') as f:
    f.write(content)
