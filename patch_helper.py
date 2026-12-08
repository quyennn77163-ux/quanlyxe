import re

with open('src/utils/helperLogic.ts', 'r') as f:
    content = f.read()

# Modify autoSuggestHelpers to look into todayTrips only.
content = content.replace(
    "const historicalTrip = [...allTrips]\n    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())\n    .find(t => t.driver === targetDriver && t.tripNumber === targetTripNumber && t.helperIds && t.helperIds.length > 0);",
    "const todayTrips = allTrips.filter(t => t.date === currentDate);\n  const historicalTrip = [...todayTrips]\n    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())\n    .find(t => t.driver === targetDriver && t.tripNumber === targetTripNumber && t.helperIds && t.helperIds.length > 0);"
)

with open('src/utils/helperLogic.ts', 'w') as f:
    f.write(content)
