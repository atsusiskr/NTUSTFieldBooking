import api from "../baseApi";
import { locationService } from "./locationService";

const locationCache = new Map();

export const courseService = {
  async getMyEnrollments() {
    const items = [];
    for (let page = 1; page <= 50; page += 1) {
      const { data } = await api.get("/enrollments", { params: { page, page_size: 100 } });
      const pageItems = Array.isArray(data) ? data : data?.items ?? data?.enrollments;
      if (!Array.isArray(pageItems)) throw new Error("課程報名清單回應格式不正確");
      items.push(...pageItems);

      if (Array.isArray(data) || pageItems.length === 0) break;
      if (data?.has_next === false) break;
      const total = data?.total == null ? NaN : Number(data.total);
      if (Number.isFinite(total) && items.length >= total) break;
      const pageSize = Number(data?.page_size) || 100;
      if (!Number.isFinite(total) && pageItems.length < pageSize && !data?.has_next) break;
    }
    return items;
  },
  async getMyEnrollmentCourses(userId) {
    const enrollments = (await this.getMyEnrollments()).filter((enrollment) =>
      !userId || !enrollment?.user_id || String(enrollment.user_id) === String(userId));
    const details = new Map();
    const courseIds = [...new Set(enrollments.filter((enrollment) =>
      !enrollment.course?.title || !Array.isArray(enrollment.course?.sessions))
      .map((enrollment) => enrollment?.course_id || enrollment?.course?.id).filter(Boolean))];

    for (let index = 0; index < courseIds.length; index += 5) {
      await Promise.all(courseIds.slice(index, index + 5).map(async (id) => {
        try {
          const course = await this.getDetail(id);
          details.set(id, await this.withLocation(course));
        } catch (error) {
          // 報名紀錄仍可顯示；課程詳情暫時無法取得時沿用清單資料。
          console.error(`無法取得已報名課程 ${id} 的詳情:`, error);
        }
      }));
    }

    return enrollments.map((enrollment) => ({
      ...enrollment,
      course: details.get(enrollment.course_id || enrollment.course?.id) || enrollment.course || null,
    }));
  },
  async withLocation(course) {
    if (!course?.location_id) return course;
    const id = String(course.location_id);
    if (!locationCache.has(id)) {
      locationCache.set(id, locationService.getLocationInfo(id).catch((error) => {
        locationCache.delete(id);
        console.error(`無法取得課程場地 ${id} 的資訊:`, error);
        return null;
      }));
    }
    return { ...course, location: await locationCache.get(id) };
  },
  async getList(params) {
    const { data } = await api.get("/courses", { params });
    if (!Array.isArray(data?.items)) throw new Error("課程清單回應格式不正確");
    return data;
  },
  async getAll(params) {
    const items = [];
    for (let page = 1; ; page += 1) {
      const result = await this.getList({ ...params, page, page_size: 100 });
      items.push(...result.items);
      if (result.items.length === 0 || (Number.isInteger(result.total) && items.length >= result.total)
        || result.items.length < 100) return items;
    }
  },
  async getDetail(id) {
    const { data } = await api.get(`/courses/${encodeURIComponent(id)}`);
    if (!data || typeof data !== "object" || !data.id) throw new Error("課程詳情回應格式不正確");
    return data;
  },
  async enroll(id, paymentMethod) {
    const path = `/courses/${encodeURIComponent(id)}/enrollments`;
    const { data } = paymentMethod
      ? await api.post(path, { payment_method: paymentMethod })
      : await api.post(path);
    return data;
  },
};
