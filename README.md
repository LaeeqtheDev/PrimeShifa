# Prime Shifa Home Care

Website, booking system and phone admin for Prime Shifa Home Care Nursing Service, Lahore.
React, TypeScript, Vite and Convex.

## Publish an update

Do these in order. The database must know about a feature before the website uses it.

```bash
npx convex deploy
```

Then merge to `main`; Vercel builds and publishes the site.

## Run it on a computer

```bash
npm install
npx convex dev
```

In a second terminal:

```bash
npm run dev
```

Without `VITE_CONVEX_URL` the public pages still work and booking opens WhatsApp with the details.

## Change a price, phone number or address

Everything comes from `src/site/facts.ts`: the pages, the price calculator, Google's structured data and `llms.txt`.
Also update `priceDate` there, and check the prices written in sentences in `src/site/services.ts` and `src/site/guides.tsx`.
Update the Google rating in `facts.ts` (`reviews`) when it changes.

## Change the photos and gallery

Put a large file and a small one (`name.webp`, about 1400 px wide, and `name-s.webp`, about 720 px) in `public/photos`.
The gallery list is in `src/site/facts.ts`; the photo for each service is `PHOTO` in `src/site/services.ts`.
The current people photos are free stock pictures (mostly Pexels). Replace them with your own when you have them.

## How the pages are built

* `src/site/` is the public site. `npm run build` writes every page as finished HTML, so search engines and AI
  assistants can read it without running scripts. It also writes `sitemap.xml`, `robots.txt` and `llms.txt`.
* English lives at `/`, Urdu at `/ur`. Service text in both languages is in `src/site/services.ts`.
* `src/app/` and `src/components/` are the interactive screens: `/book`, `/join`, `/cancel`, `/staff/<link>`, `/admin`.
* Set `VITE_SITE_URL` in Vercel when the site gets its own domain. Until then it uses `https://prime-shifa.vercel.app`.
* Links you can share: `/book?service=ECG` opens the booking form with that service chosen.

## Staff and their documents

In `/admin`, open **Staff**.

1. **Add someone**: name, WhatsApp number, kind of work. Press **Send the link**. (People can also apply at `/join`;
   they appear under "Asked to join" and get a link only when you press **Ask for documents**.)
2. They open the private link, agree, and take a photo of each paper. No account or password.
3. You get a notification, open each document, and approve it or send it back with a reason.
4. When every required paper is approved, press **Clear for work**.
5. On a booking, choose **Who is going?** Only cleared people are listed, and the server refuses anyone else.
   A licence that runs out blocks them again by itself.

Which papers each role needs is in `convex/staffRules.ts`. You can mark one "Not needed" for a single person.
Files are in private storage and only open for a signed-in admin (`convex/http.ts`). Links stop after 30 days.
**Remove and delete documents** erases the person and their files.

## How double-booking is prevented

`convex/bookings.ts` runs `create` as one transaction: it checks the slot again, then saves. Two people sending the same
time at once cannot both get it. `SLOT_CAPACITY` in `convex/shared.ts` is how many patients can share one hour (now 1);
raise it when several nurses work at the same time.

## Admin password

First sign-in: set a one-time setup password, then sign in. The page makes you choose your own password
(10+ characters), which is stored only as a salted hash. After that the setup password stops working.
```
npx convex env set ADMIN_KEY "any one-time password"
```
* 5 wrong passwords lock logins for 15 minutes.
* Change the password any time in the admin under "Phone app and password"; every other device is signed out.
* **Forgot it?** On your computer, in the project folder:
  ```
  npx convex run adminData:clearPassword
  npx convex env set ADMIN_KEY "a new one-time password"
  ```
  then sign in at `/admin` and choose a new permanent password.

## Admin on the phone, with notifications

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

## WhatsApp confirmations (Meta Cloud API)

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

## Without Meta: Telegram alerts (free)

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
