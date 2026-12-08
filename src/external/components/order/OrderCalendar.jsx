import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { useTranslation } from "../../../locale/i18n";
import { getStatusLabel } from "../../../constant/statusMap";
import { calendarDateKey } from "../../utils/orderCalendar";

const weekdays = ["日", "一", "二", "三", "四", "五", "六"];

export default function OrderCalendar({ entries }) {
  const t = useTranslation();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => calendarDateKey(new Date()));
  const todayKey = calendarDateKey(new Date());
  const entriesByDate = useMemo(() => {
    const days = new Map();
    entries.forEach((entry) => days.set(entry.dateKey, [...(days.get(entry.dateKey) || []), entry]));
    return days;
  }, [entries]);

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstWeekday = month.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const cells = Array.from({ length: cellCount }, (_, index) => new Date(year, monthIndex, index - firstWeekday + 1));
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, "0")}-`;
  const activeDays = [...entriesByDate.keys()].filter((key) => key.startsWith(monthPrefix)).length;
  const dayEntries = entriesByDate.get(selectedDate) || [];
  const selectedDayLabel = `${Number(selectedDate.slice(5, 7))} 月 ${Number(selectedDate.slice(8, 10))} 日`;

  const moveMonth = (offset) => {
    const next = new Date(year, monthIndex + offset, 1);
    setMonth(next);
    setSelectedDate(calendarDateKey(next));
  };

  const selectDate = (date) => {
    setSelectedDate(calendarDateKey(date));
    if (date.getMonth() !== monthIndex || date.getFullYear() !== year) {
      setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    }
  };

  return (
    <section id="order-activity-calendar" aria-label={t("orderPage.calendar.title")} className="mx-auto mb-8 w-[95%] max-w-5xl overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-[0_16px_48px_-24px_rgba(37,99,235,0.35)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 bg-gradient-to-r from-blue-50 via-white to-cyan-50 px-4 py-5 sm:px-7">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-600 text-white shadow-sm"><CalendarDays size={22} aria-hidden="true" /></span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t("orderPage.calendar.title")}</h2>
            <p className="text-sm text-slate-500">{t("orderPage.calendar.activeDays", { count: activeDays })}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => { const current = new Date(); setMonth(new Date(current.getFullYear(), current.getMonth(), 1)); setSelectedDate(calendarDateKey(current)); }} className="mr-2 rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100">{t("orderPage.calendar.today")}</button>
          <button type="button" onClick={() => moveMonth(-1)} aria-label={t("orderPage.calendar.previousMonth")} className="grid h-9 w-9 place-items-center rounded-full text-slate-600 transition hover:bg-blue-100 hover:text-blue-700"><ChevronLeft size={20} aria-hidden="true" /></button>
          <strong className="min-w-28 text-center text-base text-slate-800 sm:min-w-36">{year} 年 {monthIndex + 1} 月</strong>
          <button type="button" onClick={() => moveMonth(1)} aria-label={t("orderPage.calendar.nextMonth")} className="grid h-9 w-9 place-items-center rounded-full text-slate-600 transition hover:bg-blue-100 hover:text-blue-700"><ChevronRight size={20} aria-hidden="true" /></button>
        </div>
      </div>

      <div className="p-2 sm:p-5">
        <div className="grid grid-cols-7 gap-1 px-1 pb-2 text-center text-xs font-semibold text-slate-400 sm:text-sm">
          {weekdays.map((weekday) => <span key={weekday}>週{weekday}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {cells.map((date) => {
            const key = calendarDateKey(date);
            const events = entriesByDate.get(key) || [];
            const inMonth = date.getMonth() === monthIndex;
            const selected = key === selectedDate;
            return <button
              key={key}
              type="button"
              onClick={() => selectDate(date)}
              aria-label={`${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日，${t("orderPage.calendar.eventCount", { count: events.length })}`}
              aria-pressed={selected}
              className={`flex min-h-14 flex-col items-center rounded-xl border px-0.5 py-1.5 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:min-h-20 sm:items-start sm:px-2.5 sm:py-2 ${selected ? "border-blue-500 bg-blue-600 text-white shadow-md shadow-blue-200" : inMonth ? "border-transparent bg-slate-50 text-slate-800 hover:border-blue-200 hover:bg-blue-50" : "border-transparent text-slate-300 hover:bg-slate-50"}`}
            >
              <span className={`grid h-6 w-6 place-items-center text-sm font-semibold sm:h-7 sm:w-7 ${key === todayKey && !selected ? "rounded-full bg-blue-100 text-blue-700" : ""}`}>{date.getDate()}</span>
              {events.length > 0 && <span className="mt-auto flex items-center justify-center gap-1 pt-1 sm:justify-start">
                {events.some((event) => event.kind === "pickup") && <span className={`h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2 ${selected ? "bg-white" : "bg-blue-500"}`} />}
                {events.some((event) => event.kind === "booking") && <span className={`h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2 ${selected ? "bg-emerald-200" : "bg-emerald-500"}`} />}
                {events.some((event) => event.kind === "course") && <span className={`h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2 ${selected ? "bg-violet-200" : "bg-violet-500"}`} />}
                <span className={`text-[10px] font-semibold sm:text-xs ${selected ? "text-white" : "text-slate-500"}`}>{events.length}</span>
              </span>}
            </button>;
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-slate-100 px-1 pt-4 text-xs text-slate-600 sm:text-sm">
          <span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-blue-500" />{t("orderPage.messages.pickupGroup")}</span>
          <span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-emerald-500" />{t("orderPage.messages.title")}</span>
          <span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-violet-500" />{t("orderPage.coachOrders.tab")}</span>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-5 sm:px-7">
        <h3 className="font-bold text-slate-900">{selectedDayLabel}<span className="ml-2 text-sm font-normal text-slate-500">{t("orderPage.calendar.eventCount", { count: dayEntries.length })}</span></h3>
        {dayEntries.length === 0 ? <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-white px-4 py-5 text-center text-sm text-slate-500">{t("orderPage.calendar.noEvents")}</p>
          : <ul className="mt-3 grid gap-2 sm:grid-cols-2">{dayEntries.map((entry) => <li key={entry.id} className={`rounded-xl border-l-4 bg-white p-3 shadow-sm ${entry.kind === "pickup" ? "border-blue-500" : entry.kind === "course" ? "border-violet-500" : "border-emerald-500"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2"><span className={`text-xs font-bold ${entry.kind === "pickup" ? "text-blue-700" : entry.kind === "course" ? "text-violet-700" : "text-emerald-700"}`}>{t(entry.kind === "pickup" ? "orderPage.messages.pickupGroup" : entry.kind === "course" ? "orderPage.coachOrders.tab" : "orderPage.messages.title")}</span><span className="text-xs font-medium text-slate-500">{entry.statusLabel || getStatusLabel(entry.status, t)}</span></div>
            <p className="mt-1 font-semibold text-slate-900">{entry.title}</p>
            <p className="mt-1 text-sm text-slate-600">{entry.time}{entry.endTime ? `–${entry.endTime}` : ""}</p>
            {entry.kind !== "booking" && entry.location && <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={13} aria-hidden="true" />{entry.location}</p>}
          </li>)}</ul>}
      </div>
    </section>
  );
}
