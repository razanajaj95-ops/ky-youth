import { createBackend, DEMO } from "./data.js";
import { BUILTIN_VERSES, BIRTHDAY_VERSE, verseOfDay } from "./verses.js";
import { computeToday, daysSince, daysToBirthday, ageOn, waLink, smsLink, telLink } from "./logic.js";

const $ = (sel, el = document) => el.querySelector(sel);
const app = $("#app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LOC = "ar-u-nu-latn";
const fmtDate = (iso, o = { day: "numeric", month: "long" }) => (iso ? new Intl.DateTimeFormat(LOC, o).format(new Date(iso)) : "");
const fmtDT = (iso) => fmtDate(iso, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const first = (n) => String(n || "").split("@")[0].split(" ")[0];
const fmtBday = (bd) => { if (!bd) return ""; const [y, m, d] = bd.split("-").map(Number); return new Intl.DateTimeFormat(LOC, { day: "numeric", month: "long" }).format(new Date(2000, m - 1, d)) + (y ? ` ${y}` : ""); };
const fmtBdayShort = (bd) => { if (!bd) return ""; const [, m, d] = bd.split("-").map(Number); return new Intl.DateTimeFormat(LOC, { day: "numeric", month: "long" }).format(new Date(2000, m - 1, d)); };
const timeLabel = (m) => { const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, "0"); return `${h > 12 ? h - 12 : h}:${mm} ${h < 12 ? "صباحا" : h < 17 ? "ظهرا" : "مساء"}`; };
const hourLabel = (h) => `${h > 12 ? h - 12 : h}:00 ${h < 12 ? "صباحا" : h < 17 ? "ظهرا" : "مساء"}`;
const ago = (iso) => {
  const d = daysSince(iso);
  if (d === Infinity) return "لم يُسجَّل بعد";
  if (d === 0) return "اليوم";
  if (d === 1) return "أمس";
  if (d === 2) return "قبل يومين";
  return d <= 10 ? `قبل ${d} أيام` : `قبل ${d} يوما`;
};

// --------------------------------------------------------------------- Icons
const P = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  book: '<path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5z"/><path d="M12 6v14"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  chat: '<path d="M21 12a8.5 8.5 0 0 1-12.4 7.6L3 21l1.4-5.6A8.5 8.5 0 1 1 21 12z"/>',
  wa: '<path d="M21 12a8.5 8.5 0 0 1-12.4 7.6L3 21l1.4-5.6A8.5 8.5 0 1 1 21 12z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8c-1-.4-2.3-1.7-2.7-2.7l.8-1-1-2z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
  heart: '<path d="M12 20s-7.5-4.6-9.2-9.3C1.6 7.3 3.8 4 7.2 4c2 0 3.4 1.1 4.8 2.8C13.4 5.1 14.8 4 16.8 4c3.4 0 5.6 3.3 4.4 6.7C19.5 15.4 12 20 12 20z"/>',
  cake: '<path d="M4 21h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z"/><path d="M4 16c1.5 1 3 1 4 0s2.5-1 4 0 3 1 4 0 2.5-1 4 0"/><path d="M12 12V8"/><path d="M12 5.5c.8 0 1.2-.7 1.2-1.3S12 2 12 2s-1.2 1.6-1.2 2.2.4 1.3 1.2 1.3z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chev: '<path d="m15 6-6 6 6 6"/>',
  back: '<path d="m9 6 6 6-6 6"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/>',
  note: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  send: '<path d="M3 3 14 14"/><path d="m3 3 7 18 4-7 7-4z"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/>',
  logout: '<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3"/><path d="m14 8 4 4-4 4M18 12H8"/>',
  install: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  coffee: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3"/>',
  house: '<path d="M4 11 12 4l8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
};
const ic = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
const LOG_TYPES = { text: ["chat", "رسالة"], call: ["phone", "مكالمة"], meet: ["coffee", "لقاء شخصي"], visit: ["house", "زيارة"], prayed: ["heart", "صلاة"], other: ["note", "ملاحظة"] };

const S = { me: null, uid: null, users: [], youth: [], meetings: [], prayers: [], verses: [], invites: [], settings: [] };
let B;
const settings = () => S.settings.find((x) => x.id === "app") || { followupDays: 7, prayDays: 7, groupName: "شبيبة الكنيسة المعمدانية" };
const FREQ = [[1, "كل يوم"], [2, "كل يومين"], [3, "كل 3 أيام"], [7, "كل أسبوع"], [14, "كل أسبوعين"], [30, "كل شهر"]];
const prefDays = (u, key) => Number((u && u[key]) || settings()[key] || 7);
const myPrefs = () => ({ prayDays: prefDays(S.me, "prayDays"), followupDays: prefDays(S.me, "followupDays") });
const isAdmin = () => S.me?.role === "admin";
const userName = (id) => S.users.find((u) => u.id === id)?.name || "—";
const allVerses = () => [...S.verses.map((v) => ({ ...v, custom: true })), ...BUILTIN_VERSES];
const todayVerse = () => verseOfDay(allVerses());
const canEditYouth = (y) => isAdmin() || !y || y.leaderId === S.uid;
const PALETTE = ["#7a2e2e", "#3a3d41", "#a8742e", "#5b6066", "#a83434", "#4b5a5e"];
const avatar = (name, cls = "") => {
  let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `<div class="avatar ${cls}" style="--c:${PALETTE[h % PALETTE.length]}">${esc(first(name).slice(0, 1))}</div>`;
};

// --------------------------------------------------------------------- UI helpers
function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.classList.add("show"), 10);
  setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 300); }, 2600);
}
function sheet(html, mount) {
  const wrap = document.createElement("div");
  wrap.className = "sheet-wrap";
  wrap.innerHTML = `<div class="sheet" role="dialog"><div class="grab"></div><button class="sheet-x" data-close aria-label="إغلاق">${ic("x")}</button>${html}</div>`;
  document.body.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add("open"));
  const close = () => { wrap.classList.remove("open"); setTimeout(() => { wrap.remove(); rerender(); }, 250); };
  wrap.addEventListener("click", (e) => { if (e.target === wrap || e.target.closest("[data-close]")) close(); });
  mount && mount(wrap, close);
  return close;
}
function confirmSheet(msg, onYes, yesLabel = "نعم، احذف") {
  sheet(`<p class="confirm-msg">${esc(msg)}</p><div class="row gap"><button class="btn danger grow" data-yes>${yesLabel}</button><button class="btn ghost grow" data-close>إلغاء</button></div>`,
    (w, close) => $("[data-yes]", w).onclick = async () => { close(); await onYes(); });
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast("تم النسخ ✓"); } catch { toast("تعذّر النسخ"); }
}
const contactBtns = (phone, text) => phone ? `<div class="cbtns">
  <a class="cbtn wa" href="${waLink(phone, text)}" target="_blank" rel="noopener" aria-label="واتساب">${ic("wa")}<span>واتساب</span></a>
  <a class="cbtn" href="${telLink(phone)}" aria-label="اتصال">${ic("phone")}<span>اتصال</span></a>
  <a class="cbtn" href="${smsLink(phone, text)}" aria-label="رسالة">${ic("mail")}<span>SMS</span></a></div>` : `<span class="muted small">لا يوجد رقم هاتف</span>`;
const secH = (icon, title, count, tone = "") => `<div class="sec-h"><span class="sec-ic ${tone}">${ic(icon)}</span><h2>${title}</h2>${count ? `<span class="count">${count}</span>` : ""}</div>`;
const msgFollow = (y) => `سلام الرب معك يا ${first(y.name)} 😊 حبيت أطمّن عليك، كيف حالك؟ في شي تحب نصلي لأجله؟`;
const msgBirthday = (y) => `كل عام وأنت بخير يا ${first(y.name)}! 🎉 الرب يباركك ويحفظك في سنتك الجديدة.\n\n"${BIRTHDAY_VERSE.text}"\n(${BIRTHDAY_VERSE.ref})`;
const msgVerse = (y, v) => `${y ? `سلام الرب معك يا ${first(y.name)} 🌿\n` : "سلام الرب معكم 🌿\n"}"${v.text}"\n(${v.ref})`;

// --------------------------------------------------------------------- Router
const routes = { today: viewToday, youth: viewYouthList, y: viewYouth, meetings: viewMeetings, m: viewMeeting, verses: viewVerses, more: viewMore, admin: viewAdmin };
function route() {
  if (!S.me) return;
  const [name, id] = (location.hash.slice(1) || "today").split("-");
  const fn = routes[name] && !(name === "admin" && !isAdmin()) ? routes[name] : viewToday;
  document.body.dataset.view = routes[name] ? name : "today";
  $("#main").innerHTML = fn(id) || "";
  const tab = { y: "youth", m: "meetings", admin: "more" }[name] || name;
  document.querySelectorAll(".tabbar a").forEach((a) => a.classList.toggle("on", a.dataset.tab === tab));
}
let renderQueued = false;
function rerender() {
  if (renderQueued) return; renderQueued = true;
  requestAnimationFrame(() => { renderQueued = false; const y = window.scrollY; route(); window.scrollTo(0, y); });
}
window.addEventListener("hashchange", () => { document.querySelectorAll(".sheet-wrap").forEach((w) => w.remove()); route(); window.scrollTo(0, 0); });

// --------------------------------------------------------------------- Shell
function shell() {
  const tab = (t, icon, label) => `<a href="#${t}" data-tab="${t}">${ic(icon)}<span>${label}</span></a>`;
  app.innerHTML = `
    <header class="top"><img src="img/mark.png" alt="" class="top-mark"><div class="grow"><div class="title">${esc(settings().groupName)}</div>
      <div class="sub">الكنيسة الإنجيلية المعمدانية · كفرياسيف</div></div>
      ${DEMO ? `<span class="demo-pill">تجربة</span>` : ""}</header>
    <main id="main"></main>
    <nav class="tabbar">${tab("today", "home", "اليوم")}${tab("youth", "users", "الشبيبة")}${tab("meetings", "calendar", "اللقاءات")}${tab("verses", "book", "آيات")}${tab("more", "more", "المزيد")}</nav>`;
  route();
}

