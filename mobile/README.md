# Mobile app (Expo SDK 58 + NativeWind 4)

```bash
cd mobile
npm install
npx expo start          # then press  w = browser · a = Android emulator · or scan the QR with Expo Go
```

| How | Steps |
|---|---|
| **Browser** (fastest) | `npx expo start --web`, then open http://localhost:8081. Use DevTools device mode (e.g. 390×844) for a phone-sized view. |
| **Your phone** | Install **Expo Go** (Play Store / App Store) and scan the QR from `npx expo start`. Phone and PC on the same Wi-Fi; if not, `npx expo start --tunnel`. |
| **Android emulator** | Start an emulator from Android Studio, then press `a`. |

Without configuration the screen runs on **demo data** (fictional prices, amber banner at the top).

## Against the real API

1. Run the backend (see root README): Postgres + Redis, `npm run dev` in `backend/`.
2. Create `mobile/.env`:
   ```
   # Browser: localhost works. Phone: use your PC's LAN IP (ipconfig → IPv4), never localhost.
   EXPO_PUBLIC_API_URL=http://192.168.1.20:3000
   ```
3. Restart with a clean cache: `npx expo start --clear`.

If the API is unreachable the screen falls back to demo data and says so in the banner. Prices only show
once observations exist and the rollup has run (or an admin override is set).

## What to try

- Toggle **FR ↔ دارجة**: layout flips right-to-left, units and currency switch (DA ↔ دج).
- Switch **Souk ↔ Supérette**: prices change; *Lait en sachet* shows the "other market" badge (no supermarket price).
- Push the basket over the budget: the bar and the remaining amount turn red.
- Search `batata`, `dhi`, `djaj`, `عدس`.
- Tap a "best protein per 100 DA" chip to add it to the basket.

## Checks

```bash
npx tsc --noEmit
npx expo-doctor
npx expo export --platform web --platform android   # full production bundle build
```
