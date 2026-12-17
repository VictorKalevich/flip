const twoDigits = (n: number) => String(n).padStart(2, '0');

/** Целые секунды в виде «1:15», от часа — «1:02:03». */
export function clock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = twoDigits(seconds % 60);
  if (minutes < 60) return `${minutes}:${rest}`;
  return `${Math.floor(minutes / 60)}:${twoDigits(minutes % 60)}:${rest}`;
}
