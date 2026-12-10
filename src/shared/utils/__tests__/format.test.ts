import {
  formatCalendarDay,
  formatCents,
  formatInstantDateTime,
  formatInstantDay,
} from "@/shared/utils";

// Intl separates the currency symbol with a non-breaking space.
const plainSpaces = (value: string) => value.replace(/ /g, " ");

describe("money", () => {
  it.each([
    [18452300, "R$ 184.523,00"],
    [5, "R$ 0,05"],
    [0, "R$ 0,00"],
  ])("formats %i cents in Brazilian reais", (cents, expected) => {
    expect(plainSpaces(formatCents(cents))).toBe(expected);
  });
});

describe("calendar days", () => {
  it.each([
    ["2026-12-01", "01/12"],
    ["2027-01-01", "01/01"],
  ])("keeps the day of %s", (date, expected) => {
    expect(formatCalendarDay(date)).toBe(expected);
  });
});

describe("instants in Recife", () => {
  it.each([
    ["2026-12-06T14:02:00.000Z", "06/12, 11:02"],
    ["2026-12-07T02:30:00.000Z", "06/12, 23:30"],
    ["2026-12-07T03:00:00.000Z", "07/12, 00:00"],
    ["2027-01-01T01:00:00.000Z", "31/12, 22:00"],
  ])("formats the date and time of %s", (instant, expected) => {
    expect(formatInstantDateTime(instant)).toBe(expected);
  });

  it.each([
    ["2026-12-01T09:00:00.000Z", "01/12"],
    ["2026-12-01T02:00:00.000Z", "30/11"],
  ])("formats the day of %s", (instant, expected) => {
    expect(formatInstantDay(instant)).toBe(expected);
  });
});
