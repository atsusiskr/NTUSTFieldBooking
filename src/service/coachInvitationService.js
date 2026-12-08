import api from "../baseApi";

export const coachInvitationService = {
  async accept(invitationId) {
    const { data } = await api.post(`/coach-invitations/${encodeURIComponent(invitationId)}/accept`);
    return data;
  },
};
