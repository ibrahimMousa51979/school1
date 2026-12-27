// Who may see audience-targeted content (announcements, documents).
export const LEADER_ROLES = ["admin", "school_admin", "vice_principal"];

export function allowedAudiences(role) {
  if (LEADER_ROLES.includes(role)) return null; // null = unrestricted
  if (role === "parent") return ["all", "parents"];
  if (role === "student") return ["all", "students"];
  if (role === "teacher") return ["all", "teachers", "staff"];
  return ["all", "staff"];
}

export function audienceFilter(role) {
  const allowed = allowedAudiences(role);
  return allowed ? { audience: { $in: allowed } } : {};
}

export function canSeeAudience(role, audience = []) {
  const allowed = allowedAudiences(role);
  if (!allowed) return true;
  return audience.some((a) => allowed.includes(a));
}
