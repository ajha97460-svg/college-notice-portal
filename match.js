// Decides whether a push subscriber should be told about a notice.
// Empty preference = "everything". A notice with no department/semester is for everyone.
export function matches(sub, notice) {
  if (sub.category && sub.category !== notice.category) return false;
  if (sub.department && notice.department && sub.department !== notice.department) return false;
  if (sub.semester && notice.semester && Number(sub.semester) !== Number(notice.semester)) return false;
  return true;
}
