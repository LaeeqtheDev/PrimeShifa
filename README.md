# Prime Shifa Home Care

React + TypeScript + Vite site for Prime Shifa Home Care Nursing Service. Bookings are stored in **Convex** (so taken slots disappear for everyone, live)
and confirmations go out through the **Meta WhatsApp Cloud API**.

## 1. Run it

```bash
npm install
npm run fetch-assets     # downloads the images (Node 18+)
npx convex dev           # first run: log in, creates the project, writes VITE_CONVEX_URL to .env.local
npm run dev              # in a second terminal
```

Without `VITE_CONVEX_URL` the site still works: the form falls back to opening WhatsApp with the details.

## 2. How double-booking is prevented

`convex/bookings.ts → create` runs as a serializable transaction: it re-checks the slot, then inserts. Two people
submitting the same time at once cannot both win; the loser gets "that time was just booked". The form also
subscribes to `takenSlots` so booked times show as "(booked)" live. Hours live in `convex/shared.ts`
(Mon-Fri 10-5, Sat to 2 PM, Sun closed, `SLOT_CAPACITY = 1`; raise it if several therapists work in parallel).

## 3. WhatsApp confirmations (Meta Cloud API)

1. Create a Meta Business account and a WhatsApp app at developers.facebook.com. Use a number that is not already on the WhatsApp app. Meta's free test number can message up to 5 verified numbers for testing.
2. Create two **Utility** templates (language English):
   - `booking_confirmation`: `Hello {{1}}, your Prime Shifa home care visit is confirmed. Service: {{2}} Date: {{3}} Time: {{4}} Please keep your phone nearby. If you need to change or cancel, please reply to this message.`
   - `new_booking_alert`: `New booking at Prime Shifa. Patient: {{1}} Phone: {{2}} Service: {{3}} Date: {{4}} Time: {{5}} Address: {{6}} Notes: {{7}}`
3. Set the secrets:

```bash
npx convex env set WHATSAPP_TOKEN <permanent system-user token>
npx convex env set WHATSAPP_PHONE_NUMBER_ID <phone number id>
npx convex env set CLINIC_WHATSAPP 923454071872
# optional: WHATSAPP_TEMPLATE_LANG (en), WHATSAPP_PATIENT_TEMPLATE, WHATSAPP_CLINIC_TEMPLATE
```

If a message fails, the booking is kept and the failure is stored on the booking (`messageError`) in the Convex dashboard.

## 4. Cancelling a booking

Convex dashboard → Functions → `bookings:cancel` → run with `{ "id": "<booking id>" }`. The slot is freed immediately.

## 5. Deploy

```bash
npx convex deploy
```

Set `VITE_CONVEX_URL` to the **production** URL in your host's environment variables (e.g. Vercel), then deploy the site.
Re-run `npx convex env set ...` against production as well.

## 3b. No-Meta option: Telegram alerts (free)

Use this if you can't set up the Meta WhatsApp Cloud API. Every new booking sends the clinic a Telegram message with
all details and a **Confirm to patient on WhatsApp** button that opens WhatsApp with the confirmation already written.

1. In Telegram, message **@BotFather**, send `/newbot`, pick a name, copy the **bot token**.
2. Open your new bot and press Start (send it any message).
3. Get your chat id: open `https://api.telegram.org/bot<TOKEN>/getUpdates` and copy `"chat":{"id":123456789}`.
   For a team, add the bot to a group and use that group's id (starts with `-`).
4. Set the keys:
   ```
   npx convex env set TELEGRAM_BOT_TOKEN <token>
   npx convex env set TELEGRAM_CHAT_ID <chat id>
   ```
5. Book a test slot on the site. The alert should arrive within seconds.

The patient sees an on-screen confirmation. If the Meta keys are also set, both channels run.

## 3c. Clinic bookings page and password

Open `https://YOUR-SITE/admin`. It lists every booking live, with **Confirm on WhatsApp**, **Call** and **Cancel**.
After you cancel a booking, a **Tell patient on WhatsApp** button appears on that card with the message written.
Patients can also cancel themselves at `/cancel` with their booking code and phone number; you get a phone
notification and the slot is freed.

First sign-in: set a one-time setup password, then sign in. The page makes you choose your own password
(10+ characters), which is stored only as a salted hash. After that the setup password stops working.
```
npx convex env set ADMIN_KEY "any one-time password"
```
* 5 wrong passwords lock logins for 15 minutes.
* Change the password any time from the admin page ("Change password"); every other device is signed out.
* **Forgot it?** On your computer, in the project folder:
  ```
  npx convex run adminData:clearPassword
  npx convex env set ADMIN_KEY "a new one-time password"
  ```
  then sign in at `/admin` and choose a new permanent password.

## 3e. Admin phone app with notifications

Open `https://YOUR-SITE/admin` on your phone and log in once (it stays logged in). New bookings appear in the list
by themselves while the app is open. To get a notification when the app is closed:

1. Generate keys once: `npx web-push generate-vapid-keys`
2. Put the **public** key in `.env` as `VITE_VAPID_PUBLIC_KEY=...` (and in your host's environment variables).
3. Put both keys in Convex:
   ```
   npx convex env set VAPID_PUBLIC_KEY <public key>
   npx convex env set VAPID_PRIVATE_KEY <private key>
   npx convex env set VAPID_SUBJECT mailto:your@email.com
   ```
4. Run `npx convex dev` (or `npx convex deploy`) so the new functions upload, then rebuild the site.
5. On the phone: Android Chrome: menu > Install app. iPhone (iOS 16.4+): Safari > Share > Add to Home Screen, then open the app from the home screen.
6. In the app press **Turn on new-booking notifications** and allow them.

Notifications need HTTPS (localhost works for testing). Keep the private key secret.

## 4. Going live (checklist)

The development database (`npx convex dev`) is separate from the live one. For the real site:

1. `npx convex deploy` creates the production deployment. Copy its URL.
2. Set the env vars on the **production** deployment: `npx convex env set --prod ADMIN_KEY "..."` and, for
   notifications, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. Generate **new** VAPID keys for
   production (never reuse the ones from testing).
3. On your host (Vercel) set `VITE_CONVEX_URL` (production URL), `VITE_VAPID_PUBLIC_KEY` and `VITE_SITE_URL`
   (e.g. `https://primeshifa.com`). `VITE_SITE_URL` switches on the sitemap, canonical links and social preview.
4. Deploy. `vercel.json` already sends every path (`/privacy`, `/admin`, `/cancel`, `/case-studies/...`) to the app.
5. Sign in at `/admin`, choose your password, install the app on your phone and turn on notifications.
6. Run `npm audit` and Lighthouse (Chrome DevTools) on the live URL.
