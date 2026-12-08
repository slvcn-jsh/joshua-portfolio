const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

export function formatDisplayDate(
  isoDateOrTimestamp: string,
  label = 'ISO',
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDateOrTimestamp)
  if (!match) {
    throw new Error(`Invalid ${label} ISO date: ${isoDateOrTimestamp}`)
  }
  const year = Number(match[1])
  const monthIndex = Number(match[2]) - 1
  const day = Number(match[3])
  const month = MONTHS[monthIndex]
  if (!month || day < 1 || day > 31) {
    throw new Error(
      `Out-of-range ${label} calendar date: ${isoDateOrTimestamp}`,
    )
  }
  return `${day} ${month} ${year}`
}
