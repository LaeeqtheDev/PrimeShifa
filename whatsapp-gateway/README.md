# Prime Shifa WhatsApp gateway

Sends booking confirmations from a WhatsApp number you link by QR code. Free, but **unofficial**:
use a spare SIM, not your main business number, and never message people who haven't booked.

## 1. Free server (Oracle Cloud Always Free)
Create an Ubuntu VM (any free shape), open SSH, then:
```
sudo apt update && sudo apt install -y nodejs npm   # need Node 20+, else: curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs
sudo npm i -g pm2
```
Upload this `whatsapp-gateway` folder, then inside it:
```
npm install
GATEWAY_KEY=<long random secret> node server.js
```
A QR code prints. On the spare phone: WhatsApp > Linked devices > Link a device > scan.
(No screen? Run with `PAIR_PHONE=92300XXXXXXX` to get a pairing code instead.)
When it says "WhatsApp connected", stop it (Ctrl+C) and run it forever:
```
GATEWAY_KEY=<same secret> pm2 start server.js --name wa-gateway
pm2 save && pm2 startup
```
Keep the `auth` folder: it is the login. Back it up.

## 2. Make it reachable over HTTPS (free)
Convex must call it over HTTPS. Easiest: Cloudflare Tunnel.
```
cloudflared tunnel --url http://localhost:3000
```
It prints `https://something.trycloudflare.com`. (For a permanent address, create a named tunnel with a free Cloudflare account.)

## 3. Tell the website
From the website project:
```
npx convex env set WHATSAPP_GATEWAY_URL https://something.trycloudflare.com
npx convex env set WHATSAPP_GATEWAY_KEY <same secret>
```
Check: open `https://something.trycloudflare.com/health` -> `{"ok":true,"connected":true}`.