// --------------------------------------------------------------------- Today
function viewToday() {
  const T = computeToday({ youth: S.youth, meetings: S.meetings, prayers: S.prayers, settings: myPrefs(), uid: S.uid });
  const v = todayVerse();
  const doneToday = T.mine.filter((y) => daysSince(y.lastPrayedAt) === 0).length + T.mine.filter((y) => daysSince(y.lastContactAt) === 0).length;
  const remaining = T.prayFor.length + T.followUp.length;
  const total = doneToday + remaining; const pct = total ? Math.round((doneToday / total) * 100) : 100;
  const pushOff = !DEMO && "Notification" in window && Notification.permission !== "granted";
  const prayersOf = (id) => T.openPrayers.filter((p) => p.youthId === id);
  const hour = new Date().getHours();
  const greet = hour < 12 ? "صباح الخير" : hour < 17 ? "نهارك سعيد" : "مساء الخير";
  return `
    <section class="hero">
      <div class="hero-txt"><div class="eyebrow">${esc(fmtDate(new Date().toISOString(), { weekday: "long", day: "numeric", month: "long" }))}</div>
        <h1>${greet}، ${esc(S.me.name)}</h1>
        ${remaining ? `<p>لديك <b>${remaining}</b> ${remaining === 1 ? "مهمة" : "مهام"} رعاية اليوم</p>` : ""}</div>
      <div class="ring" style="--p:${pct}"><div><b>${doneToday}</b><span>/ ${total}</span></div></div>
      <div class="hero-stats">
        <div><b>${T.birthdaysToday.length + S.users.filter((u) => u.active !== false && u.id !== S.uid && daysToBirthday(u.birthday) === 0).length}</b><span>${ic("cake")} أعياد ميلاد</span></div>
        <div><b>${T.prayFor.length}</b><span>${ic("heart")} للصلاة</span></div>
        <div><b>${T.followUp.length}</b><span>${ic("chat")} للتواصل</span></div>
      </div>
    </section>
    ${pushOff ? `<a class="banner" href="#more">${ic("bell")}<span>فعّل الإشعارات لتصلك التذكيرات اليومية</span>${ic("chev")}</a>` : ""}

    <section class="verse">
      <div class="verse-top"><span class="eyebrow gold">آية اليوم</span><span class="qmark">”</span></div>
      <p class="vtext">${esc(v.text)}</p><div class="vref">${esc(v.ref)}</div>
      <div class="row gap"><button class="btn light" data-act="send-verse" data-ref="${esc(v.ref)}">${ic("send")} أرسلها للشبيبة</button>
      <button class="btn glass" data-act="copy-verse" data-ref="${esc(v.ref)}">${ic("copy")} نسخ</button></div>
    </section>

    ${T.birthdaysToday.map((y) => `<section class="bday">
      <div class="confetti"></div>
      <div class="row">${avatar(y.name, "lg ring-gold")}<div class="grow"><div class="eyebrow gold">عيد ميلاد اليوم</div>
        <a href="#y-${y.id}" class="bname">${esc(y.name)}</a><div class="small soft">${ageOn(y.birthday) != null ? `يكمل ${ageOn(y.birthday)} سنة · ` : ""}الخادم: ${esc(userName(y.leaderId))}</div></div>${ic("cake", "big")}</div>
      ${y.phone ? `<a class="btn light block" href="${waLink(y.phone, msgBirthday(y))}" target="_blank" rel="noopener">${ic("wa")} أرسل تهنئة مع بركة</a>` : ""}
    </section>`).join("")}
    ${S.users.filter((u) => u.active !== false && daysToBirthday(u.birthday) === 0).map((u) => u.id === S.uid ? `<section class="bday">
      <div class="confetti"></div><div class="row">${avatar(u.name, "lg ring-gold")}<div class="grow"><div class="eyebrow gold">عيد ميلاد سعيد!</div>
        <div class="bname">كل عام وأنت بخير يا ${esc(first(u.name))} 🎉</div><div class="small soft">الرب يباركك ويحفظك ويستخدمك في خدمته.</div></div>${ic("cake", "big")}</div></section>`
      : `<section class="bday">
      <div class="confetti"></div><div class="row">${avatar(u.name, "lg ring-gold")}<div class="grow"><div class="eyebrow gold">عيد ميلاد خادم اليوم</div>
        <div class="bname">${esc(u.name)}</div><div class="small soft">${ageOn(u.birthday) != null ? `يكمل ${ageOn(u.birthday)} سنة · ` : ""}من فريق الخدام</div></div>${ic("cake", "big")}</div>
      ${u.phone ? `<a class="btn light block" href="${waLink(u.phone, msgBirthday(u))}" target="_blank" rel="noopener">${ic("wa")} أرسل تهنئة مع بركة</a>` : ""}
    </section>`).join("")}

    ${T.upcomingMeetings.length ? `${secH("calendar", "صلِّ لأجل اللقاء", "", "red")}<div class="card">${T.upcomingMeetings.map((m) => `
      ${schedRow(m)}`).join("")}
      <p class="hint">${ic("heart")} صلِّ أن يعمل الروح القدس في قلوب الشبيبة، وأن يعطي الرب الخدام حكمة، وأن يحضر الجميع.</p></div>` : ""}

    ${secH("heart", "صلِّ اليوم لأجل", T.prayFor.length, "red")}
    <div class="card">${T.prayFor.length ? T.prayFor.map((y) => `
      <div class="person">${avatar(y.name)}<div class="grow"><a href="#y-${y.id}" class="name">${esc(y.name)}</a>
        <div class="meta">آخر صلاة: ${ago(y.lastPrayedAt)}</div>
        ${prayersOf(y.id).map((p) => `<div class="req">${esc(p.text)}</div>`).join("")}</div>
        <button class="btn-pray" data-act="prayed" data-id="${y.id}">${ic("check")}صلّيت</button></div>`).join("")
      : empty("heart", "صلّيت لأجل كل أفراد مجموعتك مؤخرا", "الرب يسمع ويستجيب")}</div>

    ${secH("chat", "تواصل مع", T.followUp.length)}
    <div class="card">${T.followUp.length ? T.followUp.map((y) => `
      <div class="person col"><div class="row">${avatar(y.name)}<div class="grow"><a href="#y-${y.id}" class="name">${esc(y.name)}</a>
        <div class="meta"><span class="dot warn"></span>آخر تواصل: ${ago(y.lastContactAt)}</div></div>
        <button class="btn small ghost" data-act="log" data-id="${y.id}">${ic("check")} تم</button></div>
        ${contactBtns(y.phone, msgFollow(y))}</div>`).join("")
      : empty("check", "تواصلت مع الجميع مؤخرا", "الرب يقوّيك في خدمتك")}</div>

    ${T.birthdaysSoon.length ? `${secH("cake", "أعياد ميلاد قريبة", "", "gold")}<div class="card">${T.birthdaysSoon.map((y) => {
      const d = daysToBirthday(y.birthday);
      return `<a class="person link" href="#y-${y.id}">${avatar(y.name)}<div class="grow"><div class="name">${esc(y.name)}</div>
        <div class="meta">${esc(fmtBdayShort(y.birthday))}</div></div><span class="pill gold">${d === 1 ? "غدا" : `بعد ${d} أيام`}</span></a>`; }).join("")}</div>` : ""}

    ${!T.mine.length ? `<div class="card">${empty("users", "لم يُعيَّن لك أحد من الشبيبة بعد", isAdmin() ? `<a href="#youth">أضف الشبيبة الآن</a>` : "اطلب من المسؤول أن يعيّن لك أفرادا من الشبيبة.")}</div>` : ""}`;
}
const empty = (icon, title, sub) => `<div class="empty">${ic(icon)}<b>${title}</b><span>${sub}</span></div>`;
const pastMeetings = () => S.meetings.filter((m) => new Date(m.startsAt) <= Date.now()).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
const attStat = (yid) => { const pm = pastMeetings().slice(0, 6); if (!pm.length) return "";
  const n = pm.filter((m) => (m.attendance || {})[yid]).length; return `<div><span>حضور اللقاءات</span><b>${n} من ${pm.length}</b></div>`; };
const dateBox = (iso) => `<div class="datebox"><b>${new Date(iso).getDate()}</b><span>${esc(fmtDate(iso, { month: "short" }))}</span></div>`;

// --------------------------------------------------------------------- Youth
let youthFilter = "mine", youthQuery = "";
function viewYouthList() {
  const fuOf = (y) => prefDays(S.users.find((u) => u.id === y.leaderId), "followupDays");
  let list = S.youth.filter((y) => y.active !== false);
  if (youthFilter === "mine") list = list.filter((y) => y.leaderId === S.uid);
  if (youthFilter === "inactive") list = S.youth.filter((y) => y.active === false);
  if (youthQuery) list = list.filter((y) => y.name.includes(youthQuery));
  list.sort((a, b) => a.name.localeCompare(b.name, "ar"));
  const f = (k, l) => `<button class="seg ${youthFilter === k ? "on" : ""}" data-act="yfilter" data-k="${k}">${l}</button>`;
  return `
    <div class="page-h"><div><h1>الشبيبة</h1><p>${S.youth.filter((y) => y.active !== false).length} في المجموعة</p></div><button class="btn" data-act="youth-form">${ic("plus")} إضافة</button></div>
    <label class="search">${ic("search")}<input placeholder="ابحث بالاسم…" value="${esc(youthQuery)}" data-input="ysearch"></label>
    <div class="segs">${f("mine", "مجموعتي")}${f("all", "الكل")}${f("inactive", "غير نشط")}</div>
    <div class="card">${list.length ? list.map((y) => {
      const late = daysSince(y.lastContactAt) >= fuOf(y) && y.active !== false;
      return `<a class="person link" href="#y-${y.id}">${avatar(y.name)}
        <div class="grow"><div class="name">${esc(y.name)}</div>
        <div class="meta"><span class="dot ${late ? "warn" : "ok"}"></span>${esc(first(userName(y.leaderId)))}${y.grade ? " · " + esc(y.grade) : ""}${late ? " · يحتاج متابعة" : ""}</div></div>
        ${ic("chev", "dim")}</a>`; }).join("")
      : empty("users", "لا يوجد أحد هنا بعد", youthFilter === "mine" ? "اضغط «إضافة» لإضافة أول عضو في الشبيبة" : "")}</div>`;
}

