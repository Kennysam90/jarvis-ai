# 🤖 Jarvis AI — voice assistant for Android

A sellable AI assistant that controls an Android phone **only with the user's
permission**. Built with React Native + Expo.

> **Honest scope:** Android only (iPhone blocks calls/SMS/control). Money moves
> via **USSD** — Jarvis builds your bank's transfer code and opens the dialer;
> **you enter your PIN on your SIM**. Jarvis never sees your bank login or PIN.

## What it can do (Phase 1 — built)
| Command example | What happens |
|---|---|
| "Call Mum" | Resolves contact → opens dialer with the number |
| "Text David I'm on my way" | Opens SMS composer pre-filled → you tap send |
| "Send 5000 to 0123456789" | Builds USSD transfer code → dialer → you enter PIN |
| "Book a meeting tomorrow 3pm" | Adds event (+30-min reminder) to your calendar |
| "Open WhatsApp" | Launches the app |
| "What's the capital of France?" | Just answers |

Every sensitive action shows a **Confirm sheet** first. Money shows a red warning.

## Wake word — "just call its name" 🗣️
When wake is on (green dot in the header), you don't open the app — say the wake
word, the assistant answers *"Yes?"*, then you say your command.
- Powered by **Picovoice Porcupine** (free) — a tiny on-device model that listens
  ONLY for the hotword, not your conversations. Full speech recognition turns on
  only AFTER the wake word fires.
- During setup you **name the assistant** and pick a **built-in wake word**
  (Jarvis, Computer, Bumblebee, Picovoice, Terminator). Get a free AccessKey at
  https://console.picovoice.ai.
- For your assistant to answer to a **fully custom name**, train a free `.ppn`
  model in the Picovoice Console and load it (see `src/wake/service.js`).
- **App-closed / screen-off listening** needs a foreground service (a permanent
  notification; uses some battery). Permissions are already declared; wire the
  native foreground service when you productionise. While the app is open or
  recently backgrounded it works as-is.

## First-run setup
On first launch the app shows **Onboarding**: name the assistant, choose the wake
word, enter your name, add the Picovoice key, and optionally your bank USSD code
and an AI key. You can change all of it later in ⚙️ Settings.

## How the AI works
- **Production (recommended):** set `JARVIS_BROKER_URL` to your NOVA server's
  endpoint so the Gemini/FreeAI key **never ships inside the app**:
  ```bash
  JARVIS_BROKER_URL=https://nova-ai-bot-b4bi.onrender.com/jarvis npx expo run:android
  ```
  Optional auth: set `JARVIS_BROKER_TOKEN` on the NOVA server and send it as the
  `x-jarvis-token` header (add it in `src/ai/brain.js`).
- **Dev/testing:** paste a Gemini key in **Settings** (stored in SecureStore).

The model replies in strict JSON (`{ say, action }`); the app parses it, previews
the action, asks for confirmation, then runs it. See `src/ai/prompt.js`.

## Run it (needs an EAS dev build — NOT Expo Go)
```bash
cd jarvis-ai
npm install
# plug in an Android phone (USB debugging on) or start an emulator:
npx expo prebuild --platform android
npx expo run:android
```
Or build an installable APK to share/sell:
```bash
npm i -g eas-cli && eas login
eas build --profile preview --platform android
```

## First-time setup in the app
1. Open **⚙️ Settings**
2. Enter your **name**
3. Enter your **bank USSD template**, e.g. GTB `*737*1*{amount}*{account}#`
   (`{amount}` and `{account}` are filled per transfer)
4. Add an **AI key** (dev) or deploy a broker and set `JARVIS_BROKER_URL`

## Project layout
```
App.js                  entry
src/ai/brain.js         talk to AI (broker or Gemini) → {say, action}
src/ai/prompt.js        the "Jarvis" system prompt
src/actions/registry.js action type → handler + needs-confirm
src/actions/*.js        call, sms, money(USSD), calendar, openApp, contacts
src/permissions/        Android runtime permission requests
src/voice/              speech-to-text (mic) + text-to-speech
src/ui/ChatScreen.js    main voice+chat screen
src/ui/ConfirmSheet.js  the approval gate
src/ui/SettingsModal.js name / bank template / AI key
```

## Roadmap
- **Phase 2:** read notifications, control settings (wifi/torch/brightness),
  read & summarise unread messages (Notification Listener service).
- **Phase 3 (needs native module + Play exemption):** fully silent SMS send and
  auto-place calls; USSD response reading via an Accessibility service.
- **Phase 4 (product):** user accounts, subscription (reuse NOVA's engine),
  per-user AI limits, wake-word ("Hey Jarvis").
- **Payments option:** add a Paystack/Flutterwave **wallet** so Jarvis can send
  without USSD (licensing permitting).

## ⚠️ Selling / Play Store notes
- `CALL_PHONE` + any SMS permission get **extra Play review**. The composer-based
  design here avoids `SEND_SMS`, which keeps review simpler. For silent send you
  must declare the app as a default SMS handler or get an exemption — or
  distribute the APK directly.
- Be transparent in your listing + a clear privacy policy: Jarvis acts only on
  explicit user confirmation and does not store bank PINs.
