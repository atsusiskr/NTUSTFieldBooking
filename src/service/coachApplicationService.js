import api from "../baseApi";

export const coachApplicationService = {
  async submit(payload) {
    const { data } = await api.post("/coach-applications", payload);
    return data;
  },
};