function viewYouth(id) {
  const y = S.youth.find((x) => x.id === id);
  if (!y) return `<a href="#youth" class="back">${ic("back")} الشبيبة</a>${empty("users", "غير موجود", "")}`;
  const prs = S.prayers.filter((p) => p.youthId === id).sort((a, b) => (a.status === "answered") - (b.status === "answered"));
  setTimeout(() => loadLogs(id), 0);
  const age = ageOn(y.birthday);
  return `
    <a href="#youth" class="back">${ic("back")} الشبيبة</a>
    <section class="profile">
      ${canEditYouth(y) ? `<button class="icon-btn" data-act="youth-form" data-id="${y.id}" aria-label="تعديل">${ic("edit")}</button>` : ""}
      ${avatar(y.name, "xl ring-gold")}
      <h1>${esc(y.name)}</h1>
      <div class="tags">${y.birthday ? `<span>${ic("cake")} ${esc(fmtBdayShort(y.birthday))}${age != null ? ` · ${age} سنة` : ""}</span>` : ""}${y.grade ? `<span>${esc(y.grade)}</span>` : ""}<span>${ic("user")} ${esc(userName(y.leaderId))}</span></div>
      ${contactBtns(y.phone, msgFollow(y))}
    </section>
    <div class="actions3">
      <button data-act="log" data-id="${y.id}"><span>${ic("note")}</span>سجّل تواصل</button>
      <button data-act="prayed" data-id="${y.id}"><span class="red">${ic("heart")}</span>صلّيت لأجله</button>
      <button data-act="send-verse" data-yid="${y.id}"><span class="gold">${ic("book")}</span>أرسل آية</button>
    </div>
    <div class="kv"><div><span>آخر تواصل</span><b>${ago(y.lastContactAt)}</b></div><div><span>آخر صلاة</span><b>${ago(y.lastPrayedAt)}</b></div>${attStat(y.id)}</div>
    ${y.notes || y.parentPhone ? `<div class="card pad">${y.notes ? `<div class="label">ملاحظات</div><p class="notes">${esc(y.notes)}</p>` : ""}
      ${y.parentPhone ? `<div class="label">ولي الأمر</div><div class="row between"><span>${esc(y.parentName || "")}</span><a class="pill" href="${telLink(y.parentPhone)}">${ic("phone")} ${esc(y.parentPhone)}</a></div>` : ""}</div>` : ""}
    <div class="sec-h"><span class="sec-ic red">${ic("heart")}</span><h2>طلبات الصلاة</h2><button class="btn small ghost push" data-act="prayer-form" data-yid="${y.id}">${ic("plus")} طلب</button></div>
    <div class="card">${prs.length ? prs.map((p) => `<div class="person ${p.status === "answered" ? "done" : ""}"><div class="grow"><div>${esc(p.text)}</div>
        <div class="meta">${esc(fmtDate(p.createdAt))}${p.status === "answered" ? " · استُجيبت 🙌" : ""}</div></div>
        ${p.status !== "answered" ? `<button class="btn small ghost" data-act="answered" data-id="${p.id}">استُجيبت</button>` : `<button class="icon-btn plain" data-act="del-prayer" data-id="${p.id}" aria-label="حذف">${ic("x")}</button>`}</div>`).join("")
      : empty("heart", "لا توجد طلبات بعد", "اسأله: كيف أصلي لأجلك هذا الأسبوع؟")}</div>
    ${secH("note", "سجل المتابعة")}
    <div class="card"><div id="logs" class="timeline"><p class="muted small">جار التحميل…</p></div></div>`;
}
async function loadLogs(id) {
  const el = $("#logs"); if (!el) return;
  const logs = await B.listLogs(id).catch(() => []);
  el.innerHTML = logs.length ? logs.map((l) => { const [i, label] = LOG_TYPES[l.type] || ["note", l.type];
    return `<div class="tl"><span class="tl-ic ${l.type === "prayed" ? "red" : ""}">${ic(i)}</span><div class="grow"><div><b>${label}</b> <span class="meta">· ${esc(fmtDate(l.at, { day: "numeric", month: "short" }))} · ${esc(first(userName(l.by)))}</span></div>
    ${l.note ? `<div class="tl-note">${esc(l.note)}</div>` : ""}</div></div>`; }).join("") : empty("note", "لا يوجد تواصل مسجل بعد", "");
}

function youthForm(id) {
  const y = S.youth.find((x) => x.id === id) || { leaderId: S.uid, active: true };
  const leaders = S.users.filter((u) => u.active !== false);
  sheet(`<h2>${id ? "تعديل البيانات" : "إضافة عضو للشبيبة"}</h2>
    <form class="form">
      <label>الاسم الكامل<input name="name" required value="${esc(y.name)}"></label>
      ${(() => { const [by, bm, bd] = (y.birthday || "--").split("-"); return `<div class="label">تاريخ الميلاد</div><div class="row gap bday-in">
      <label class="grow">اليوم<select name="bd"><option value="">—</option>${Array.from({ length: 31 }, (_, i) => i + 1).map((n) => `<option ${n === +bd ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="grow">الشهر<select name="bm"><option value="">—</option>${Array.from({ length: 12 }, (_, i) => i + 1).map((n) => `<option value="${n}" ${n === +bm ? "selected" : ""}>${new Intl.DateTimeFormat(LOC, { month: "long" }).format(new Date(2000, n - 1, 1))}</option>`).join("")}</select></label>
      <label class="grow">السنة (اختياري)<input name="by" inputmode="numeric" maxlength="4" placeholder="مثال: 2010" value="${+by ? by : ""}"></label></div>`; })()}
      <div class="row gap">
      <label class="grow">الصف<input name="grade" value="${esc(y.grade)}"></label></div>
      <label>رقم الهاتف<input name="phone" type="tel" inputmode="tel" placeholder="05x-xxxxxxx" value="${esc(y.phone)}"></label>
      <div class="row gap"><label class="grow">اسم ولي الأمر<input name="parentName" value="${esc(y.parentName)}"></label>
      <label class="grow">هاتف ولي الأمر<input name="parentPhone" type="tel" value="${esc(y.parentPhone)}"></label></div>
      <label>الخادم المسؤول<select name="leaderId" ${isAdmin() ? "" : "disabled"}>${leaders.map((u) => `<option value="${u.id}" ${u.id === y.leaderId ? "selected" : ""}>${esc(u.name)}</option>`).join("")}</select></label>
      <label>ملاحظات<textarea name="notes" rows="3" placeholder="اهتماماته، وضع العائلة، أمور للمتابعة…">${esc(y.notes)}</textarea></label>
      <label class="switch"><input type="checkbox" name="active" ${y.active !== false ? "checked" : ""}><span></span> نشط في المجموعة</label>
      <button class="btn block">حفظ</button>
      ${id && isAdmin() ? `<button type="button" class="btn ghost danger-text block" data-del>حذف نهائيا</button>` : ""}
    </form>`, (w, close) => {
    $("form", w).onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const bdv = f.get("bd") && f.get("bm") ? `${/^\d{4}$/.test(f.get("by").trim()) ? f.get("by").trim() : "0000"}-${pad(+f.get("bm"))}-${pad(+f.get("bd"))}` : "";
      const data = { name: f.get("name").trim(), birthday: bdv, phone: f.get("phone").trim(), grade: f.get("grade").trim(),
        parentName: f.get("parentName").trim(), parentPhone: f.get("parentPhone").trim(), notes: f.get("notes").trim(),
        active: f.get("active") === "on", leaderId: isAdmin() ? f.get("leaderId") : (y.leaderId || S.uid) };
      try {
        if (id) await B.update("youth", id, data);
        else { const nid = await B.add("youth", { ...data, lastContactAt: null, lastPrayedAt: null }); location.hash = "y-" + nid; }
        close(); toast("تم الحفظ ✓");
      } catch (err) { toast("تعذّر الحفظ: " + (err.code || err.message)); }
    };
    const d = $("[data-del]", w);
    if (d) d.onclick = () => { close(); confirmSheet(`حذف ${y.name} وكل بياناته؟ (يمكنك بدلا من ذلك جعله غير نشط)`, async () => { await B.remove("youth", id); location.hash = "youth"; }); };
  });
}

function logForm(id) {
  const y = S.youth.find((x) => x.id === id);
  sheet(`<h2>تواصلت مع ${esc(first(y.name))}</h2><form class="form">
    <div class="types">${Object.entries(LOG_TYPES).filter(([k]) => k !== "prayed").map(([k, [i, l]], n) => `<label class="type"><input type="radio" name="type" value="${k}" ${n === 0 ? "checked" : ""}><span>${ic(i)}${l}</span></label>`).join("")}</div>
    <label>ملاحظة (اختياري)<textarea name="note" rows="3" placeholder="كيف حاله؟ أي شيء للمتابعة أو الصلاة؟"></textarea></label>
    <button class="btn block">حفظ</button></form>`, (w, close) => {
    $("form", w).onsubmit = async (e) => {
      e.preventDefault(); const f = new FormData(e.target);
      await B.addLog(id, { type: f.get("type"), note: f.get("note").trim() });
      close(); toast("تم التسجيل ✓"); if (location.hash === "#y-" + id) loadLogs(id);
    };
  });
}
function prayerForm(yid) {
  sheet(`<h2>طلب صلاة</h2><form class="form"><label>الطلب<textarea name="text" rows="3" required></textarea></label><button class="btn block">إضافة</button></form>`, (w, close) => {
    $("form", w).onsubmit = async (e) => {
      e.preventDefault();
      await B.add("prayers", { youthId: yid, text: new FormData(e.target).get("text").trim(), status: "open", by: S.uid });
      close(); toast("أُضيف الطلب ✓");
    };
  });
}

// --------------------------------------------------------------------- Verses
function viewVerses() {
  const v = todayVerse();
  return `<div class="page-h"><div><h1>آيات للتشجيع</h1><p>ترجمة فاندايك · أرسل كلمة الرب للشبيبة</p></div>${isAdmin() ? `<button class="btn" data-act="verse-form">${ic("plus")} آية</button>` : ""}</div>
    ${allVerses().map((x) => `<section class="vcard ${x.ref === v.ref ? "today" : ""}">
      ${x.ref === v.ref ? `<span class="pill red">آية اليوم</span>` : ""}
      <p class="vtext">${esc(x.text)}</p><div class="row between"><div class="vref">${esc(x.ref)}</div>
      <div class="row gap"><button class="icon-btn" data-act="copy-verse" data-ref="${esc(x.ref)}" aria-label="نسخ">${ic("copy")}</button>
      ${x.custom && isAdmin() ? `<button class="icon-btn" data-act="del-verse" data-id="${x.id}" aria-label="حذف">${ic("x")}</button>` : ""}
      <button class="btn small" data-act="send-verse" data-ref="${esc(x.ref)}">${ic("send")} أرسل</button></div></div></section>`).join("")}`;
}
function sendVerse(ref, yid) {
  const v = allVerses().find((x) => x.ref === ref) || todayVerse();
  if (yid) {
    const y = S.youth.find((q) => q.id === yid);
    sheet(`<h2>اختر آية لـ${esc(first(y.name))}</h2><div class="pick">${allVerses().map((x) =>
      `<a class="pick-v" href="${waLink(y.phone, msgVerse(y, x))}" target="_blank" rel="noopener"><p>${esc(x.text)}</p><span>${esc(x.ref)}</span></a>`).join("")}</div>`);
    return;
  }
  const mine = S.youth.filter((y) => y.active !== false && y.leaderId === S.uid);
  const others = S.youth.filter((y) => y.active !== false && y.leaderId !== S.uid);
  const row = (y) => `<a class="person link" href="${y.phone ? waLink(y.phone, msgVerse(y, v)) : "#"}" target="_blank" rel="noopener">${avatar(y.name)}<div class="grow name">${esc(y.name)}</div><span class="cbtn wa sm">${ic("wa")}</span></a>`;
  sheet(`<h2>أرسل الآية إلى…</h2><div class="quote-mini">${esc(v.text)}<span>${esc(v.ref)}</span></div>
    <a class="btn ghost block" href="https://wa.me/?text=${encodeURIComponent(msgVerse(null, v))}" target="_blank" rel="noopener">${ic("users")} مشاركة في مجموعة واتساب</a>
    ${mine.length ? `<div class="label mt">مجموعتي</div>${mine.map(row).join("")}` : ""}${others.length ? `<div class="label mt">باقي الشبيبة</div>${others.map(row).join("")}` : ""}`);
}
function verseForm() {
  sheet(`<h2>إضافة آية</h2><form class="form"><p class="hint">يرجى إضافة الآيات من ترجمة فاندايك فقط.</p><label>الشاهد<input name="ref" placeholder="مثال: يوحنا 14: 27" required></label>
    <label>نص الآية<textarea name="text" rows="4" required></textarea></label><button class="btn block">إضافة</button></form>`, (w, close) => {
    $("form", w).onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target);
      await B.add("verses", { ref: f.get("ref").trim(), text: f.get("text").trim() }); close(); toast("أُضيفت الآية ✓"); };
  });
}

