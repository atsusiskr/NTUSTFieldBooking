import { useState } from "react";
import { CalendarRange, ChevronDown, MapPinned } from "lucide-react";
import { useTranslation } from "../../../locale/i18n";
import { getStatusLabel } from "../../../constant/statusMap";
import { bookingTimestamp, formatBookingDateTime } from "../../../utils/bookingDateTime";

const statusColors = {
  confirmed: "bg-green-50 text-green-700",
  pending: "bg-amber-50 text-amber-800",
  cancel_request: "bg-orange-50 text-orange-800",
  cancelled_request: "bg-orange-50 text-orange-800",
  cancelled: "bg-slate-100 text-slate-600",
  rejected: "bg-red-50 text-red-700",
};
const cannotCancel = new Set(["cancelled", "cancel_request", "cancelled_request"]);

export default function BookingSeriesCard({ seriesId, orders, historyOnly, now, directionsUrl, sportTag, cancellingIds, onCancel }) {
  const t = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const occurrences = [...orders].sort((a, b) => {
    const difference = bookingTimestamp(a.start_time, a) - bookingTimestamp(b.start_time, b);
    return historyOnly ? -difference : difference;
  });
  const first = occurrences[0];
  const dates = occurrences.map((order) => formatBookingDateTime(order.start_time, order));
  const dateStrings = dates.map((date) => date.numericDate).sort();
  const range = dateStrings[0] === dateStrings[dateStrings.length - 1]
    ? dateStrings[0] : `${dateStrings[0]} – ${dateStrings[dateStrings.length - 1]}`;
  const weekdays = [...new Set(dates.map((date) => date.weekday).filter(Boolean))];
  const times = [...new Set(occurrences.map((order) => {
    const start = formatBookingDateTime(order.start_time, order).time;
    const end = formatBookingDateTime(order.end_time, order).time;
    return `${start}–${end}`;
  }))];
  const statusCounts = occurrences.reduce((counts, order) => {
    const status = order.status || "default";
    counts.set(status, (counts.get(status) || 0) + 1);
    return counts;
  }, new Map());
  const next = occurrences.find((order) => bookingTimestamp(order.start_time, order) > now);
  const nextDate = next ? formatBookingDateTime(next.start_time, next) : null;
  const title = [first.location?.name, first.resource?.name].filter(Boolean).join(" - ") || t("orderPage.messages.title");
  const panelId = `booking-series-${seriesId}`;

  return <li className="mx-auto mb-4 w-[95%] rounded-2xl border border-blue-100 bg-white p-5 shadow-sm md:w-[50%]">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600"><CalendarRange size={22} aria-hidden="true" /></span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="break-words text-xl font-bold text-slate-900">{title}</h2>
            {sportTag}
          </div>
          <p className="mt-1 text-sm font-semibold text-blue-700">{t("orderPage.series.longTerm")} · {t("orderPage.series.occurrenceCount", { count: occurrences.length })}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">{[...statusCounts].map(([status, count]) => <span key={status} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusColors[status] || "bg-blue-50 text-blue-700"}`}>{getStatusLabel(status, t)} {count}</span>)}</div>
    </div>

    <div className="mt-4 grid gap-1 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
      <p>{t("orderPage.series.dateRange")}{range}</p>
      <p>{t("orderPage.series.schedule")}{times.length === 1 ? `${weekdays.join("、")}・${times[0]}` : t("orderPage.series.multipleTimes")}</p>
      {nextDate && !historyOnly && <p className="font-semibold text-blue-700">{t("orderPage.series.nextOccurrence")}{nextDate.fullDate}・{nextDate.time}</p>}
    </div>

    <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
      {directionsUrl && <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"><MapPinned size={16} aria-hidden="true" />{t("orderPage.messages.googleMaps")}</a>}
      <button type="button" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded((open) => !open)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700">
        {expanded ? t("orderPage.series.hideDates") : t("orderPage.series.showDates")}
        <ChevronDown size={17} aria-hidden="true" className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
    </div>

    {expanded && <ol id={panelId} className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
      {occurrences.map((order) => {
        const start = formatBookingDateTime(order.start_time, order);
        const end = formatBookingDateTime(order.end_time, order);
        const canCancel = !historyOnly && !cannotCancel.has(order.status) && !order._cancelRequested && !cancellingIds.has(order.id);
        return <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="font-semibold text-slate-800">{start.fullDate}・{start.weekday}</p>
            <p className="mt-0.5 text-sm text-slate-500">{start.time}–{end.time}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusColors[order.status] || "bg-blue-50 text-blue-700"}`}>{getStatusLabel(order.status, t)}</span>
            {canCancel && <button type="button" onClick={() => onCancel(order)} className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-600 transition hover:bg-red-50">{t("orderPage.actions.cancelBooking")}</button>}
          </div>
        </li>;
      })}
    </ol>}
  </li>;
}
