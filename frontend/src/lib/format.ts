// Rand formatting shared by the results components.

export function randFormat(value: number): string {
  const amount = Math.round(Math.abs(value)).toLocaleString("en-ZA").replace(/,/g, " ");
  return value < 0 ? `−R ${amount}` : `R ${amount}`;
}

export function cashPosition(value: number): string {
  return value < 0 ? `Short by ${randFormat(Math.abs(value))}` : `${randFormat(value)} left`;
}
