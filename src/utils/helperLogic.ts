import { Trip, Helper } from '../types';

export function calculateHelperKPIs(trips: Trip[], date: string) {
  const kpis: Record<string, number> = {};
  const todayTrips = trips.filter(t => t.date === date);
  
  todayTrips.forEach(t => {
    const helpers = t.helperIds || [];
    if (helpers.length > 0) {
      const bagsPerHelper = (t.bags || 0) / helpers.length;
      helpers.forEach(hId => {
        kpis[hId] = (kpis[hId] || 0) + bagsPerHelper;
      });
    }
  });
  
  return kpis;
}

export function autoSuggestHelpers(
  targetDriver: string,
  targetTripNumber: number,
  targetBags: number,
  allTrips: Trip[],
  allHelpers: Helper[],
  currentDate: string
): string[] {
  if (!targetDriver || targetDriver === 'Chưa xếp xe') return [];
  
  const neededCount = targetBags > 101 ? 2 : 1;
  let suggested: string[] = [];

  const todayTrips = allTrips.filter(t => t.date === currentDate);
  
  // 1. Tìm lịch sử trong ngày của TÀI XẾ NÀY
  const historicalTrip = [...todayTrips]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .find(t => t.driver === targetDriver && t.helperIds && t.helperIds.length > 0);

  if (historicalTrip && historicalTrip.helperIds) {
    suggested = [...historicalTrip.helperIds];
  }

  // Adjust count based on neededCount
  if (suggested.length > neededCount) {
    suggested = suggested.slice(0, neededCount);
  } else if (suggested.length < neededCount) {
    // Need more helpers. Pick based on lowest KPI today.
    const kpis = calculateHelperKPIs(allTrips, currentDate);
    const availableHelpers = allHelpers.filter(h => !h.isBackup && !suggested.includes(h.id));
    
    // Sort by KPI
    availableHelpers.sort((a, b) => {
      const kpiA = kpis[a.id] || 0;
      const kpiB = kpis[b.id] || 0;
      return kpiA - kpiB;
    });

    const needed = neededCount - suggested.length;
    for (let i = 0; i < needed && i < availableHelpers.length; i++) {
      suggested.push(availableHelpers[i].id);
    }
  }

  return suggested;
}
