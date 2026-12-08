const INVITATION_TYPE = "coach_group_invited";
const INVITATION_REF_TYPE = "coach_group_invitation";

export function isCoachInvitationNotification(notification) {
  return notification?.type === INVITATION_TYPE;
}

export function getCoachInvitationId(notification) {
  if (!isCoachInvitationNotification(notification) || notification.ref_type !== INVITATION_REF_TYPE) {
    return null;
  }

  const id = notification.ref_id;
  return typeof id === "string" && id.trim() ? id.trim() : null;
}