// --------------------------------------------------------------------- Meetings
const ROLES = [["worship", "يقود التسبيح", "music"]];
const pad = (n) => String(n).padStart(2, "0");
const toLocalInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
function nextFriday(from = new Date()) {
  const d = new Date(from); d.setHours(18, 30, 0, 0);
  while (d.getDay() !== 5 || d < from) { d.setDate(d.getDate() + 1); d.setHours(18, 30, 0, 0); }
  return d;
}
const lastLocation = () => [...S.meetings].sort((a, b) => b.startsAt.localeCompare(a.startsAt))[0]?.location || "الكنيسة";
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
function schedRow(m) {
  const past = new Date(m.startsAt) <= Date.now();
  const n = Object.values(m.attendance || {}).filter(Boolean).length;
  const role = (k, l, i) => m[k] ? `<span>${ic(i)}${l}: <b>${esc(m[k])}</b></span>` : (past ? "" : `<span class="missing">${ic(i)}${l}: لم يُحدَّد</span>`);
  return `<a class="sched" href="#m-${m.id}">${dateBox(m.startsAt)}
    <div class="grow"><div class="name">${esc(m.topic || m.title)}</div>
    <div class="meta">${esc(fmtDate(m.startsAt, { weekday: "long", hour: "2-digit", minute: "2-digit" }))}</div>
    <div class="roles">${role("worship", "التسبيح", "music")}</div></div>
    ${past ? `<span class="pill okp">${n} حاضر</span>` : ic("chev", "dim")}</a>`;
}
let showPast = false;
function viewMeetings() {
  const now = Date.now() - 3 * 3600000;
  const up = S.meetings.filter((m) => new Date(m.startsAt) >= now).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = S.meetings.filter((m) => new Date(m.startsAt) < now).sort((a, b) => b.startsAt.localeCompare(a.startsAt)).slice(0, 30);
  const byMonth = (list) => { let out = "", cur = ""; for (const m of list) { const k = fmtDate(m.startsAt, { month: "long", year: "numeric" });
    if (k !== cur) { if (cur) out += "</div>"; out += `<div class="month">${esc(k)}</div><div class="card">`; cur = k; } out += schedRow(m); } return out + (cur ? "</div>" : ""); };
  return `<div class="page-h"><div><h1>برنامج اللقاءات</h1><p>كل جمعة الساعة 6:30 مساء</p></div><button class="btn" data-act="meeting-form">${ic("plus")} لقاء</button></div>
    <div class="row gap mb"><button class="btn ghost small grow" data-act="series-form">${ic("repeat")} إضافة عدة لقاءات أسبوعية</button>
</div>
    ${up.length ? byMonth(up) : `<div class="card">${empty("calendar", "لا توجد لقاءات قادمة", "اضغط «إضافة عدة لقاءات أسبوعية» لتعبئة البرنامج")}</div>`}
    ${past.length ? `<button class="btn ghost block" data-act="toggle-past">${showPast ? "إخفاء" : "عرض"} اللقاءات السابقة (${past.length})</button>${showPast ? `<div class="card mt">${past.map(schedRow).join("")}</div>` : ""}` : ""}`;
}
function viewMeeting(id) {
  const m = S.meetings.find((x) => x.id === id);
  if (!m) return empty("calendar", "غير موجود", "");
  const att = m.attendance || {};
  const list = S.youth.filter((y) => y.active !== false).sort((a, b) => a.name.localeCompare(b.name, "ar"));
  const n = list.filter((y) => att[y.id]).length;
  const started = new Date(m.startsAt) <= Date.now();
  const absent = list.filter((y) => !att[y.id]);
  return `<a href="#meetings" class="back">${ic("back")} اللقاءات</a>
    <section class="profile meeting"><button class="icon-btn" data-act="meeting-form" data-id="${m.id}" aria-label="تعديل">${ic("edit")}</button>
      <div class="bigdate">${dateBox(m.startsAt)}</div><h1>${esc(m.topic || m.title)}</h1>
      <div class="tags"><span>${esc(fmtDate(m.startsAt, { weekday: "long", hour: "2-digit", minute: "2-digit" }))}</span>${m.location ? `<span>${ic("pin")} ${esc(m.location)}</span>` : ""}</div>
      <div class="roles-grid one">${ROLES.map(([k, l, i]) => `<div class="${m[k] ? "" : "missing"}">${ic(i)}<span>${l}</span><b>${esc(m[k] || "لم يُحدَّد")}</b></div>`).join("")}</div>
      ${m.notes ? `<div class="mnotes"><span>ملاحظات</span><p>${esc(m.notes)}</p></div>` : ""}</section>
    <div class="sec-h"><span class="sec-ic">${ic("check")}</span><h2>الحضور</h2><span class="count">${n} / ${list.length}</span></div>
    <div class="att-sum"><span class="ok">${ic("check")} حاضر: <b>${n}</b></span><span class="no">${ic("x")} غائب: <b>${list.length - n}</b></span></div>
    <div class="progress"><span style="width:${list.length ? (n / list.length) * 100 : 0}%"></span></div>
    <p class="hint">${ic("check")} اضغط على الاسم لتسجيله حاضرا. من لم يُحدَّد يُعتبر غائبا.</p>
    <div class="card">${list.map((y) => `<label class="person check-row"><input type="checkbox" data-act="attend" data-mid="${m.id}" data-yid="${y.id}" ${att[y.id] ? "checked" : ""}><span class="cb">${ic("check")}</span>
        ${avatar(y.name, "sm")}<span class="grow name">${esc(y.name)}</span><span class="pill ${att[y.id] ? "okp" : ""}">${att[y.id] ? "حاضر" : "غائب"}</span></label>`).join("")}</div>
    ${started && absent.length ? `${secH("chat", "الغائبون — تواصل معهم", absent.length, "red")}<div class="card">${absent.map((y) => `
      <div class="person col"><div class="row">${avatar(y.name, "sm")}<a href="#y-${y.id}" class="grow name">${esc(y.name)}</a><span class="meta">${esc(first(userName(y.leaderId)))}</span></div>
      ${contactBtns(y.phone, `سلام الرب معك يا ${first(y.name)} 😊 اشتقنا لك في لقاء الشبيبة! إن شاء الرب نراك في اللقاء القادم. هل كل شيء بخير؟`)}</div>`).join("")}</div>` : ""}`;
}
function nameList() {
  const names = [...new Set([...S.users.filter((u) => u.active !== false).map((u) => u.name), ...S.youth.filter((y) => y.active !== false).map((y) => y.name)])];
  return `<datalist id="people">${names.map((n) => `<option value="${esc(n)}">`).join("")}</datalist>`;
}
function meetingForm(id) {
  const m = S.meetings.find((x) => x.id === id) || {};
  const local = toLocalInput(m.startsAt ? new Date(m.startsAt) : nextFriday());
  sheet(`<h2>${id ? "تعديل اللقاء" : "لقاء جديد"}</h2><form class="form">
    <label>الموعد<input name="startsAt" type="datetime-local" required value="${local}"></label>
    <label>ماذا سنفعل في اللقاء؟<textarea name="topic" rows="2" placeholder="مثال: دراسة كتاب: الثقة بالله وقت الضيق">${esc(m.topic)}</textarea></label>
    <label>من يقود التسبيح؟<input name="worship" list="people" value="${esc(m.worship)}"></label>
    <label>ملاحظات<textarea name="notes" rows="3">${esc(m.notes)}</textarea></label>${nameList()}
    <button class="btn block">حفظ</button>
    ${id && isAdmin() ? `<button type="button" class="btn ghost danger-text block" data-del>حذف اللقاء</button>` : ""}</form>`, (w, close) => {
    $("form", w).onsubmit = async (e) => {
      e.preventDefault(); const f = new FormData(e.target);
      const data = { startsAt: new Date(f.get("startsAt")).toISOString() };
      for (const k of ["topic", "worship", "notes"]) data[k] = (f.get(k) || "").trim();
      try { if (id) await B.update("meetings", id, data); else await B.add("meetings", { title: "لقاء الشبيبة", location: lastLocation(), ...data, attendance: {} }); close(); toast("تم الحفظ ✓"); }
      catch (err) { toast("تعذّر الحفظ: " + (err.code || err.message)); }
    };
    const d = $("[data-del]", w);
    if (d) d.onclick = () => { close(); confirmSheet("حذف هذا اللقاء؟", async () => { await B.remove("meetings", id); location.hash = "meetings"; }); };
  });
}
function seriesForm() {
  const start = nextFriday();
  sheet(`<h2>إضافة لقاءات أسبوعية</h2><p class="soft small">يضيف لقاء كل أسبوع في نفس اليوم والساعة. بعدها افتح كل لقاء واكتب ماذا ستفعلون ومن يقود التسبيح.</p>
    <form class="form"><label>أول لقاء<input name="start" type="datetime-local" required value="${toLocalInput(start)}"></label>
    <label>عدد الأسابيع<select name="weeks">${[4, 8, 12, 16, 26].map((n) => `<option value="${n}" ${n === 8 ? "selected" : ""}>${n} أسابيع</option>`).join("")}</select></label>
    <button class="btn block">إضافة</button></form>`, (w, close) => {
    $("form", w).onsubmit = async (e) => {
      e.preventDefault(); const f = new FormData(e.target); const d0 = new Date(f.get("start")); let added = 0;
      for (let i = 0; i < +f.get("weeks"); i++) {
        const d = new Date(d0); d.setDate(d.getDate() + 7 * i);
        if (S.meetings.some((m) => sameDay(m.startsAt, d))) continue;
        await B.add("meetings", { title: "لقاء الشبيبة", startsAt: d.toISOString(), location: lastLocation(), topic: "", worship: "", notes: "", attendance: {} });
        added++;
      }
      close(); toast(added ? `أُضيف ${added} لقاءات ✓` : "كل هذه التواريخ موجودة مسبقا");
    };
  });
}
function shareSchedule() {
  const up = S.meetings.filter((m) => new Date(m.startsAt) >= Date.now() - 3 * 3600000).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 6);
  const txt = `📅 برنامج لقاءات ${settings().groupName}\n\n` + up.map((m) => [
    `🗓️ ${fmtDate(m.startsAt, { weekday: "long", day: "numeric", month: "long" })} – ${fmtDate(m.startsAt, { hour: "2-digit", minute: "2-digit" })}${m.location ? ` (${m.location})` : ""}`,
    m.topic && `📖 الموضوع: ${m.topic}`, m.speaker && `🎤 الكلمة: ${m.speaker}`, m.worship && `🎵 التسبيح: ${m.worship}`,
    m.prayer && `🙏 الصلاة: ${m.prayer}`, m.activity && `☕ ${m.activity}`].filter(Boolean).join("\n")).join("\n\n") + "\n\nنراكم هناك! 🙌";
  sheet(`<h2>مشاركة البرنامج</h2><p class="pre">${esc(txt)}</p>
    <a class="btn block" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">${ic("wa")} إرسال عبر واتساب</a>
    <button class="btn ghost block" data-copy>${ic("copy")} نسخ</button>`, (w) => { $("[data-copy]", w).onclick = () => copy(txt); });
}
// --------------------------------------------------------------------- More
function viewMore() {
  const perm = "Notification" in window ? Notification.permission : "unsupported";
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const row = (icon, title, sub, attrs, tone = "") => `<${attrs.startsWith("href") ? "a" : "button"} class="menu" ${attrs}><span class="sec-ic ${tone}">${ic(icon)}</span><div class="grow"><b>${title}</b>${sub ? `<span>${sub}</span>` : ""}</div>${ic("chev", "dim")}</${attrs.startsWith("href") ? "a" : "button"}>`;
  return `<section class="profile me">${avatar(S.me.name, "xl ring-gold")}<h1>${esc(S.me.name)}</h1>
      <div class="tags"><span>${isAdmin() ? `${ic("shield")} مسؤول` : `${ic("user")} خادم`}</span><span dir="ltr">${esc(S.me.email)}</span></div>
      <button class="btn glass small" data-act="profile-form">${ic("edit")} تعديل الحساب</button></section>
    ${secH("cake", "تذكير أعياد الميلاد", "", "gold")}<div class="card pad">
      <div class="pref"><label class="switch"><input type="checkbox" data-pref="bdayOn" ${S.me.bdayOn !== false ? "checked" : ""}><span></span> تشغيل</label>
      <label class="time-pick">الوقت<select data-pref="bdayMin" ${S.me.bdayOn === false ? "disabled" : ""}>${Array.from({ length: 33 }, (_, i) => 360 + i * 30).map((m) => `<option value="${m}" ${m === (S.me.bdayMin ?? 630) ? "selected" : ""}>${timeLabel(m)}</option>`).join("")}</select></label></div>
      <p class="hint">${ic("cake")} يصلك إشعار في يوم عيد ميلاد أي فرد من الشبيبة (وليس فقط المعيّنين لك).</p></div>
    ${secH("heart", "تذكير الصلاة", "", "red")}<div class="card pad">
      <div class="pref"><label class="switch"><input type="checkbox" data-pref="notifyOn" ${S.me.notifyOn !== false ? "checked" : ""}><span></span> تشغيل</label>
      <label class="time-pick">الوقت<select data-pref="notifyHour" ${S.me.notifyOn === false ? "disabled" : ""}>${Array.from({ length: 18 }, (_, i) => i + 5).map((h) => `<option value="${h}" ${h === (S.me.notifyHour ?? 8) ? "selected" : ""}>${hourLabel(h)}</option>`).join("")}</select></label></div>
      <label class="time-pick wide">كم مرة يصلك التذكير؟<select data-pref="prayDays">${FREQ.map(([d, l]) => `<option value="${d}" ${d === prefDays(S.me, "prayDays") ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <p class="hint">${ic("calendar")} يذكّرك بمن لم تصلِّ لأجله خلال هذه المدة، وباللقاءات القريبة. لا يصلك إذا لم يكن هناك ما يُذكَّر به.</p></div>
    ${secH("chat", "تذكير التواصل", "", "gold")}<div class="card pad">
      <div class="pref"><label class="switch"><input type="checkbox" data-pref="contactOn" ${S.me.contactOn !== false ? "checked" : ""}><span></span> تشغيل</label>
      <label class="time-pick">الوقت<select data-pref="contactHour" ${S.me.contactOn === false ? "disabled" : ""}>${Array.from({ length: 18 }, (_, i) => i + 5).map((h) => `<option value="${h}" ${h === (S.me.contactHour ?? 17) ? "selected" : ""}>${hourLabel(h)}</option>`).join("")}</select></label></div>
      <label class="time-pick wide">كم مرة يصلك التذكير؟<select data-pref="followupDays">${FREQ.map(([d, l]) => `<option value="${d}" ${d === prefDays(S.me, "followupDays") ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <p class="hint">${ic("chat")} يذكّرك بمن لم تتواصل معه خلال هذه المدة من المعيّنين لك.</p></div>
    ${secH("calendar", "تذكير لقاء الشبيبة", "")}<div class="card pad">
      <div class="pref"><label class="switch"><input type="checkbox" data-pref="meetOn" ${S.me.meetOn === true ? "checked" : ""}><span></span> تشغيل</label>
      <label class="time-pick">الوقت<select data-pref="meetHour" ${S.me.meetOn !== true ? "disabled" : ""}>${Array.from({ length: 18 }, (_, i) => i + 5).map((h) => `<option value="${h}" ${h === (S.me.meetHour ?? 12) ? "selected" : ""}>${hourLabel(h)}</option>`).join("")}</select></label></div>
      <p class="hint">${ic("calendar")} مُطفأ في البداية. إذا شغّلته يصلك تذكير للصلاة لأجل اللقاء في يوم اللقاء فقط.</p></div>
    ${secH("bell", "الإشعارات على هذا الجهاز", "")}<div class="card pad">
      ${DEMO ? `<p class="muted small">الإشعارات تعمل بعد ربط التطبيق بـ Firebase (راجع دليل الإعداد).</p>`
      : perm === "granted" ? `<p class="okline">${ic("check")} الإشعارات مفعّلة على هذا الجهاز</p><div class="row gap"><button class="btn small ghost" data-act="push-test">إشعار تجريبي</button><button class="btn small ghost" data-act="push-on">تحديث هذا الجهاز</button></div>`
      : ios && !standalone ? `<p>على الآيفون: أضف التطبيق للشاشة الرئيسية أولا (انظر الخطوات أدناه)، ثم افتحه من هناك وفعّل الإشعارات.</p>`
      : `<p class="muted small">تذكير يومي بأعياد الميلاد والصلاة والمتابعة.</p><button class="btn block" data-act="push-on">${ic("bell")} تفعيل الإشعارات</button>`}</div>
    ${!standalone ? `${secH("install", "ثبّت التطبيق على هاتفك", "", "gold")}<div class="card pad steps">
      <div><b>آيفون</b><span>افتح الرابط في Safari ← زر المشاركة <i>⬆︎</i> ← «إضافة إلى الشاشة الرئيسية»</span></div>
      <div><b>أندرويد</b><span>افتح الرابط في Chrome ← القائمة <i>⋮</i> ← «تثبيت التطبيق»</span></div></div>` : ""}
    <div class="card">${isAdmin() ? row("shield", "الإدارة", "الخدام، الدعوات، الإعدادات", 'href="#admin"', "red") : ""}
      ${row("logout", DEMO ? "إعادة ضبط بيانات التجربة" : "تسجيل الخروج", "", 'data-act="signout"')}</div>
    <p class="foot">الكنيسة الإنجيلية المعمدانية — كفرياسيف</p>`;
}
function profileForm() {
  sheet(`<h2>حسابي</h2><form class="form"><label>الاسم الكامل<input name="name" required value="${esc(S.me.name)}"></label>
    <label>الهاتف<input name="phone" type="tel" value="${esc(S.me.phone)}"></label>${bdayFields(S.me.birthday, true)}<button class="btn block">حفظ</button></form>`, (w, close) => {
    $("form", w).onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target);
      if (!isFullName(f.get("name"))) return toast("يرجى كتابة الاسم واسم العائلة");
      if (!readBday(f)) return toast("يرجى اختيار يوم وشهر الميلاد");
      await B.update("users", S.uid, { name: f.get("name").trim().replace(/\s+/g, " "), phone: f.get("phone").trim(), birthday: readBday(f) }); close(); toast("تم الحفظ ✓"); };
  });
}

// --------------------------------------------------------------------- Admin
function viewAdmin() {
  const st = settings(); const fu = st.followupDays || 7;
  const fuOf = (y) => prefDays(S.users.find((u) => u.id === y.leaderId), "followupDays");
  const act = S.youth.filter((y) => y.active !== false);
  const leaders = [...S.users].sort((a, b) => (a.active === false) - (b.active === false) || a.name.localeCompare(b.name, "ar"));
  const pending = S.invites.filter((i) => !S.users.some((u) => u.email === i.id));
  const unassigned = act.filter((y) => !S.users.some((u) => u.id === y.leaderId && u.active !== false));
  const late = act.filter((y) => daysSince(y.lastContactAt) >= fuOf(y)).length;
  return `<a href="#more" class="back">${ic("back")} المزيد</a>
    <div class="page-h"><div><h1>الإدارة</h1><p>نظرة عامة على الخدمة</p></div></div>
    <div class="stats"><div><b>${S.users.filter((u) => u.active !== false).length}</b><span>خدام</span></div>
      <div><b>${act.length}</b><span>أعضاء نشطون</span></div>
      <div class="${late ? "warn" : ""}"><b>${late}</b><span>بحاجة متابعة</span></div></div>
    ${unassigned.length ? `<div class="banner warn">${ic("users")}<span>أعضاء بلا خادم مسؤول: ${unassigned.map((y) => `<a href="#y-${y.id}">${esc(y.name)}</a>`).join("، ")}</span></div>` : ""}
    <div class="sec-h"><span class="sec-ic red">${ic("users")}</span><h2>الخدام</h2><button class="btn small push" data-act="invite-form">${ic("plus")} دعوة خادم</button></div>
    <div class="card">${leaders.map((u) => { const ys = act.filter((y) => y.leaderId === u.id); const l = ys.filter((y) => daysSince(y.lastContactAt) >= prefDays(u, "followupDays")).length;
        const pct = ys.length ? Math.round(((ys.length - l) / ys.length) * 100) : 100;
        return `<div class="person ${u.active === false ? "done" : ""}">${avatar(u.name)}<div class="grow"><div class="name">${esc(u.name)} ${u.role === "admin" ? `<span class="pill red">مسؤول</span>` : ""}</div>
        <div class="meta">${ys.length} من الشبيبة${l ? ` · <span class="warn-text">${l} بحاجة متابعة</span>` : ""}${u.active === false ? " · موقوف" : ""}</div>
        <div class="progress thin"><span style="width:${pct}%"></span></div></div>
        ${u.id !== S.uid ? `<button class="icon-btn" data-act="leader-menu" data-id="${u.id}" aria-label="خيارات">${ic("more")}</button>` : ""}</div>`; }).join("")}
      ${pending.length ? `<div class="label mt">دعوات بانتظار التسجيل</div>${pending.map((i) => `<div class="person">${avatar(i.name, "ghosty")}<div class="grow"><div class="name">${esc(i.name)}</div><div class="meta" dir="ltr">${esc(i.id)}</div></div>
        <button class="btn small ghost" data-act="share-invite" data-id="${esc(i.id)}">${ic("send")} إرسال</button><button class="icon-btn plain" data-act="del-invite" data-id="${esc(i.id)}" aria-label="حذف">${ic("x")}</button></div>`).join("")}` : ""}
    </div>
    ${secH("install", "استيراد جماعي", "", "gold")}<div class="card pad">
      <p class="soft small">أضف كل الشبيبة أو كل اللقاءات دفعة واحدة من ملف Excel أو Google Sheets، بدلا من إدخالهم واحدا واحدا.</p>
      <div class="row gap"><button class="btn small grow" data-act="import" data-kind="youth">${ic("users")} استيراد الشبيبة</button>
      <button class="btn small ghost grow" data-act="import" data-kind="meetings">${ic("calendar")} استيراد اللقاءات</button></div></div>
    ${secH("sliders", "الإعدادات")}<div class="card pad"><form class="form" id="settings-form">
      <label>اسم المجموعة<input name="groupName" value="${esc(st.groupName)}"></label>
      <div class="row gap"><label class="grow">الافتراضي للتواصل كل<span class="unit"><input name="followupDays" type="number" min="1" max="60" value="${fu}"><em>أيام</em></span></label>
      <label class="grow">الافتراضي للصلاة كل<span class="unit"><input name="prayDays" type="number" min="1" max="60" value="${st.prayDays || 7}"><em>أيام</em></span></label></div>
      <button class="btn block">حفظ الإعدادات</button></form>
      <p class="hint">${ic("bell")} هذه القيم الافتراضية فقط. كل خادم يختار مواعيد تذكيراته وتكرارها من صفحة «المزيد».</p></div>`;
}
function inviteForm() {
  sheet(`<h2>دعوة خادم جديد</h2><form class="form"><label>الاسم<input name="name" required></label>
    <label>البريد الإلكتروني<input name="email" type="email" dir="ltr" required></label>
    <label>الدور<select name="role"><option value="leader">خادم</option><option value="admin">مسؤول (يدير الخدام والإعدادات)</option></select></label>
    <button class="btn block">إنشاء الدعوة</button></form>`, (w, close) => {
    $("form", w).onsubmit = async (e) => {
      e.preventDefault(); const f = new FormData(e.target); const email = f.get("email").trim().toLowerCase();
      await B.set("invites", email, { name: f.get("name").trim(), role: f.get("role"), invitedBy: S.uid });
      close(); setTimeout(() => shareInvite(email, f.get("name").trim()), 300);
    };
  });
}
function shareInvite(email, nm) {
  const inv = S.invites.find((i) => i.id === email) || { name: nm || "" };
  const url = location.href.split("#")[0];
  const msg = `سلام الرب معك يا ${first(inv.name)}! 🙌 تمت دعوتك لتطبيق خدمة الشبيبة في الكنيسة.\n1. افتح الرابط: ${url}\n2. اختر «تمت دعوتي — إنشاء حساب» وسجّل بهذا البريد: ${email}\n3. أضف التطبيق للشاشة الرئيسية وفعّل الإشعارات.`;
  sheet(`<h2>أرسل الدعوة</h2><p class="pre">${esc(msg)}</p>
    <a class="btn block" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${ic("wa")} إرسال عبر واتساب</a>
    <button class="btn ghost block" data-copy>${ic("copy")} نسخ الرسالة</button>`, (w) => { $("[data-copy]", w).onclick = () => copy(msg); });
}
function leaderMenu(id) {
  const u = S.users.find((x) => x.id === id);
  sheet(`<div class="row gap">${avatar(u.name, "lg")}<div><h2>${esc(u.name)}</h2><div class="meta" dir="ltr">${esc(u.email)}</div></div></div>
    ${u.phone ? `<div class="mt">${contactBtns(u.phone, "")}</div>` : ""}
    <button class="btn ghost block mt" data-r>${u.role === "admin" ? "جعله خادما (بدون صلاحيات إدارة)" : "جعله مسؤولا"}</button>
    <button class="btn ghost block ${u.active === false ? "" : "danger-text"}" data-a>${u.active === false ? "إعادة تفعيل الحساب" : "إيقاف الحساب"}</button>
    <p class="hint">لنقل عضو لخادم آخر: صفحة العضو ← تعديل ← الخادم المسؤول.</p>`, (w, close) => {
    $("[data-r]", w).onclick = async () => { await B.update("users", id, { role: u.role === "admin" ? "leader" : "admin" }); close(); toast("تم ✓"); };
    $("[data-a]", w).onclick = async () => { await B.update("users", id, { active: u.active === false }); close(); toast("تم ✓"); };
  });
}

// --------------------------------------------------------------------- Bulk import
const IMPORT = {
  youth: { title: "استيراد الشبيبة", cols: [["name", ["الاسم الكامل", "الاسم", "name"]], ["birthday", ["تاريخ الميلاد", "الميلاد", "birthday"]], ["phone", ["الهاتف", "رقم الهاتف", "phone"]],
      ["grade", ["الصف", "grade"]], ["parentName", ["اسم ولي الأمر", "ولي الأمر"]], ["parentPhone", ["هاتف ولي الأمر"]], ["leader", ["الخادم المسؤول", "الخادم", "القائد", "leader"]], ["notes", ["ملاحظات", "notes"]]],
    hint: "الأعمدة: الاسم الكامل، تاريخ الميلاد، الهاتف، الصف، اسم ولي الأمر، هاتف ولي الأمر، الخادم المسؤول، ملاحظات. فقط «الاسم الكامل» إلزامي." },
  meetings: { title: "استيراد اللقاءات", cols: [["date", ["التاريخ", "date"]], ["time", ["الساعة", "الوقت", "time"]], ["topic", ["ماذا سنفعل", "الموضوع", "ماذا سنفعل في اللقاء"]], ["worship", ["يقود التسبيح", "التسبيح", "worship"]], ["notes", ["ملاحظات", "notes"]]],
    hint: "الأعمدة: التاريخ، الساعة (إن تُركت فارغة: 6:30 مساء)، ماذا سنفعل، يقود التسبيح، ملاحظات. فقط «التاريخ» إلزامي." },
};
const loadXLSX = () => window.XLSX ? Promise.resolve(window.XLSX) : new Promise((ok, bad) => { const sc = document.createElement("script"); sc.src = "lib/xlsx.full.min.js"; sc.onload = () => ok(window.XLSX); sc.onerror = bad; document.head.appendChild(sc); });
const normDigits = (v) => String(v ?? "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).trim();
function parseDate(v) {
  if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
  const t = normDigits(v); if (!t) return "";
  const ok = (y, mo, d) => { const x = new Date(y, mo - 1, d); return x.getMonth() === mo - 1 && x.getDate() === d ? `${y}-${pad(mo)}-${pad(d)}` : null; };
  let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/); if (m) return ok(+m[1], +m[2], +m[3]);
  m = t.match(/^(\d{1,2})[-/.](\d{1,2})$/); if (m) { const v = ok(2000, +m[2], +m[1]); return v ? v.replace(/^2000/, "0000") : null; }
  m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/); if (m) { let y = +m[3]; if (y < 100) y += y > 40 ? 1900 : 2000; return ok(y, +m[2], +m[1]); }
  return null;
}
function parseTime(v) {
  if (v instanceof Date && !isNaN(v)) return [v.getHours(), v.getMinutes()];
  if (typeof v === "number" && v < 1) { const mins = Math.round(v * 1440); return [Math.floor(mins / 60), mins % 60]; }
  const t = normDigits(v); if (!t) return [18, 30];
  const m = t.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(pm|م|مساء)?/i); if (!m) return null;
  let h = +m[1]; const mm = +(m[2] || 0); if (m[3] && h < 12) h += 12; if (!m[3] && h >= 1 && h <= 7) h += 12; return [h, mm];
}
function rowsToObjects(rows, kind) {
  const spec = IMPORT[kind].cols; const header = (rows[0] || []).map((h) => String(h ?? "").trim());
  const idx = Object.fromEntries(spec.map(([k, names]) => [k, header.findIndex((h) => names.some((n) => h === n || h.startsWith(n)))]));
  const hasHeader = Object.values(idx).some((i) => i >= 0);
  const body = hasHeader ? rows.slice(1) : rows;
  return body.filter((r) => r && r.some((c) => String(c ?? "").trim())).map((r) => Object.fromEntries(spec.map(([k], i) => [k, r[hasHeader ? idx[k] : i] ?? ""])));
}
function findLeader(v) {
  const t = String(v || "").trim().toLowerCase(); if (!t) return null;
  const us = S.users.filter((u) => u.active !== false);
  return us.find((u) => u.email === t) || us.find((u) => u.name.toLowerCase() === t) || us.find((u) => first(u.name).toLowerCase() === t.split(" ")[0]) || null;
}
function prepare(kind, objs) {
  return objs.map((o) => {
    const issues = [];
    if (Object.values(o).some((v) => String(v).trim().startsWith("مثال"))) return { skip: "صف المثال", label: "مثال" };
    if (kind === "youth") {
      const name = String(o.name).trim().replace(/\s+/g, " ");
      if (!name) return { skip: "بلا اسم" };
      if (S.youth.some((y) => y.name === name)) return { skip: "موجود مسبقا", label: name };
      const bd = parseDate(o.birthday); if (bd === null) issues.push("تاريخ ميلاد غير مفهوم");
      const L = findLeader(o.leader); if (o.leader && !L) issues.push(`لم نجد الخادم «${o.leader}» — سيُعيَّن لك`);
      const phone = (p) => { const d = normDigits(p).replace(/[^\d+]/g, ""); return d && !d.startsWith("0") && !d.startsWith("+") && d.length === 9 ? "0" + d : d; };
      return { label: name, issues, data: { name, birthday: bd || "", phone: phone(o.phone), grade: String(o.grade).trim(), parentName: String(o.parentName).trim(),
        parentPhone: phone(o.parentPhone), notes: String(o.notes).trim(), leaderId: L ? L.id : S.uid, active: true, lastContactAt: null, lastPrayedAt: null } };
    }
    const d = parseDate(o.date); if (!d) return { skip: d === null ? "تاريخ غير مفهوم" : "بلا تاريخ", label: String(o.date) };
    const tm = parseTime(o.time); if (!tm) issues.push("ساعة غير مفهومة — 6:30 مساء");
    const [y, mo, da] = d.split("-").map(Number); const when = new Date(y, mo - 1, da, ...(tm || [18, 30]));
    if (S.meetings.some((m) => sameDay(m.startsAt, when))) return { skip: "يوجد لقاء في هذا التاريخ", label: d };
    return { label: fmtDate(when.toISOString(), { weekday: "long", day: "numeric", month: "long" }), issues,
      data: { title: "لقاء الشبيبة", startsAt: when.toISOString(), location: lastLocation(), topic: String(o.topic).trim(), worship: String(o.worship).trim(), notes: String(o.notes).trim(), attendance: {} } };
  });
}
function importSheet(kind) {
  const cfg = IMPORT[kind];
  sheet(`<h2>${cfg.title}</h2><p class="soft small">${cfg.hint}</p>
    <label class="filebox">${ic("install")}<span>اختر ملف Excel أو CSV</span><input type="file" accept=".xlsx,.xls,.csv,.numbers,.ods" hidden></label>
    <div class="or">أو الصق الجدول هنا (انسخ الخلايا من Excel / Google Sheets)</div>
    <textarea class="paste" rows="4" placeholder="الصق هنا…"></textarea>
    <div id="preview"></div>`, (w, close) => {
    let ready = [];
    const show = (objs) => {
      const items = prepare(kind, objs); ready = items.filter((x) => x.data);
      const skipped = items.filter((x) => x.skip);
      $("#preview", w).innerHTML = `<div class="imp-sum"><b>${ready.length}</b> جاهز للإضافة${skipped.length ? ` · <span class="warn-text">${skipped.length} لن يُضاف</span>` : ""}</div>
        <div class="imp-list">${items.map((x) => `<div class="${x.skip ? "skip" : x.issues.length ? "warn" : ""}">${ic(x.skip ? "x" : "check")}<span>${esc(x.label || "—")}</span>${x.skip ? `<em>${x.skip}</em>` : x.issues.map((i) => `<em>${esc(i)}</em>`).join("")}</div>`).join("")}</div>
        ${ready.length ? `<button class="btn block" data-go>إضافة ${ready.length}</button>` : ""}`;
      const go = $("[data-go]", w);
      if (go) go.onclick = async () => {
        go.disabled = true; let n = 0;
        for (const x of ready) { try { await B.add(kind, x.data); n++; go.textContent = `جار الإضافة… ${n} / ${ready.length}`; } catch (e) { console.error(e); } }
        close(); toast(`أُضيف ${n} ${kind === "youth" ? "من الشبيبة" : "لقاءات"} ✓`);
      };
    };
    $("input[type=file]", w).onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const X = await loadXLSX(); const wb = X.read(await f.arrayBuffer(), { cellDates: true });
        const rows = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: "" });
        show(rowsToObjects(rows, kind));
      } catch (err) { console.error(err); toast("تعذّرت قراءة الملف"); }
    };
    $(".paste", w).oninput = (e) => {
      const txt = e.target.value; if (!txt.trim()) return ($("#preview", w).innerHTML = "");
      const rows = txt.split(/\r?\n/).map((l) => l.split(l.includes("\t") ? "\t" : /,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((c) => c.replace(/^"|"$/g, "")));
      show(rowsToObjects(rows, kind));
    };
  });
}

