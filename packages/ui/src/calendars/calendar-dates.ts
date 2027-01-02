// DayPicker works with Date, everything else with text such as "2027-01-15". The conversion uses
// the calendar of this device in both directions, so no time zone can move a day.
export function readDate(date: string) {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function writeDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// The app accepts only dates of this century.
export const FIRST_YEAR = 2000;
export const LAST_YEAR = 2099;
