with open('src/pages/Trips.tsx', 'r') as f:
    content = f.read()

import re

# Update props
content = content.replace(
    "import { Trip, Customer, AuditLog } from '../types';",
    "import { Trip, Customer, AuditLog, Helper } from '../types';"
)

content = content.replace(
    """interface Props {
  trips: Trip[];
  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  customers: Customer[];
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLog[]>>;
}""",
    """interface Props {
  trips: Trip[];
  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  customers: Customer[];
  helpers?: Helper[];
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLog[]>>;
}"""
)

content = content.replace(
    "export default function Trips({ trips, setTrips, customers, setAuditLogs }: Props) {",
    "export default function Trips({ trips, setTrips, customers, helpers, setAuditLogs }: Props) {"
)

# Update SimpleAddTripWizard call
content = content.replace(
    "<SimpleAddTripWizard customers={customers} onComplete",
    "<SimpleAddTripWizard customers={customers} helpers={helpers} allTrips={trips} onComplete"
)

with open('src/pages/Trips.tsx', 'w') as f:
    f.write(content)