// --------------------------------------------------------------------- Events
document.addEventListener("click", async (e) => {
  const t = e.target.closest("[data-act]"); if (!t) return;
  const { act, id } = t.dataset;
  try {
    switch (act) {
      case "prayed": t.classList.add("pop"); await B.addLog(id, { type: "prayed", note: "" }); toast("🙏 الرب يسمع الصلاة"); if (location.hash === "#y-" + id) loadLogs(id); break;
      case "log": logForm(id); break;
      case "youth-form": youthForm(id); break;
      case "prayer-form": prayerForm(t.dataset.yid); break;
      case "answered": await B.update("prayers", id, { status: "answered", answeredAt: new Date().toISOString() }); toast("المجد للرب 🙌"); break;
      case "del-prayer": confirmSheet("حذف هذا الطلب؟", () => B.remove("prayers", id)); break;
      case "send-verse": sendVerse(t.dataset.ref, t.dataset.yid); break;
      case "copy-verse": { const v = allVerses().find((x) => x.ref === t.dataset.ref); copy(msgVerse(null, v)); break; }
      case "verse-form": verseForm(); break;
      case "del-verse": confirmSheet("حذف هذه الآية؟", () => B.remove("verses", id)); break;
      case "yfilter": youthFilter = t.dataset.k; route(); break;
      case "meeting-form": meetingForm(id); break;
      case "series-form": seriesForm(); break;
      case "share-schedule": shareSchedule(); break;
      case "toggle-past": showPast = !showPast; route(); break;
      case "attend": { const m = S.meetings.find((x) => x.id === t.dataset.mid);
        await B.update("meetings", m.id, { attendance: { ...(m.attendance || {}), [t.dataset.yid]: t.checked } }); break; }
      case "profile-form": profileForm(); break;
      case "push-on": await B.enablePush(); toast("تم تفعيل الإشعارات ✓"); route(); break;
      case "push-test": await B.sendTestPush(); break;
      case "signout": await B.signOut(); break;
      case "invite-form": inviteForm(); break;
      case "share-invite": shareInvite(id); break;
      case "del-invite": confirmSheet("حذف الدعوة؟", () => B.remove("invites", id)); break;
      case "leader-menu": leaderMenu(id); break;
      case "import": importSheet(t.dataset.kind); break;
    }
  } catch (err) {
    const m = { PUSH_UNSUPPORTED: "هذا المتصفح لا يدعم الإشعارات. على الآيفون أضف التطبيق للشاشة الرئيسية أولا.", PUSH_DENIED: "تم رفض الإذن. فعّله من إعدادات الهاتف.", DEMO: "غير متاح في وضع التجربة." }[err.message];
    toast(m || "حدث خطأ: " + (err.code || err.message));
    console.error(err);
  }
});
document.addEventListener("input", (e) => {
  if (e.target.dataset.input === "ysearch") {
    youthQuery = e.target.value.trim();
    const pos = e.target.selectionStart; route();
    const s = $("[data-input=ysearch]"); s.focus(); s.setSelectionRange(pos, pos);
  }
});
document.addEventListener("change", async (e) => {
  const k = e.target.dataset.pref; if (!k) return;
  const isBool = k.endsWith("On"); const v = isBool ? e.target.checked : Number(e.target.value);
  const msg = isBool ? (v ? "تم تشغيل التذكير" : "تم إيقاف التذكير") : k.endsWith("Hour") ? `سيصلك التذكير الساعة ${hourLabel(v)}` : k === "bdayMin" ? `سيصلك التذكير الساعة ${timeLabel(v)}` : `تم الحفظ: ${FREQ.find(([d]) => d === v)[1]}`;
  try { await B.update("users", S.uid, { [k]: v }); S.me[k] = v; toast(msg); rerender(); }
  catch (err) { toast("تعذّر الحفظ: " + (err.code || err.message)); }
});
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "settings-form") return;
  e.preventDefault(); const f = new FormData(e.target);
  await B.set("settings", "app", { groupName: f.get("groupName").trim(), followupDays: +f.get("followupDays") || 7, prayDays: +f.get("prayDays") || 7 });
  toast("تم الحفظ ✓");
});
window.addEventListener("push-msg", (e) => toast((e.detail?.title || "") + " — " + (e.detail?.body || "")));

