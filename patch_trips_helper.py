import re

with open('src/pages/Trips.tsx', 'r') as f:
    content = f.read()

# For Inline Edit (editTrip.helperIds)
# Find the new_helper block that we inserted in fix_trips_table.py
old_edit_helper = """options={helpers.map(h => ({ value: h.id, label: h.name }))}"""
new_edit_helper = """options={helpers.map(h => {
    const kpis = calculateHelperKPIs(trips, globalFilterDateStr || new Date().toISOString().split('T')[0]);
    const kpi = kpis[h.id] || 0;
    return { value: h.id, label: `${h.name} (KPI: ${kpi.toFixed(1)}) ${h.isBackup ? ' - Dự bị' : ''}` };
  })}"""
content = content.replace(old_edit_helper, new_edit_helper)

# Also need to map the value to display correctly (we already do this using helpers.find so it might just show h.name which is fine for value, but wait: the label in value needs to reflect the selected name)
# Actually, the user wants the select option to show KPI.

with open('src/pages/Trips.tsx', 'w') as f:
    f.write(content)
