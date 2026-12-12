/** Display formats of the DistriLux portal data, in Brazilian Portuguese. */

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const recife = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// Read the parts instead of the formatted string: separators vary by engine.
function recifeParts(instant: string) {
  const parts = recife.formatToParts(new Date(instant));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? "";

  return {
    day: `${part("day")}/${part("month")}`,
    time: `${part("hour")}:${part("minute")}`,
  };
}

export function formatCents(cents: number): string {
  return money.format(cents / 100);
}

/** A `YYYY-MM-DD` calendar date, split as text so no time zone can shift it. */
export function formatCalendarDay(date: string): string {
  const [, month, day] = date.split("-");
  return `${day}/${month}`;
}

export function formatInstantDay(instant: string): string {
  return recifeParts(instant).day;
}

export function formatInstantDateTime(instant: string): string {
  const { day, time } = recifeParts(instant);
  return `${day}, ${time}`;
}
