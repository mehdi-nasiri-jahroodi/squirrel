import { budgetMonthPeriod } from "@squirrel/core";
import { formatMonth } from "@squirrel/i18n";
import { Button, DateField, DayCalendar, MonthGrid } from "@squirrel/ui";
import { useState } from "react";

// Fixed, so the samples look the same every day.
const TODAY = "2027-01-16";
const THIS_MONTH = "2027-01";
const THIS_YEAR = 2027;

const MARKS = {
  dates: new Set(
    Array.from({ length: 16 }, (_, index) => `2027-01-${String(index + 1).padStart(2, "0")}`),
  ),
  label: "has expenses",
};

export function ExpenseCalendar() {
  const [month, setMonth] = useState(THIS_MONTH);
  const [year, setYear] = useState(THIS_YEAR);
  const [day, setDay] = useState("");
  const title = `Or one day in ${formatMonth(month, "en", "name")}`;

  return (
    <div className="grid max-w-3xl gap-4 md:grid-cols-[17rem_minmax(0,1fr)] md:gap-9">
      <MonthGrid
        value={month}
        onChange={(chosen) => {
          setMonth(chosen);
          setDay("");
        }}
        year={year}
        onYearChange={setYear}
      />
      <div className="grid content-start gap-2 border-t border-surface-high pt-4 md:border-t-0 md:pt-2.5">
        <h4 className="text-lg font-bold">{title}</h4>
        <DayCalendar
          value={day}
          onChange={setDay}
          today={TODAY}
          marks={MARKS}
          period={{ ...budgetMonthPeriod(month, 1), label: title }}
        />
        <Button
          variant="tonal"
          isFullWidth
          onClick={() => {
            setMonth(THIS_MONTH);
            setYear(THIS_YEAR);
            setDay(TODAY);
          }}
        >
          Go to today
        </Button>
      </div>
    </div>
  );
}

export function MonthGrids() {
  const [month, setMonth] = useState("2027-09");
  const [year, setYear] = useState(THIS_YEAR);

  return (
    <div className="max-w-sm">
      <MonthGrid value={month} onChange={setMonth} year={year} onYearChange={setYear} />
    </div>
  );
}

export function DayCalendars() {
  const [day, setDay] = useState("2027-01-15");
  const [budgetDay, setBudgetDay] = useState("");

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <DayCalendar value={day} onChange={setDay} today={TODAY} />
      <DayCalendar
        value={budgetDay}
        onChange={setBudgetDay}
        today={TODAY}
        period={{ ...budgetMonthPeriod("2027-02", 25), label: "Budget month February" }}
      />
    </div>
  );
}

export function DateFields() {
  const [date, setDate] = useState(TODAY);
  const [oldDate, setOldDate] = useState("2026-12-31");
  const [end, setEnd] = useState("");
  const [visits, setVisits] = useState(0);

  return (
    <div className="grid gap-3 md:grid-cols-3">
      <DateField
        label="Day of the expense"
        icon="calendar_today"
        value={date}
        onChange={setDate}
        onBlur={() => setVisits(visits + 1)}
        today={TODAY}
        help={`Opened and left: ${visits}`}
      />
      <DateField label="Last paid" value={oldDate} onChange={setOldDate} today={TODAY} />
      <DateField
        label="Last day"
        placeholder="Choose"
        value={end}
        onChange={setEnd}
        today={TODAY}
        error={end ? undefined : "Choose a day"}
      />
    </div>
  );
}
