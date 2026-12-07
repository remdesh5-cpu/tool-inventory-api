// Доступность инструмента вычисляется из статуса и числа лицензий:
//  open       — без ограничений (бесплатный или без лимита мест)
//  available  — есть свободные лицензии
//  full       — все лицензии заняты
//  deprecated — инструмент устарел
export function withAvailability(tool) {
  const seatsFree = tool.seatsTotal == null ? null : Math.max(tool.seatsTotal - tool.seatsUsed, 0);
  let availability = "open";
  if (tool.status === "deprecated") availability = "deprecated";
  else if (seatsFree !== null) availability = seatsFree > 0 ? "available" : "full";
  return { ...tool, seatsFree, availability };
}

export const isUsable = (availability) => availability === "open" || availability === "available";
