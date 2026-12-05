// Rand formatting shared by the results components

// Non-breaking space, so "R 10 522" never splits across lines
const NBSP = String.fromCharCode(160);

export function randFormat(value: number): string {
  const amount = Math.round(Math.abs(value)).toLocaleString("en-ZA").replace(/[,\s]/g, NBSP);
  return value < 0 ? `−R${NBSP}${amount}` : `R${NBSP}${amount}`;
}

// Keeps "R 10 522" in server-written text on one line
export function keepRandsTogether(text: string): string {
  return text.replace(/R (?=\d)/g, `R${NBSP}`).replace(/(\d) (?=\d{3}\b)/g, `$1${NBSP}`);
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

// Mirrors finance.months_to_save in the backend; null past `limit`
export function savingsMonths(start: number, target: number, monthly: number, yearlyReturn: number, limit: number): number | null {
  const rate = (1 + yearlyReturn) ** (1 / 12) - 1;
  let balance = start;
  for (let month = 0; month <= limit; month++) {
    if (balance >= target) return month;
    balance = balance * (1 + rate) + monthly;
  }
  return null;
}

// 15 -> "1 year and 3 months"
export function durationFormat(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [
    years ? `${years} year${years === 1 ? "" : "s"}` : "",
    rest ? `${rest} month${rest === 1 ? "" : "s"}` : "",
  ].filter(Boolean);
  return parts.join(" and ") || "now";
}
