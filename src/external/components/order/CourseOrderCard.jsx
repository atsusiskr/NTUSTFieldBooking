import { useState } from "react";
import { BookOpen, CalendarDays, ChevronDown, MapPinned, UserRound } from "lucide-react";
import { useTranslation } from "../../../locale/i18n";
import { formatDateTime } from "../../../utils/dateTimeFormat";
import { getCourseOrderStart, getCourseSessions } from "../../utils/courseOrderDisplay";

const typeLabels = { trial: "體驗課", single: "單堂課", recurring: "週期課" };
const enrollmentLabels = { active: "已報名", cancelled: "已取消" };
const paymentLabels = {
  not_required: "無需付款", unpaid: "待付款", reported: "已回報轉帳",
  paid: "已付款", refunded: "已退款",
};

export default function CourseOrderCard({ enrollment, now, historical = false, directionsUrl }) {
  const t = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const course = enrollment.course;
  const sessions = getCourseSessions(enrollment);
  const nextTime = getCourseOrderStart(enrollment, now);
  const next = Number.isFinite(nextTime) ? formatDateTime(nextTime) : null;
  const teachers = course?.teachers?.map((teacher) => teacher.display_name).filter(Boolean) || [];
  const coach = teachers.join("、") || course?.owner_name;
  const location = course?.location?.name || course?.venue_name;
  const amount = enrollment.amount_due ?? course?.total_fee;
  const payment = paymentLabels[enrollment.payment_status] || enrollment.payment_status;
  const status = enrollmentLabels[enrollment.status] || enrollment.status || "已報名";
  const title = course?.title || enrollment.course_title || t("orderPage.coachOrders.unknownCourse");
  const panelId = `course-order-${enrollment.id}`;

  return <li className="mx-auto mb-4 w-[95%] rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:w-[50%]">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><BookOpen size={22} aria-hidden="true" /></span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="break-words text-xl font-bold text-slate-900">{title}</h2>
            {course?.course_type && <span className="rounded-md bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700">{typeLabels[course.course_type] || course.course_type}</span>}
          </div>
          {coach && <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><UserRound size={15} aria-hidden="true" />{coach}</p>}
        </div>
      </div>
      <span className={`rounded-lg px-3 py-1 text-sm font-bold ${enrollment.status === "cancelled" ? "bg-slate-100 text-slate-600" : "bg-green-100 text-green-700"}`}>{status}</span>
    </div>

    <div className="mt-4 grid gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
      {next && <p className="flex items-center gap-2"><CalendarDays size={17} className="shrink-0 text-indigo-600" aria-hidden="true" /><span>{t(historical ? "orderPage.coachOrders.courseDate" : "orderPage.coachOrders.nextClass")}{next.fullDate}・{next.time}</span></p>}
      {location && <p>{t("orderPage.messages.location")}{location}</p>}
      {course?.session_count != null && <p>{t("orderPage.coachOrders.sessionCount", { count: course.session_count })}</p>}
      {amount != null && <p>{t("orderPage.coachOrders.amount")}{Number(amount) === 0 ? t("orderPage.coachOrders.free") : `NT$ ${Number(amount).toLocaleString("zh-TW")}`}</p>}
      {payment && <p>{t("orderPage.coachOrders.payment")}{payment}</p>}
    </div>

    <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
      {directionsUrl && <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"><MapPinned size={16} aria-hidden="true" />{t("orderPage.messages.googleMaps")}</a>}
      <button type="button" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded((open) => !open)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-4 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50">
        {expanded ? t("orderPage.coachOrders.hideDetails") : t("orderPage.coachOrders.showDetails")}
        <ChevronDown size={17} aria-hidden="true" className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
    </div>

    {expanded && <div id={panelId} className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-700">
      {course?.description && <p className="mb-3 leading-6">{course.description}</p>}
      {course?.teaching_content && <p className="mb-3 leading-6"><strong className="text-slate-800">{t("orderPage.coachOrders.content")}</strong>{course.teaching_content}</p>}
      <h3 className="font-bold text-slate-900">{t("orderPage.coachOrders.classSchedule")}</h3>
      {sessions.length ? <ol className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">{sessions.map((session, index) => {
        const start = formatDateTime(session.start_at);
        const end = formatDateTime(session.end_at);
        return <li key={session.id || index} className="flex flex-wrap items-center justify-between gap-1 px-3 py-2">
          <span>{start.fullDate}・{start.weekday}</span>
          <span className="font-semibold text-slate-800">{start.time}{session.end_at ? `–${end.time}` : ""}</span>
        </li>;
      })}</ol> : <p className="mt-2 text-slate-500">{t("orderPage.coachOrders.scheduleUnavailable")}</p>}
      {!course && <p className="mt-3 text-amber-700">{t("orderPage.coachOrders.detailUnavailable")}</p>}
    </div>}
  </li>;
}
