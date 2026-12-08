const sessionStart = (session) => new Date(session?.start_at).getTime();

export function getCourseSessions(enrollment) {
  const sessions = enrollment?.course?.sessions;
  return Array.isArray(sessions)
    ? sessions.filter((session) => session?.status !== "cancelled" && Number.isFinite(sessionStart(session)))
      .sort((a, b) => sessionStart(a) - sessionStart(b))
    : [];
}

export function getCourseOrderStart(enrollment, now = Date.now()) {
  const sessions = getCourseSessions(enrollment);
  const upcoming = sessions.find((session) => sessionStart(session) > now);
  if (upcoming) return sessionStart(upcoming);
  if (sessions.length) return sessionStart(sessions[0]);
  const next = new Date(enrollment?.course?.next_session_at).getTime();
  if (Number.isFinite(next) && next > now) return next;
  const firstValue = enrollment?.course?.first_session_at;
  const first = firstValue ? new Date(firstValue).getTime() : NaN;
  return Number.isFinite(first) ? first : NaN;
}

export function getCourseOrderEnd(enrollment) {
  const sessions = getCourseSessions(enrollment);
  const last = sessions[sessions.length - 1];
  const end = new Date(last?.end_at || last?.start_at || enrollment?.course?.last_session_at).getTime();
  return Number.isFinite(end) ? end : NaN;
}

export function isCourseOrderExpired(enrollment, now = Date.now()) {
  const end = getCourseOrderEnd(enrollment);
  return Number.isFinite(end) && end <= now;
}

export function sortCourseOrders(enrollments, now = Date.now(), historical = false) {
  return [...enrollments].sort((a, b) => {
    const aTime = historical ? getCourseOrderEnd(a) : getCourseOrderStart(a, now);
    const bTime = historical ? getCourseOrderEnd(b) : getCourseOrderStart(b, now);
    if (!Number.isFinite(aTime)) return Number.isFinite(bTime) ? 1 : 0;
    if (!Number.isFinite(bTime)) return -1;
    return historical ? bTime - aTime : aTime - bTime;
  });
}
