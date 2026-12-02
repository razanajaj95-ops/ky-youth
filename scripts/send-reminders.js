// يرسل للخدام التذكيرات حسب إعدادات كل واحد. يُشغَّل تلقائيا من GitHub Actions كل نصف ساعة (مجانا).
// كل نوع تذكير له إعداد خاص في التطبيق (المزيد): أعياد الميلاد، الصلاة، التواصل، لقاء الشبيبة.
const { BUILTIN_VERSES, verseOfDay } = require("./verses");
const FORCE = process.env.FORCE === "true";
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
const first = (n) => String(n || "").split("@")[0].split(" ")[0];
const names = (a, max = 3) => a.slice(0, max).map((y) => first(y.name)).join("، ") + (a.length > max ? ` و${a.length - max} آخرين` : "");
const toIso = (v) => (v && v.toDate ? v.toDate().toISOString() : v);

const daysBetween = (a, b) => Math.round((Date.UTC(...b.split("-").map((x, i) => i === 1 ? x - 1 : +x)) - Date.UTC(...a.split("-").map((x, i) => i === 1 ? x - 1 : +x))) / DAY);
// هل حان موعد التذكير؟ يُرسل مرة كل N أيام حسب اختيار الخادم (وليس كل يوم)
const intervalDue = (last, todayStr, n) => !last || daysBetween(last, todayStr) >= n;
const days = (leader, st, key) => Number(leader[key] || st[key] || 7);

// تذكير الصلاة: فقط من حان وقت الصلاة لأجلهم من المعيّنين لهذا الخادم + آية اليوم
function buildPrayDigest(leader, data, today) {
  const st = data.settings; const pr = days(leader, st, "prayDays");
  const active = data.youth.filter((y) => y.active !== false);
  const mine = active.filter((y) => y.leaderId === leader.id);
  const prayFor = mine.filter((y) => daysSince(y.lastPrayedAt, today) >= pr);
  const lines = [];
  if (prayFor.length) lines.push(`🙏 صلِّ اليوم لأجل: ${names(prayFor)}`);
  const verse = verseOfDay([...data.verses, ...BUILTIN_VERSES], new Date(today));
  const title = `سلام الرب معك يا ${first(leader.name)} 🌿`;
  if (!lines.length) return null; // لا يوجد ما يُذكَّر به — لا إشعار
  lines.push(`📖 آية اليوم: ${verse.ref}`);
  return { title, body: lines.join("\n") };
}

// تذكير عيد الميلاد: لكل الخدام، عن كل أفراد الشبيبة والخدام الذين عيد ميلادهم اليوم
function buildBirthdayDigest(data, today, me) {
  const isToday = (p) => p.active !== false && daysToBirthday(p.birthday, today) === 0;
  const age = (bd) => { const y = +String(bd).split("-")[0]; return y ? ` (${new Date(today).getUTCFullYear() - y} سنة)` : ""; };
  const youth = data.youth.filter(isToday).map((y) => y.name + age(y.birthday));
  const leaders = data.users.filter((u) => isToday(u) && u.id !== me.id).map((u) => `الخادم ${u.name}`);
  const lines = [];
  if (isToday(me)) lines.push(`كل عام وأنت بخير يا ${first(me.name)}! 🎉 الرب يباركك ويحفظك.`);
  const all = [...leaders, ...youth];
  if (all.length) lines.push(`اليوم عيد ميلاد ${all.join("، ")}.\nأرسل تهنئة وبركة 🎉`);
  if (!lines.length) return null;
  return { title: isToday(me) && !all.length ? "🎂 عيد ميلاد سعيد!" : "🎂 عيد ميلاد اليوم", body: lines.join("\n") };
}

// تذكير لقاء الشبيبة: في يوم اللقاء فقط، لمن فعّل هذا التذكير
function buildMeetingDigest(data, today) {
  const m = data.meetings.filter((x) => dayKey(x.startsAt) === today).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  if (!m) return null;
  const at = new Intl.DateTimeFormat("ar-u-nu-latn", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(m.startsAt));
  return { title: "📅 لقاء الشبيبة اليوم", body: `اليوم الساعة ${at}${m.topic ? ` — ${m.topic}` : ""}${m.worship ? `\nالتسبيح: ${m.worship}` : ""}\nصلِّ لأجل اللقاء والشبيبة 🙏` };
}

// تذكير التواصل: فقط من حان موعد التواصل معهم من المعيّنين لهذا الخادم
function buildContactDigest(leader, data, today) {
  const fu = days(leader, data.settings, "followupDays");
  const follow = data.youth.filter((y) => y.active !== false && y.leaderId === leader.id && daysSince(y.lastContactAt, today) >= fu)
    .sort((a, b) => daysSince(b.lastContactAt, today) - daysSince(a.lastContactAt, today));
  if (!follow.length) return null;
  return { title: "💬 وقت التواصل", body: `تواصل اليوم مع: ${names(follow, 4)}\nرسالة قصيرة أو اتصال يصنع فرقا.` };
}

