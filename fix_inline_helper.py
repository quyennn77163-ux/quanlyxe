import re

with open('src/pages/Trips.tsx', 'r') as f:
    content = f.read()

# Inline Edit uses `helpers.map(h => ({ value: h.id, label: h.name }))` in Select
old_code = """options={helpers.map(h => ({ value: h.id, label: h.name }))}"""
new_code = """options={helpers.map(h => {
    const kpis = calculateHelperKPIs(trips, globalFilterDateStr || new Date().toISOString().split('T')[0]);
    const kpi = kpis[h.id] || 0;
    return { value: h.id, label: `${h.name} (KPI: ${kpi.toFixed(1)}) ${h.isBackup ? ' - Dự bị' : ''}` };
  })}"""

content = content.replace(old_code, new_code)
with open('src/pages/Trips.tsx', 'w') as f:
    f.write(content)
print("Replaced Inline Edit Helper options")
