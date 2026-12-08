with open('src/App.tsx', 'r') as f:
    content = f.read()

import re

# Update rendering of Trips
content = content.replace(
    "<Trips trips={trips} setTrips={setTrips} customers={customers} setAuditLogs={setAuditLogs} />",
    "<Trips trips={trips} setTrips={setTrips} customers={customers} helpers={helpers} setAuditLogs={setAuditLogs} />"
)

with open('src/App.tsx', 'w') as f:
    f.write(content)