// --------------------------------------------------------------------- Auth
function authScreen(mode = "login", msg = "") {
  app.innerHTML = `<div class="auth"><div class="auth-bg"></div><img src="img/logo.png" alt="KY Church" class="auth-logo">
    <h1>متابعة الشبيبة</h1><p class="soft">تلمذة · رعاية · صلاة لأجل شبيبتنا</p>
    ${msg ? `<p class="notice">${msg}</p>` : ""}
    <form class="form card pad">
      ${mode === "signup" ? `<label>الاسم الكامل (الاسم واسم العائلة)<input name="name" required autocomplete="name" placeholder="مثال: رزان عجاج"></label>${bdayFields("", true)}<label>رقم الهاتف<input name="phone" type="tel"></label>` : ""}
      <label>البريد الإلكتروني<input name="email" type="email" dir="ltr" autocomplete="email" required></label>
      ${mode !== "reset" ? `<label>كلمة المرور<input name="pw" type="password" minlength="6" autocomplete="${mode === "signup" ? "new-password" : "current-password"}" required></label>` : ""}
      <button class="btn block">${{ login: "دخول", signup: "إنشاء حساب", reset: "إرسال رابط إعادة التعيين" }[mode]}</button>
    </form>
    <div class="auth-links">${mode !== "login" ? `<a href="#" data-m="login">لدي حساب — دخول</a>` : `<a href="#" data-m="signup">تمت دعوتي — إنشاء حساب</a><a href="#" data-m="reset">نسيت كلمة المرور</a>`}</div></div>`;
  app.querySelectorAll("[data-m]").forEach((a) => a.onclick = (e) => { e.preventDefault(); authScreen(a.dataset.m); });
  $("form", app).onsubmit = async (e) => {
    e.preventDefault(); const f = new FormData(e.target); const btn = $("button", e.target); btn.disabled = true;
    try {
      if (mode === "login") await B.signIn(f.get("email"), f.get("pw"));
      if (mode === "signup") { if (!isFullName(f.get("name"))) throw new Error("NAME"); if (!readBday(f)) throw new Error("BDAY"); await B.signUp(f.get("email"), f.get("pw"), f.get("name").trim().replace(/\s+/g, " "), f.get("phone"), readBday(f)); }
      if (mode === "reset") { await B.resetPassword(f.get("email")); authScreen("login", "أُرسل رابط إعادة التعيين إلى بريدك."); }
    } catch (err) {
      btn.disabled = false;
      const m = { "auth/invalid-credential": "البريد أو كلمة المرور غير صحيحة.", "auth/email-already-in-use": "هذا البريد مسجل. اختر «دخول».",
        "auth/weak-password": "كلمة المرور قصيرة (6 أحرف على الأقل).", "auth/invalid-email": "البريد غير صحيح.", NOT_INVITED: "هذا البريد غير مدعو بعد. اطلب من المسؤول إرسال دعوة.", NAME: "يرجى كتابة الاسم الكامل: الاسم واسم العائلة.", BDAY: "يرجى اختيار يوم وشهر الميلاد." }[err.code || err.message];
      authScreen(mode, m || "حدث خطأ: " + (err.code || err.message));
    }
  };
}
const isFullName = (n) => { n = String(n || "").trim(); return !n.includes("@") && n.split(/\s+/).filter((w) => w.length > 1).length >= 2; };
function bdayFields(bdv = "", required = false) {
  const [by, bm, bd] = (bdv || "--").split("-");
  return `<div class="label">تاريخ الميلاد${required ? "" : " (اختياري)"}</div><div class="row gap bday-in">
    <label class="grow">اليوم<select name="bd" ${required ? "required" : ""}><option value="">—</option>${Array.from({ length: 31 }, (_, i) => i + 1).map((n) => `<option ${n === +bd ? "selected" : ""}>${n}</option>`).join("")}</select></label>
    <label class="grow">الشهر<select name="bm" ${required ? "required" : ""}><option value="">—</option>${Array.from({ length: 12 }, (_, i) => i + 1).map((n) => `<option value="${n}" ${n === +bm ? "selected" : ""}>${new Intl.DateTimeFormat(LOC, { month: "long" }).format(new Date(2000, n - 1, 1))}</option>`).join("")}</select></label>
    <label class="grow">السنة (اختياري)<input name="by" inputmode="numeric" maxlength="4" placeholder="مثال: 1995" value="${+by ? by : ""}"></label></div>`;
}
const readBday = (f) => f.get("bd") && f.get("bm") ? `${/^\d{4}$/.test(String(f.get("by") || "").trim()) ? String(f.get("by")).trim() : "0000"}-${pad(+f.get("bm"))}-${pad(+f.get("bd"))}` : "";
const needsProfile = (me) => !isFullName(me.name) || !me.birthday;
function askFullName() {
  if (document.querySelector(".sheet-wrap")) return;
  sheet(`<h2>أكمل معلوماتك</h2><p class="soft small">يظهر اسمك الكامل في أعلى التطبيق وللخدام الآخرين، ويصل للجميع تذكير بعيد ميلادك.</p>
    <form class="form"><label>الاسم الكامل (الاسم واسم العائلة)<input name="name" required placeholder="مثال: رزان عجاج" value="${esc(String(S.me.name || "").includes("@") ? "" : S.me.name)}"></label>
    ${bdayFields(S.me.birthday, true)}
    <p class="notice" hidden data-err></p><button class="btn block">حفظ</button></form>`, (w, close) => {
    $(".sheet-x", w).remove();
    w.addEventListener("click", (e) => { if (e.target === w) e.stopImmediatePropagation(); }, true);
    $("form", w).onsubmit = async (e) => {
      e.preventDefault(); const f = new FormData(e.target); const nm = f.get("name").trim().replace(/\s+/g, " "); const bdv = readBday(f);
      const er = $("[data-err]", w);
      if (!isFullName(nm)) { er.hidden = false; er.textContent = "يرجى كتابة الاسم واسم العائلة."; return; }
      if (!bdv) { er.hidden = false; er.textContent = "يرجى اختيار يوم وشهر الميلاد."; return; }
      await B.update("users", S.uid, { name: nm, birthday: bdv }); S.me.name = nm; S.me.birthday = bdv; close(); toast("أهلا " + nm + " ✓");
    };
  });
}
function notInvitedScreen(u) {
  app.innerHTML = `<div class="auth"><div class="auth-bg"></div><img src="img/logo.png" alt="" class="auth-logo"><h1>بانتظار الدعوة</h1><p>الحساب <b dir="ltr">${esc(u.email)}</b> غير مرتبط بالمجموعة بعد.</p>
    <p class="soft">اطلب من المسؤول دعوتك بنفس البريد، ثم اضغط «متابعة».</p>
    <form class="form card pad" id="nameform" style="text-align:start"><label>الاسم الكامل (الاسم واسم العائلة)<input name="name" required placeholder="مثال: رزان عجاج"></label>${bdayFields("", true)}
    <button class="btn block" id="retry">متابعة</button></form><button class="btn ghost block" id="out">تسجيل الخروج</button><p id="err" class="notice" hidden></p></div>`;
  $("#nameform").onsubmit = (e) => { e.preventDefault(); const fd = new FormData(e.target); const nm = fd.get("name"); const bdv = readBday(fd);
    const err = $("#err"); if (!isFullName(nm)) { err.hidden = false; err.textContent = "يرجى كتابة الاسم الكامل: الاسم واسم العائلة."; return; }
    if (!bdv) { err.hidden = false; err.textContent = "يرجى اختيار يوم وشهر الميلاد."; return; }
    B.completeProfile(null, nm.trim().replace(/\s+/g, " "), "", bdv).catch(() => { err.hidden = false; err.textContent = "لم نجد دعوة لهذا البريد بعد."; }); };
  $("#out").onclick = () => B.signOut();
}

