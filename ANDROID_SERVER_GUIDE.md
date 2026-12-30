# Android Phone ko Server aur Database kaise banayein (Dynamic IP Ready)

Is guide se aap bina computer ke apna **Android phone hi server aur database** bana sakte hain. App me koi IP address hardcoded nahi hai, isliye **IP change hone par bhi app bina kisi edit ke kaam karta hai**.

---

## Step 1: Termux install karein
- **Play Store se nahi**, balki **F-Droid** se **Termux** install karein.
- Termux open karein aur ye commands chalayein:

```bash
pkg update && pkg upgrade -y
pkg install nodejs-lts git -y
```

## Step 2: Repository phone par download karein
```bash
git clone <aapka-github-repo-url> folio360
cd folio360
```

---

## Dynamic IP ke liye 3 Best Tarike (apni pasand ka ek chunein)

### Tarika 1: Free Internet Link (Cloudflare Quick Tunnel) — Sabse Aasan
Phone ka Wi-Fi / 4G / 5G IP change ho jaye to bhi **tunnel apne aap reconnect** kar leta hai. Kisi account ya router setting ki zarurat nahi hai.

1. Ek baar install karein:
```bash
pkg install cloudflared -y
```
2. Server aur tunnel ek hi command se start karein:
```bash
bash start-phone.sh tunnel
```
3. Screen par ek `https://....trycloudflare.com` link aayega — usse kisi bhi mobile ya computer browser me khol lein.

*(Note: Termux band karke dobara chalane par naya `trycloudflare.com` link milta hai. Is link ko private hi rakhein.)*

---

### Tarika 2: Permanent Fixed Link (Kabhi nahi badlega!)
Agar aap chahte hain ki phone restart ho ya IP change ho, tab bhi link **hamesha same** rahe (jaise `https://folio.aapka-domain.com`):

1. Cloudflare Zero Trust (free plan) me apna Tunnel banayein aur `http://127.0.0.1:3000` par route set karein.
2. Termux me `folio360/.env` file banayein aur usme ye daalein (apna token GitHub par upload na karein):
```env
PUBLIC_URL=https://folio.aapka-domain.com
CLOUDFLARE_TUNNEL_TOKEN=aapka_cloudflare_token
```
3. Ab bas ye chalayein:
```bash
bash start-phone.sh named
```

*(Note: Public internet par access ke liye Cloudflare Zero Trust Access se email/PIN lock laga dena best rehta hai.)*

---

### Tarika 3: Private Permanent Name (Tailscale — Free & Secure)
Agar sirf apne aur family ke phones/PC se access karna hai (public link nahi chahiye):

1. Server wale phone aur dusre devices par **Tailscale** app install karke same account se login karein.
2. Server start karein:
```bash
bash start-phone.sh
```
3. Tailscale aapke phone ko ek **permanent fixed naam/IP** deta hai (jaise `http://my-phone:3000` ya `http://100.x.x.x:3000`). Phone Wi-Fi se Jio/Airtel 4G/5G par switch ho jaye tab bhi ye address **kabhi nahi badalta**.

---

### Tarika 4: Same Wi-Fi ya Phone Hotspot (Auto Dynamic IP Monitor)
```bash
bash start-phone.sh
```
- Server har **15 second** me phone ka IP check karta hai.
- Jab bhi IP change hota hai, Termux screen par apne aap naya `http://<naya-ip>:3000` link print ho jata hai.
- *(Note: Mobile data par Jio/Airtel/Vi CGNAT lagate hain, isliye sirf DuckDNS jaisi service bahar se direct connect nahi ho pati — bahar se access ke liye Tarika 1, 2 ya 3 hi use karein.)*

---

## Database kahan save hota hai?
Saara data seedhe aapke Android phone ki is file me save hota hai:
- `data/folio360-db.json` (main database)
- `data/folio360-db.backup.json` (auto safety backup)

*(Yeh folder `.gitignore` me add hai taaki aapka personal accounting data galti se GitHub par push na ho.)*

## Zaroori Tips
- Termux ko background me band na hone dein: Android Settings me **Termux → Battery → Unrestricted** rakhein.
- `start-phone.sh` apne aap `termux-wake-lock` chalu kar deta hai (agar installed ho) taaki screen off hone par bhi server active rahe.
- Server band karne ke liye `Ctrl + C` dabayein (server aur tunnel dono safely band ho jayenge).
