// يرسل لكل قائد إشعارا يوميا. يُشغَّل تلقائيا من GitHub Actions (مجانا) — راجع .github/workflows/reminders.yml
const admin = require("firebase-admin");
const { BUILTIN_VERSES, verseOfDay } = require("./verses");

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || "{}");
if (!sa.project_id) { console.error("Missing FIREBASE_SERVICE_ACCOUNT secret"); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore();
const FORCE = process.env.FORCE === "true";
const SEND_HOUR = Number(process.env.SEND_HOUR || 8);
const TZ = "Asia/Jerusalem";
const DAY = 86400000;
const [owner, repo] = (process.env.GITHUB_REPOSITORY || "/").split("/");
const APP_URL = process.env.APP_URL || `https://${owner.toLowerCase()}.github.io/${repo}/`;

const jParts = (d = new Date()) => Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
  .formatToParts(d).map((p) => [p.type, p.value]));
const dayKey = (iso) => { const p = jParts(new Date(iso)); return Date.UTC(+p.year, p.month - 1, +p.day); };
const daysSince = (iso, today) => (iso ? Math.floor((today - dayKey(iso)) / DAY) : Infinity);
function daysToBirthday(bd, today) {
  if (!bd) return Infinity;
  const [, m, d] = bd.split("-").map(Number); const y = new Date(today).getUTCFullYear();
  let t = Date.UTC(y, m - 1, d); if (t < today) t = Date.UTC(y + 1, m - 1, d);
  return Math.round((t - today) / DAY);
}
const first = (n) => String(n || "").split(" ")[0];
const names = (a, max = 3) => a.slice(0, max).map((y) => first(y.name)).join("، ") + (a.length > max ? ` و${a.length - max} آخرين` : "");
const toIso = (v) => (v && v.toDate ? v.toDate().toISOString() : v);

function buildDigest(leader, data, today) {
  const st = data.settings; const fu = st.followupDays || 7; const pr = st.prayDays || 7;
  const active = data.youth.filter((y) => y.active !== false);
  const mine = active.filter((y) => y.leaderId === leader.id);
  const bToday = active.filter((y) => daysToBirthday(y.birthday, today) === 0);
  const bTomorrow = active.filter((y) => daysToBirthday(y.birthday, today) === 1);
  const prayFor = mine.filter((y) => daysSince(y.lastPrayedAt, today) >= pr);
  const follow = mine.filter((y) => daysSince(y.lastContactAt, today) >= fu).sort((a, b) => daysSince(b.lastContactAt, today) - daysSince(a.lastContactAt, today));
  const now = Date.now();
  const meets = data.meetings.filter((m) => { const t = new Date(m.startsAt).getTime(); return t >= now && t < now + 40 * 3600000; });
  const lines = [];
  if (bToday.length) lines.push(`🎂 عيد ميلاد اليوم: ${names(bToday)} — أرسل تهنئة!`);
  if (bTomorrow.length) lines.push(`🎈 غدا عيد ميلاد: ${names(bTomorrow)}`);
  for (const m of meets) {
    const when = new Intl.DateTimeFormat("ar-u-nu-latn", { timeZone: TZ, weekday: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(m.startsAt));
    lines.push(`📅 صلِّ لأجل «${m.title}» ${when}`);
  }
  if (prayFor.length) lines.push(`🙏 صلِّ اليوم لأجل: ${names(prayFor)}`);
  if (follow.length) lines.push(`💬 تواصل مع: ${names(follow)}`);
  const verse = verseOfDay([...data.verses, ...BUILTIN_VERSES], new Date(today));
  const title = `صباح الخير ${first(leader.name)} 🌿`;
  if (!lines.length) return { title, body: `«${verse.text}» (${verse.ref})\nأرسلها لأحد شبابك كتشجيع.` };
  lines.push(`📖 آية اليوم: ${verse.ref}`);
  return { title, body: lines.join("\n") };
}

async function sendTo(uid, tokens, msg) {
  if (!tokens || !tokens.length) return 0;
  const res = await admin.messaging().sendEachForMulticast({
    tokens, notification: msg,
    webpush: { fcmOptions: { link: APP_URL + "#today" }, notification: { icon: APP_URL + "icons/icon-192.png", dir: "rtl", lang: "ar" } },
  });
  const bad = [];
  res.responses.forEach((r, i) => { const c = r.error && r.error.code;
    if (["messaging/registration-token-not-registered", "messaging/invalid-registration-token", "messaging/invalid-argument"].includes(c)) bad.push(tokens[i]); });
  if (bad.length) await db.doc(`tokens/${uid}`).update({ tokens: admin.firestore.FieldValue.arrayRemove(...bad) });
  return res.successCount;
}

(async () => {
  const p = jParts();
  const todayStr = `${p.year}-${p.month}-${p.day}`;
  const today = Date.UTC(+p.year, p.month - 1, +p.day);
  const guard = db.doc("system/reminders");
  if (!FORCE) {
    if (+p.hour < SEND_HOUR) return console.log(`Too early in Jerusalem (${p.hour}:00) — skipping.`);
    const g = await guard.get();
    if (g.exists && g.data().lastDate === todayStr) return console.log("Already sent today — skipping.");
  }
  const cols = ["users", "youth", "meetings", "prayers", "verses", "settings", "tokens"];
  const snaps = await Promise.all(cols.map((c) => db.collection(c).get()));
  const rows = (s) => s.docs.map((d) => { const o = { id: d.id, ...d.data() }; for (const k in o) o[k] = toIso(o[k]); return o; });
  const data = { users: rows(snaps[0]), youth: rows(snaps[1]), meetings: rows(snaps[2]), prayers: rows(snaps[3]), verses: rows(snaps[4]),
    settings: rows(snaps[5]).find((x) => x.id === "app") || {}, tokens: Object.fromEntries(snaps[6].docs.map((d) => [d.id, d.data().tokens || []])) };
  let sent = 0;
  for (const leader of data.users.filter((u) => u.active !== false)) {
    try { sent += await sendTo(leader.id, data.tokens[leader.id], buildDigest(leader, data, today)); }
    catch (e) { console.error("send failed", leader.id, e.message); }
  }
  await guard.set({ lastDate: todayStr, sent, at: new Date().toISOString() });
  console.log(`Sent ${sent} notifications to ${data.users.length} leaders.`);
})().catch((e) => { console.error(e); process.exit(1); });

module.exports = { buildDigest };
