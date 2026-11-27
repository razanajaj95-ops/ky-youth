// ضعي هنا إعدادات مشروع Firebase (من: Project settings → Your apps → Web app → Config).
// طالما بقيت القيم "PASTE..." يعمل التطبيق في "وضع التجربة" ببيانات نموذجية.
self.FIREBASE_CONFIG = {
  apiKey: "AIzaSyDruITEqCL-mi32XRLdSMcsaG6kzU12GHo",
  authDomain: "kychurch-youth.firebaseapp.com",
  projectId: "kychurch-youth",
  storageBucket: "kychurch-youth.firebasestorage.app",
  messagingSenderId: "3882927989",
  appId: "1:3882927989:web:5f6848262fb6420cb1b53c",
  // Project settings → Cloud Messaging → Web Push certificates → Key pair
  vapidKey: "BEoz0OX8I9GY2i5TbYGr49bJFnOj6ZHzmFkR2cdQqf5gNddwAZ78Ump-7b1USedwWnxaEPkQs67_O3L5xGoSfRY",
  // البريد الذي يصبح مسؤولا تلقائيا عند التسجيل لأول مرة (يجب أن يطابق firestore.rules)
  adminEmails: ["razanajaj95@gmail.com"],
};
