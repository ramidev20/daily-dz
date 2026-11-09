# Mobile app

Expo SDK 58 · Expo Router · NativeWind 4 · Reanimated 4 · Zustand (persisted) · French / Arabic (RTL)

```bash
cd mobile
npm install
npx expo start          # w = browser · a = Android emulator · scan the QR code with Expo Go
```

| How | Steps |
|---|---|
| **Your phone** (best for animations and haptics) | Install **Expo Go**, scan the QR code from `npx expo start`. Phone and PC on the same Wi-Fi, or use `npx expo start --tunnel`. |
| **Browser** | Press `w`, or open http://localhost:8081. Use DevTools device mode (≈390×844). Haptics are off on web. |
| **Android emulator** | Start an emulator from Android Studio, then press `a`. |

On first launch you get the onboarding. Use Profile → *Réinitialiser* to see it again.

## Screens

| Route | Screen |
|---|---|
| `/onboarding` | 3 animated slides, language choice, first name |
| `/` (tab) | **Today**: progress ring, hydration bottle, Quran tracker (pages/day goal, khatma progress, streak), bills summary, habits timeline, tasks |
| `/prices` (tab) | **Prices**: reference-basket index with 30-day chart, souk/supermarket switch, search, 10 categories (70 products), 7-day trend per product. Long-press a product to set your own price |
| `/product/[id]` | Price per market, "adjust my price", 7/30/60-day chart, min/avg/max, nutrition (food only), protein per 100 DA, add to basket |
| `/adjust` (modal) | Your own price per market. It replaces market data everywhere (basket, budget, recipes) and is marked "mon prix" |
| `/bills` | **Bills**: due this month, monthly average, overdue / this week / later groups, one-tap "Payer", 6-month chart, payment history |
| `/bill` (modal) | Create / edit a bill: electricity, gas, water, internet, mobile, rent, insurance, TV, school, gym, other; provider suggestions (Sonelgaz, ADE/SEAAL, Idoom, Mobilis/Djezzy/Ooredoo…), due date, frequency |
| `/basket` (tab) | **Basket**: editable daily budget, macro rings vs targets, best protein-per-dinar picks, items with steppers |
| `/nutrition` (tab) | **Nutrition**: goal (cut / maintain / bulk) → kcal & macro targets, 6 meal-prep recipes with cost per portion, protein-per-DA leaderboard |
| `/profile` (tab) | Name, **theme colour** (Nuit · Océan · Sahara · Grenade · Émeraude), shortcuts (bills, my prices), language, wilaya, default market, budget, body stats, hydration target, routines, data source, reset |
| `/routine` (modal) | Create / edit / delete a routine: type, name, time, days |
| `/report` (modal) | Report a price you paid (warns on unit/centimes mistakes) |
| `/add-items`, `/wilaya` (modals) | Catalogue picker, wilaya picker |

## Code layout

```
src/app/        routes (Expo Router)
src/ui/         design system: Txt (Cairo + RTL), kit (Card, Button, Badge, Chip, Stepper, Field…),
                motion (PressScale + haptics, staggered entrances), Ring, Charts, Segmented, TabBar, Toast
src/data/       catalogue, recipes, wilayas, demo price history, optional live API overlay
src/lib/        calculations (totals, macro & water targets, protein value), formatting, dates
src/store/      persisted app state (Zustand + AsyncStorage, versioned with migrations)
src/theme/      colour themes: --brand-* CSS variables (Tailwind `brand-*` classes) + useTheme() hex palette
src/i18n/       fr.ts / ar.ts (ar is type-checked against fr: a missing key is a compile error)
```

## Live prices

Prices are **fictional demo data** (amber "Démo" badge) until you point the app at the backend:

```
# mobile/.env (browser: localhost works; phone: use your PC's LAN IP)
EXPO_PUBLIC_API_URL=http://192.168.1.20:3000
```

Then `npx expo start --clear`. If the API can't be reached, the badge turns red and demo prices are used.

## Checks

```bash
npx tsc --noEmit
npx expo-doctor
npx expo export --platform web --platform android --output-dir dist-check   # full bundle build (git-ignored)
```