async function sendTo(admin, db, uid, tokens, msg) {
  tokens = (tokens || []).slice(-1); // آخر جهاز فقط — حتى لا يصل نفس الإشعار مرتين
  if (!tokens.length) return 0;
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

// يُرجع ما يجب إرساله الآن لكل خادم (بدون إرسال) — كل نوع مرة واحدة على الأكثر في اليوم/الفترة
function plan(data, state, now, force = false) {
  const p = jParts(now);
  const todayStr = `${p.year}-${p.month}-${p.day}`;
  const hour = +p.hour;
  const nowMin = hour * 60 + Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, minute: "2-digit" }).format(now));
  const today = Date.UTC(+p.year, p.month - 1, +p.day);
  const out = [];
  const mark = (kind, id) => { (state[kind] ||= {})[id] = todayStr; };
  for (const L of data.users.filter((u) => u.active !== false)) {
    // 1) عيد الميلاد: يوميا في الوقت المختار (الافتراضي 10:30) فقط إذا كان هناك عيد ميلاد
    if (force || (L.bdayOn !== false && nowMin >= (L.bdayMin ?? 630) && state.sentBirthday?.[L.id] !== todayStr)) {
      mark("sentBirthday", L.id); const m = buildBirthdayDigest(data, today, L); if (m) out.push([L.id, "birthday", m]);
    }
    // 2) الصلاة: مرة كل N أيام حسب اختيار الخادم
    if (force || (L.notifyOn !== false && hour >= (L.notifyHour ?? 8) && intervalDue(state.sent?.[L.id], todayStr, days(L, data.settings, "prayDays")))) {
      const m = buildPrayDigest(L, data, today); if (m) { mark("sent", L.id); out.push([L.id, "pray", m]); }
    }
    // 3) التواصل: مرة كل N أيام حسب اختيار الخادم
    if (force || (L.contactOn !== false && hour >= (L.contactHour ?? 17) && intervalDue(state.sentContact?.[L.id], todayStr, days(L, data.settings, "followupDays")))) {
      const m = buildContactDigest(L, data, today); if (m) { mark("sentContact", L.id); out.push([L.id, "contact", m]); }
    }
    // 4) لقاء الشبيبة: مُطفأ افتراضيا، يوم اللقاء فقط في الوقت المختار
    if (force ? L.meetOn === true : (L.meetOn === true && hour >= (L.meetHour ?? 12) && state.sentMeeting?.[L.id] !== todayStr)) {
      mark("sentMeeting", L.id); const m = buildMeetingDigest(data, today); if (m) out.push([L.id, "meeting", m]);
    }
  }
  return out;
}

async function main() {
  const admin = require("firebase-admin");
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || "{}");
  if (!sa.project_id) { console.error("Missing FIREBASE_SERVICE_ACCOUNT secret"); process.exit(1); }
  admin.initializeApp({ credential: admin.credential.cert(sa) });
  const db = admin.firestore();
  const guardRef = db.doc("system/reminders");
  const g = await guardRef.get();
  const state = { sent: {}, sentContact: {}, sentBirthday: {}, sentMeeting: {}, ...(g.exists ? g.data() : {}) };
  const cols = ["users", "youth", "meetings", "prayers", "verses", "settings", "tokens"];
  const snaps = await Promise.all(cols.map((c) => db.collection(c).get()));
  const rows = (s) => s.docs.map((d) => { const o = { id: d.id, ...d.data() }; for (const k in o) o[k] = toIso(o[k]); return o; });
  const data = { users: rows(snaps[0]), youth: rows(snaps[1]), meetings: rows(snaps[2]), prayers: rows(snaps[3]), verses: rows(snaps[4]),
    settings: rows(snaps[5]).find((x) => x.id === "app") || {}, tokens: Object.fromEntries(snaps[6].docs.map((d) => [d.id, d.data().tokens || []])) };
  const todo = plan(data, state, new Date(), FORCE);
  // نحفظ "تم الإرسال" قبل الإرسال حتى لا يتكرر الإشعار أبدا حتى لو حدث خطأ
  await guardRef.set({ sent: state.sent, sentContact: state.sentContact, sentBirthday: state.sentBirthday, sentMeeting: state.sentMeeting, lastRun: new Date().toISOString() }, { merge: true });
  let delivered = 0;
  for (const [uid, kind, msg] of todo) {
    try { delivered += await sendTo(admin, db, uid, data.tokens[uid], msg); console.log("sent", kind, "to", uid); }
    catch (e) { console.error(kind, "send failed", uid, e.message); }
  }
  console.log(`${todo.length} reminders, ${delivered} delivered.`);
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });

module.exports = { plan, buildPrayDigest, buildContactDigest, buildBirthdayDigest, buildMeetingDigest };
