// Rand formatting shared by the results components

export function randFormat(value: number): string {
  const amount = Math.round(Math.abs(value)).toLocaleString("en-ZA").replace(/,/g, " ");
  return value < 0 ? `−R ${amount}` : `R ${amount}`;
}

export function rateFormat(value: number): string {
  return `${value.toFixed(2)}%`;
}

// "2026-11-21" -> "21 November 2026"
export function longDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function cashPosition(value: number): string {
  return value < 0 ? `Short by ${randFormat(Math.abs(value))}` : `${randFormat(value)} left`;
}
