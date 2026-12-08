import re

for filename in ["src/pages/Dashboard.tsx", "src/pages/Trips.tsx"]:
    with open(filename, "r", encoding="utf-8") as f:
        content = f.read()
    
    content = re.sub(r"const \[filterStartDate, setFilterStartDate\] = useState\([^)]+\);\n?", "", content)
    content = re.sub(r"const \[filterEndDate, setFilterEndDate\] = useState\([^)]+\);\n?", "", content)
    
    # Check if filterStartDate is still there (meaning it wasn't replaced yet)
    content = content.replace("filterStartDate", "globalFilterStartDate")
    content = content.replace("filterEndDate", "globalFilterEndDate")
    content = content.replace("setFilterStartDate", "setGlobalFilterStartDate")
    content = content.replace("setFilterEndDate", "setGlobalFilterEndDate")
    
    with open(filename, "w", encoding="utf-8") as f:
        f.write(content)
