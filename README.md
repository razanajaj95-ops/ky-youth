# شبيبة KY — Youth Leaders App (Arabic)

An installable phone app for the youth leaders of the Evangelical Baptist Church, Kfar Yasif. It shows birthdays and gives each leader daily prayer and follow-up reminders. It also tracks prayer requests, meetings and attendance, and has encouraging verses to send on WhatsApp.

**Cost: free.** It uses only free plans: Firebase *Spark* (for logins, the database and push notifications) and GitHub (to host the app and send the daily reminder). You don't need a credit card.

**Is it a phone app?** Yes. You open the link once on your phone and tap **Add to Home Screen**. After that it has its own icon and opens full-screen with no browser bar. It also gets push notifications, on iPhone (iOS 16.4 or newer) and on Android. The only difference from a store app is that you install it from a link, not from the App Store or Google Play.

Until you add your Firebase keys, the app runs in **demo mode** with sample data.

---

## Project layout

| Path | What it is |
|---|---|
| `public/` | The app itself. There's no build step. |
| `public/firebase-config.js` | **The only file you edit.** Paste your Firebase keys here. |
| `firestore.rules` | Security rules. Paste them into the Firebase console. |
| `scripts/send-reminders.js` | Sends each leader one notification every morning at 08:00, Jerusalem time. |
| `.github/workflows/` | Publishes the app, and runs the reminder every morning, both for free. |

## Setup (about 30 minutes, all in the browser)

### A. Firebase (free Spark plan)
1. Go to <https://console.firebase.google.com> → **Add project** (for example `ky-youth`). Turn Google Analytics off.
2. Go to **Build → Authentication → Get started → Email/Password** and choose **Enable**.
3. Go to **Build → Firestore Database → Create database**. Pick location `eur3`, then choose **production mode**.
4. Open the **Rules** tab. Paste in the whole of `firestore.rules` and click **Publish**.
5. Go to **Project settings ⚙️ → General → Your apps → Web `</>`** and register the app. Copy the config values into `public/firebase-config.js`.
6. Go to **Project settings → Cloud Messaging → Web Push certificates → Generate key pair**. Copy the key into `vapidKey`.
7. Go to **Project settings → Service accounts → Generate new private key**. A `.json` file downloads. Keep it private and don't put it in the project folder.

### B. GitHub (free)
1. Create a free account at <https://github.com>. Then create a **New repository** (for example `ky-youth`). Make it **Public**, because free GitHub Pages needs that. Only the app's code is public; the youth data stays private in Firebase.
2. Click **Add file → Upload files**. Drag in everything from this folder, including the hidden `.github` folder, and commit.
   *On a Mac, press ⌘⇧. in Finder to show hidden folders.*
3. Go to **Settings → Pages → Source** and choose **GitHub Actions**.
4. Go to **Settings → Secrets and variables → Actions → New repository secret**. Name it `FIREBASE_SERVICE_ACCOUNT`, and for the value paste the whole contents of the `.json` file from step A7.
5. Open the **Actions** tab. Run **Publish app**, then copy the link it shows. It looks like `https://<username>.github.io/ky-youth/`.
6. Back in Firebase, go to **Authentication → Settings → Authorized domains → Add domain** and add `<username>.github.io`.

### C. First login and inviting leaders
1. Open the link and choose **«تمت دعوتي — إنشاء حساب»** ("I was invited — create account"). Register with the admin email. That email is set in `adminEmails` in `firebase-config.js` and in `bootstrapAdmins()` in `firestore.rules`. Registering with it makes you the admin.
2. Go to **المزيد → الإدارة → دعوة قائد** (More → Admin → Invite leader). Enter each leader's name and email, then send the WhatsApp invite the app writes for you.
3. Go to **الشباب** (Youth) to add the youth and assign each one to a leader.
4. To test notifications, open **Actions → Daily reminders → Run workflow**. That sends today's reminder right away.

### Each leader, on their phone
- **iPhone:** open the link in **Safari**. Tap Share → **Add to Home Screen**. Open the app from the home screen, then go to **المزيد → تفعيل الإشعارات** (More → Turn on notifications).
- **Android:** open the link in **Chrome**. Tap ⋮ → **Install app**, then go to **المزيد → تفعيل الإشعارات** (More → Turn on notifications).

## How the reminders work
Every morning at about 08:00, each active leader gets one notification with:
- 🎂 birthdays today (sent to every leader) and tomorrow
- 📅 meetings today or tomorrow, to pray for
- 🙏 their youth they haven't marked as prayed for in *N* days
- 💬 their youth they haven't contacted in *N* days
- 📖 the verse of the day

*N* is 7 by default. You can change it under **الإدارة → الإعدادات** (Admin → Settings). GitHub's scheduled runs can sometimes be late by a few minutes up to about half an hour.

## Making changes later
Edit a file on GitHub (pencil icon) → **Commit**. The app updates by itself in about a minute.
