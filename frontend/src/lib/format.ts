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
