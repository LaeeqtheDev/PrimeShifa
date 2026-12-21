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
