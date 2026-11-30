const withoutYear = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const withYear = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** A due date (`YYYY-MM-DD`) as "15. Jan.", with the year when it is not the year of `today` (`YYYY-MM-DD`). */
export const formatDueDate = (dueDate: string, today: string) => {
  const date = new Date(`${dueDate}T00:00:00Z`)
  return (dueDate.slice(0, 4) === today.slice(0, 4) ? withoutYear : withYear).format(date)
}