// --------------------------------------------------------------------- Boot
(async function boot() {
  app.innerHTML = `<div class="loading"><img src="img/mark.png" alt=""></div>`;
  B = await createBackend();
  if ("serviceWorker" in navigator && !DEMO) navigator.serviceWorker.register("firebase-messaging-sw.js").catch(() => {});
  B.onAuth((u) => {
    if (!u) { S.me = null; return authScreen(); }
    if (!u.profile) return notInvitedScreen(u);
    if (u.profile.active === false) { app.innerHTML = `<div class="auth"><h1>الحساب موقوف</h1><p class="soft">تواصل مع المسؤول.</p></div>`; return; }
    S.me = u.profile; S.uid = u.uid;
    shell();
    if (needsProfile(S.me)) setTimeout(askFullName, 600);
    const cols = ["users", "youth", "meetings", "prayers", "verses", "settings"];
    if (u.profile.role === "admin") cols.push("invites");
    cols.forEach((c) => B.subscribe(c, (rows) => {
      S[c] = rows;
      if (c === "users") { const me = rows.find((r) => r.id === S.uid); if (me) S.me = me; }
      if (c === "settings") { const t = $(".top .title"); if (t) t.textContent = settings().groupName; }
      if (!document.querySelector(".sheet-wrap")) rerender();
    }));
  });
})();
