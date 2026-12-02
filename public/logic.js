// حسابات التذكيرات (نفس المنطق موجود في functions/index.js للإشعارات اليومية)
export const DAY = 86400000;

export function daysSince(isoStr, now = new Date()) {
  if (!isoStr) return Infinity;
  return Math.floor((startOfDay(now) - startOfDay(new Date(isoStr))) / DAY);
}
export function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); }

// عدد الأيام حتى عيد الميلاد القادم (0 = اليوم)
export function daysToBirthday(bd, now = new Date()) {
  if (!bd) return Infinity;
  const [, m, d] = bd.split("-").map(Number);
  const t = new Date(now.getFullYear(), m - 1, d);
  let diff = Math.round((t - startOfDay(now)) / DAY);
  if (diff < 0) diff = Math.round((new Date(now.getFullYear() + 1, m - 1, d) - startOfDay(now)) / DAY);
  return diff;
}
export function ageOn(bd, now = new Date()) {
  if (!bd) return null;
  const [y, m, d] = bd.split("-").map(Number);
  if (!y) return null; // سنة الميلاد غير معروفة
  let a = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) a--;
  return a;
}

export function computeToday({ youth, meetings, prayers, settings, uid, now = new Date() }) {
  const fu = settings.followupDays || 7, pr = settings.prayDays || 7;
  const active = youth.filter((y) => y.active !== false);
  const mine = active.filter((y) => y.leaderId === uid);
  const birthdaysToday = active.filter((y) => daysToBirthday(y.birthday, now) === 0);
  const birthdaysSoon = active
    .filter((y) => { const d = daysToBirthday(y.birthday, now); return d > 0 && d <= 7; })
    .sort((a, b) => daysToBirthday(a.birthday, now) - daysToBirthday(b.birthday, now));
  const prayFor = mine.filter((y) => daysSince(y.lastPrayedAt, now) >= pr)
    .sort((a, b) => daysSince(b.lastPrayedAt, now) - daysSince(a.lastPrayedAt, now));
  const followUp = mine.filter((y) => daysSince(y.lastContactAt, now) >= fu)
    .sort((a, b) => daysSince(b.lastContactAt, now) - daysSince(a.lastContactAt, now));
  const t0 = startOfDay(now);
  const upcomingMeetings = meetings
    .filter((m) => { const t = new Date(m.startsAt).getTime(); return t >= t0 && t < t0 + 3 * DAY; })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const myIds = new Set(mine.map((y) => y.id));
  const openPrayers = prayers.filter((p) => p.status !== "answered" && myIds.has(p.youthId));
  return { mine, birthdaysToday, birthdaysSoon, prayFor, followUp, upcomingMeetings, openPrayers };
}

// تحويل رقم إسرائيلي محلي (05x) لصيغة دولية لواتساب
export function intlPhone(p) {
  if (!p) return "";
  let d = String(p).replace(/[^\d+]/g, "");
  if (d.startsWith("+")) return d.slice(1);
  if (d.startsWith("00")) return d.slice(2);
  if (d.startsWith("0")) return "972" + d.slice(1);
  return d;
}
export const waLink = (phone, text) => `https://wa.me/${intlPhone(phone)}?text=${encodeURIComponent(text || "")}`;
export const smsLink = (phone, text) => `sms:${phone}${/iPhone|iPad/.test(navigator.userAgent) ? "&" : "?"}body=${encodeURIComponent(text || "")}`;
export const telLink = (phone) => `tel:${phone}`;
