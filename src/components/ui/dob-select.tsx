import { useEffect, useState } from "react";
import { Label } from "./label";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { cn } from "@/src/lib/utils";

interface DobSelectProps {
  idPrefix?: string;
  value: string;
  onChange: (isoDate: string) => void;
  className?: string;
  error?: boolean;
}

function parseIsoParts(value: string): { year: string; month: string; day: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return { year: "", month: "", day: "" };
  return {
    year: match[1],
    month: String(Number(match[2])),
    day: String(Number(match[3])),
  };
}

function daysInMonth(yearNum: number, monthNum: number): number {
  if (!monthNum) return 31;
  const y = yearNum || 2000;
  return new Date(y, monthNum, 0).getDate();
}

export function DobSelect({
  idPrefix = "dob",
  value,
  onChange,
  className,
  error = false,
}: DobSelectProps) {
  const { t } = useTranslation();
  const initial = parseIsoParts(value);
  const [day, setDay] = useState(initial.day);
  const [month, setMonth] = useState(initial.month);
  const [year, setYear] = useState(initial.year);

  useEffect(() => {
    const parsed = parseIsoParts(value);
    if (value && parsed.year && parsed.month && parsed.day) {
      setYear(parsed.year);
      setMonth(parsed.month);
      setDay(parsed.day);
    } else if (!value && day && month && year) {
      setDay("");
      setMonth("");
      setYear("");
    }
  }, [value]);

  const currentYear = new Date().getFullYear();
  const years: number[] = [];
  for (let y = currentYear; y >= 1905; y--) {
    years.push(y);
  }

  const maxDay = daysInMonth(Number(year), Number(month));
  const days: number[] = [];
  for (let d = 1; d <= maxDay; d++) {
    days.push(d);
  }

  const emitIfComplete = (nextDay: string, nextMonth: string, nextYear: string) => {
    if (nextDay && nextMonth && nextYear) {
      const clampedDay = Math.min(
        Number(nextDay),
        daysInMonth(Number(nextYear), Number(nextMonth))
      );
      const mm = String(Number(nextMonth)).padStart(2, "0");
      const dd = String(clampedDay).padStart(2, "0");
      onChange(`${nextYear}-${mm}-${dd}`);
    } else {
      onChange("");
    }
  };

  const selectClass = cn(
    "flex min-h-[56px] w-full min-w-0 max-w-full rounded-xl border-2 bg-white px-4 py-3 text-[1rem] text-[#0B2E22] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22]",
    error ? "border-[#B5301B]" : "border-[#5C9D7B]"
  );

  return (
    <div className={cn("grid grid-cols-1 sm:grid-cols-3 gap-3 min-w-0", className)}>
      <div className="min-w-0 space-y-1.5">
        <Label htmlFor={`${idPrefix}-day`} className="mb-1 text-[0.95rem]">
          {t.dobSelect.dayLabel}
        </Label>
        <select
          id={`${idPrefix}-day`}
          value={day}
          onChange={(e) => {
            const nextDay = e.target.value;
            setDay(nextDay);
            emitIfComplete(nextDay, month, year);
          }}
          className={selectClass}
        >
          <option value="">{t.dobSelect.dayPlaceholder}</option>
          {days.map((d) => (
            <option key={d} value={String(d)}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-0 space-y-1.5">
        <Label htmlFor={`${idPrefix}-month`} className="mb-1 text-[0.95rem]">
          {t.dobSelect.monthLabel}
        </Label>
        <select
          id={`${idPrefix}-month`}
          value={month}
          onChange={(e) => {
            const nextMonth = e.target.value;
            setMonth(nextMonth);
            const nextMax = daysInMonth(Number(year), Number(nextMonth));
            const adjustedDay = day && Number(day) > nextMax ? String(nextMax) : day;
            if (adjustedDay !== day) setDay(adjustedDay);
            emitIfComplete(adjustedDay, nextMonth, year);
          }}
          className={selectClass}
        >
          <option value="">{t.dobSelect.monthPlaceholder}</option>
          {t.dobSelect.months.map((label, idx) => (
            <option key={label} value={String(idx + 1)}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-0 space-y-1.5">
        <Label htmlFor={`${idPrefix}-year`} className="mb-1 text-[0.95rem]">
          {t.dobSelect.yearLabel}
        </Label>
        <select
          id={`${idPrefix}-year`}
          value={year}
          onChange={(e) => {
            const nextYear = e.target.value;
            setYear(nextYear);
            const nextMax = daysInMonth(Number(nextYear), Number(month));
            const adjustedDay = day && Number(day) > nextMax ? String(nextMax) : day;
            if (adjustedDay !== day) setDay(adjustedDay);
            emitIfComplete(adjustedDay, month, nextYear);
          }}
          className={selectClass}
        >
          <option value="">{t.dobSelect.yearPlaceholder}</option>
          {years.map((y) => (
            <option key={y} value={String(y)}>
              {y}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
