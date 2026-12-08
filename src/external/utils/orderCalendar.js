import { formatDateTime } from "../../utils/dateTimeFormat";
import { formatBookingDateTime } from "../../utils/bookingDateTime";
import { getCourseSessions } from "./courseOrderDisplay";

const inactiveStatuses = new Set(["cancelled", "rejected"]);

export const calendarDateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export function getOrderCalendarEntries(bookingOrders = [], pickupOrders = [], courseOrders = []) {
  const toEntry = (order, kind) => {
    if (!order?.start_time || inactiveStatuses.has(order.status)) return null;
    const format = kind === "booking"
      ? (value) => formatBookingDateTime(value, order)
      : formatDateTime;
    const start = format(order.start_time);
    const dateKey = /^\d{4}\/\d{2}\/\d{2}$/.test(start.numericDate)
      ? start.numericDate.replaceAll("/", "-") : null;
    if (!dateKey) return null;
    const end = order.end_time ? format(order.end_time) : null;

    return {
      id: `${kind}-${order.id}`,
      dateKey,
      kind,
      title: kind === "booking"
        ? [order.location?.name, order.resource?.name].filter(Boolean).join(" · ") || "場地預約"
        : order.title || order.pickupGroup?.title || "臨打團",
      location: order.location?.name || "",
      time: start.time,
      endTime: end?.time || "",
      status: order.status,
    };
  };

  const courseEntries = courseOrders.flatMap((enrollment) => {
    if (enrollment.status === "cancelled") return [];
    const course = enrollment.course;
    const sessions = getCourseSessions(enrollment);
    const dates = sessions.length ? sessions : course?.next_session_at
      ? [{ start_at: course.next_session_at, id: "next" }] : [];
    return dates.map((session, index) => {
      const start = formatDateTime(session.start_at);
      const dateKey = /^\d{4}\/\d{2}\/\d{2}$/.test(start.numericDate)
        ? start.numericDate.replaceAll("/", "-") : null;
      if (!dateKey) return null;
      return {
        id: `course-${enrollment.id}-${session.id || index}`,
        dateKey,
        kind: "course",
        title: course?.title || enrollment.course_title || "教練團課程",
        location: course?.location?.name || course?.venue_name || "",
        time: start.time,
        endTime: session.end_at ? formatDateTime(session.end_at).time : "",
        statusLabel: "已報名",
      };
    });
  });

  return [
    ...bookingOrders.map((order) => toEntry(order, "booking")),
    ...pickupOrders.map((order) => toEntry(order, "pickup")),
    ...courseEntries,
  ].filter(Boolean).sort((a, b) => a.dateKey.localeCompare(b.dateKey) || a.time.localeCompare(b.time));
}
