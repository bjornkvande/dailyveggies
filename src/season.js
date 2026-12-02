// When and where an item is a normal thing to eat.

// Regions south of the equator, where the temperate seasons are six months
// off from the northern ones the season column is written for.
const SOUTHERN = new Set(["oc"]);

export function seasonMonths(season) {
  if (season === "all") return new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const [from, to] = season.split("-").map(Number);
  const months = new Set();
  for (let month = from; ; month = (month % 12) + 1) {
    months.add(month);
    if (month === to) break;
  }
  return months;
}

export function isInSeason(item, month, region) {
  if (item.season === "all") return true;
  const shifted = SOUTHERN.has(region) ? ((month + 5) % 12) + 1 : month;
  return seasonMonths(item.season).has(shifted);
}

export function isCommonIn(item, region) {
  return item.regions.includes("all") || item.regions.includes(region);
}

export function isLocalNow(item, region, month) {
  return isCommonIn(item, region) && isInSeason(item, month, region);
}

export function seasonText(item) {
  if (item.season === "all") return "All year";
  const names = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const [from, to] = item.season.split("-").map(Number);
  return `${names[from - 1]}–${names[to - 1]}`;
}
