const key = (date: Date) => date.toISOString().slice(0, 10)

/** Quick picks for a due date relative to `today` (`YYYY-MM-DD`): tomorrow, next Monday, first of next month. */
export const getDueDatePresets = (today: string) => {
  const base = new Date(`${today}T00:00:00Z`)
  const tomorrow = new Date(base)
  tomorrow.setUTCDate(base.getUTCDate() + 1)
  const nextMonday = new Date(base)
  nextMonday.setUTCDate(base.getUTCDate() + (((8 - base.getUTCDay()) % 7) || 7))
  const nextMonth = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 1))
  return [
    { label: 'Morgen', value: key(tomorrow) },
    { label: 'Nächste Woche', value: key(nextMonday) },
    { label: 'Nächster Monat', value: key(nextMonth) },
  ]
}
