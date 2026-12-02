// طبقة البيانات: Firebase عند وجود الإعدادات، وإلا "وضع التجربة" ببيانات نموذجية محفوظة على الجهاز.
const CFG = window.FIREBASE_CONFIG || {};
export const DEMO = !CFG.apiKey || CFG.apiKey.startsWith("PASTE");
const COLS = ["users", "youth", "meetings", "prayers", "verses", "invites", "settings"];

// ---------------------------------------------------------------- Firebase
async function firebaseBackend() {
  const V = "10.14.1";
  const base = `https://www.gstatic.com/firebasejs/${V}`;
  const [{ initializeApp }, A, F, M] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`),
    import(`${base}/firebase-messaging.js`),
  ]);
  const app = initializeApp(CFG);
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);
  const ts = () => F.serverTimestamp();
  const norm = (d) => {
    const o = { id: d.id, ...d.data() };
    for (const k in o) if (o[k] && typeof o[k].toDate === "function") o[k] = o[k].toDate().toISOString();
    return o;
  };
  let unsubs = [];

  const api = {
    demo: false,
    onAuth(cb) {
      return A.onAuthStateChanged(auth, async (u) => {
        unsubs.forEach((f) => f()); unsubs = [];
        if (!u) return cb(null);
        const snap = await F.getDoc(F.doc(db, "users", u.uid)).catch(() => null);
        cb({ uid: u.uid, email: u.email, profile: snap && snap.exists() ? norm(snap) : null });
      });
    },
    signIn: (e, p) => A.signInWithEmailAndPassword(auth, e.trim(), p),
    signOut: () => A.signOut(auth),
    resetPassword: (e) => A.sendPasswordResetEmail(auth, e.trim()),
    async signUp(email, pw, name, phone, birthday) {
      const cred = await A.createUserWithEmailAndPassword(auth, email.trim(), pw);
      await api.completeProfile(cred.user, name, phone, birthday);
      return cred;
    },
    async completeProfile(u, name, phone, birthday) {
      u = u || auth.currentUser;
      const em = u.email.toLowerCase();
      const inv = await F.getDoc(F.doc(db, "invites", em)).catch(() => null);
      const isBoot = (CFG.adminEmails || []).map((x) => x.toLowerCase()).includes(em);
      if (!isBoot && !(inv && inv.exists())) {
        throw new Error("NOT_INVITED");
      }
      const role = isBoot ? "admin" : inv.data().role || "leader";
      await F.setDoc(F.doc(db, "users", u.uid), {
        name: name || (inv && inv.exists() && inv.data().name) || em, phone: phone || "",
        email: em, role, active: true, birthday: birthday || "", createdAt: ts(),
      });
      // Refresh listeners
      location.reload();
    },
    subscribe(col, cb) {
      const un = F.onSnapshot(F.collection(db, col), (s) => cb(s.docs.map(norm)), (err) => { console.warn(col, err.code); cb([]); });
      unsubs.push(un);
      return un;
    },
    add: (col, data) => F.addDoc(F.collection(db, col), { ...data, createdAt: ts() }).then((r) => r.id),
    set: (col, id, data) => F.setDoc(F.doc(db, col, id), data, { merge: true }),
    update: (col, id, data) => F.updateDoc(F.doc(db, col, id), data),
    remove: (col, id) => F.deleteDoc(F.doc(db, col, id)),
    async listLogs(youthId) {
      const q = F.query(F.collection(db, "youth", youthId, "logs"), F.orderBy("at", "desc"), F.limit(50));
      return (await F.getDocs(q)).docs.map(norm);
    },
    async addLog(youthId, log) {
      const at = new Date().toISOString();
      await F.addDoc(F.collection(db, "youth", youthId, "logs"), { ...log, at, by: auth.currentUser.uid });
      const patch = log.type === "prayed" ? { lastPrayedAt: at } : { lastContactAt: at };
      await F.updateDoc(F.doc(db, "youth", youthId), patch);
    },
    async enablePush() {
      if (!(await M.isSupported())) throw new Error("PUSH_UNSUPPORTED");
      const perm = await Notification.requestPermission();
      if (perm !== "granted") throw new Error("PUSH_DENIED");
      const reg = await navigator.serviceWorker.register("firebase-messaging-sw.js");
      const token = await M.getToken(M.getMessaging(app), { vapidKey: CFG.vapidKey, serviceWorkerRegistration: reg });
      // جهاز واحد لكل خادم: آخر جهاز فعّل الإشعارات (حتى لا تصل نفس الإشعارات أكثر من مرة)
      await F.setDoc(F.doc(db, "tokens", auth.currentUser.uid), { tokens: [token], updatedAt: ts() });
      M.onMessage(M.getMessaging(app), (p) => window.dispatchEvent(new CustomEvent("push-msg", { detail: p.notification || p.data })));
      return true;
    },
    async sendTestPush() {
      // إشعار محلي للتأكد من أن الإذن يعمل على هذا الجهاز
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification("تجربة ✓", { body: "الإشعارات تعمل على هذا الجهاز. التذكير اليومي يصل الساعة 8:00 صباحا.", icon: "icons/icon-192.png", dir: "rtl", lang: "ar" });
    },
  };
  return api;
}

// ---------------------------------------------------------------- Demo
function demoBackend() {
  const KEY = "youth-app-demo-v1";
  const iso = (d) => d.toISOString();
  const today = new Date();
  const bday = (offsetDays, age) => {
    const d = new Date(today); d.setDate(d.getDate() + offsetDays); d.setFullYear(d.getFullYear() - age);
    return d.toISOString().slice(0, 10);
  };
  const ago = (days) => { const d = new Date(); d.setDate(d.getDate() - days); return iso(d); };
  const inDays = (days, h = 18) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, 0, 0, 0); return iso(d); };
  const seed = () => ({
    users: [
      { id: "me", name: "رزان", email: "admin@example.org", phone: "0501234567", role: "admin", active: true },
      { id: "l2", name: "سامي", email: "sami@example.org", phone: "0527654321", role: "leader", active: true },
      { id: "l3", name: "ميرا", email: "mira@example.org", phone: "0541112233", role: "leader", active: true },
    ],
    youth: [
      { id: "y1", name: "يوسف خوري", birthday: bday(0, 16), phone: "0501111111", parentName: "أبو يوسف", parentPhone: "0502222222", leaderId: "me", grade: "العاشر", notes: "يحب كرة القدم", active: true, lastContactAt: ago(9), lastPrayedAt: ago(8) },
      { id: "y2", name: "ليان حداد", birthday: bday(3, 15), phone: "0503333333", leaderId: "l3", grade: "التاسع", notes: "", active: true, lastContactAt: ago(2), lastPrayedAt: ago(1) },
      { id: "y3", name: "مارك عيسى", birthday: bday(40, 17), phone: "0504444444", leaderId: "me", grade: "الحادي عشر", notes: "امتحانات بجروت قريبا", active: true, lastContactAt: ago(3), lastPrayedAt: ago(10) },
      { id: "y4", name: "سلمى نصار", birthday: bday(-20, 14), phone: "0505555555", leaderId: "me", grade: "الثامن", notes: "جديدة في المجموعة", active: true, lastContactAt: null, lastPrayedAt: null },
      { id: "y5", name: "إيليا منصور", birthday: bday(6, 16), phone: "0506666666", leaderId: "l2", grade: "العاشر", notes: "", active: true, lastContactAt: ago(15), lastPrayedAt: ago(4) },
    ],
    meetings: [
      { id: "m1", title: "لقاء الشبيبة", startsAt: inDays(1), location: "قاعة الكنيسة", topic: "دراسة كتاب: الثقة بالله وقت الضيق", worship: "ليان حداد", notes: "إحضار الكتب المقدسة", attendance: {} },
      { id: "m2", title: "لقاء الشبيبة الأسبوعي", startsAt: inDays(-6), location: "قاعة الكنيسة", notes: "", attendance: { y1: true, y2: true, y4: true } },
    ],
    prayers: [
      { id: "p1", youthId: "y3", text: "امتحانات البجروت", status: "open", createdAt: ago(5), by: "me" },
      { id: "p2", youthId: "y1", text: "صحة جدته", status: "open", createdAt: ago(12), by: "me" },
    ],
    verses: [], invites: [],
    settings: [{ id: "app", followupDays: 7, prayDays: 7, groupName: "شبيبة الكنيسة" }],
    logs: { y1: [{ id: "g1", type: "text", note: "أرسلت له آية", at: ago(9), by: "me" }] },
  });
  let s;
  try { s = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { s = seed(); }
  const subs = {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const emit = (col) => (subs[col] || []).forEach((cb) => cb(JSON.parse(JSON.stringify(s[col]))));
  const uid = () => Math.random().toString(36).slice(2, 10);
  return {
    demo: true,
    onAuth(cb) { setTimeout(() => cb({ uid: "me", email: "admin@example.org", profile: s.users[0] }), 0); },
    signIn: async () => {}, signUp: async () => {}, signOut: async () => { localStorage.removeItem(KEY); location.reload(); },
    resetPassword: async () => {}, completeProfile: async () => {},
    subscribe(col, cb) { (subs[col] ||= []).push(cb); setTimeout(() => cb(JSON.parse(JSON.stringify(s[col] || []))), 0); return () => {}; },
    async add(col, data) { const id = uid(); s[col].push({ id, createdAt: new Date().toISOString(), ...data }); save(); emit(col); return id; },
    async set(col, id, data) { const i = s[col].findIndex((x) => x.id === id); if (i < 0) s[col].push({ id, ...data }); else s[col][i] = { ...s[col][i], ...data }; save(); emit(col); },
    async update(col, id, data) { return this.set(col, id, data); },
    async remove(col, id) { s[col] = s[col].filter((x) => x.id !== id); save(); emit(col); },
    async listLogs(y) { return [...(s.logs[y] || [])].sort((a, b) => b.at.localeCompare(a.at)); },
    async addLog(y, log) {
      const at = new Date().toISOString();
      (s.logs[y] ||= []).push({ id: uid(), ...log, at, by: "me" });
      await this.update("youth", y, log.type === "prayed" ? { lastPrayedAt: at } : { lastContactAt: at });
    },
    async enablePush() { throw new Error("DEMO"); },
    async sendTestPush() {},
  };
}

export async function createBackend() {
  return DEMO ? demoBackend() : firebaseBackend();
}
export { COLS };
