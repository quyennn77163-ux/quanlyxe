with open('src/pages/Trips.tsx', 'r') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if "editTrip.warehouse || ''" in line:
        print("Warehouse at", i)
    if "editTrip.tripNumber || ''" in line:
        print("TripNumber at", i)
    if "editTrip.transferDriver || ''" in line:
        print("TransferDriver at", i)
    if "editTrip.helperIds || []" in line:
        print("HelperIds at", i)
