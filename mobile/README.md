# Mobile app

Expo SDK 58 · Expo Router · NativeWind 4 · Reanimated 4 · Zustand (persisted)

**9 languages:** English, Français, العربية (RTL), Deutsch, Español, Русский, 日本語, 中文, Türkçe. Starts in the phone language when supported.
**30 currencies** with their own symbols and decimals: dinars (DZD, TND, LYD, KWD, BHD, JOD, IQD, RSD), dollars (USD, CAD, AUD, NZD, HKD, SGD, TWD) and others (EUR, GBP, CHF, MAD, EGP, SAR, AED, QAR, TRY, RUB, JPY, CNY, KRW, INR, BRL). Amounts are stored in a base currency (DZD, the price data currency) and converted with an indicative, user-editable rate.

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
| Tab bar | **Today · Nutrition · Shopping · Budget** |
| `/onboarding` | 3 animated slides, language choice, first name |
| `/` (tab) | **Today**: progress ring, hydration bottle, Quran tracker (pages/day goal, khatma progress, streak), bills summary, habits timeline, tasks |
| `/market` (tab) | **Shopping** = Prices + Basket behind one segmented switch (`?view=basket` deep-links). **Prices**: reference-basket index with 30-day chart, one price per product, search, 10 categories (70 products), 7-day trend per product. Long-press a product to set your own price |
| `/product/[id]` | Price per market, "adjust my price", 7/30/60-day chart, min/avg/max, nutrition (food only), protein per reference amount of your currency, add to basket |
| `/adjust` (modal) | Your own price per market. It replaces market data everywhere (basket, budget, recipes) and is marked "mon prix" |
| `/bills` | **Bills**: due this month, monthly average, overdue / this week / later groups, one-tap "Payer", 6-month chart, payment history |
| `/bill` (modal) | Create / edit a bill: electricity, gas, water, internet, mobile, rent, insurance, TV, school, gym, other; provider suggestions (Sonelgaz, ADE/SEAAL, Idoom, Mobilis/Djezzy/Ooredoo…), due date, frequency |
| ↳ Basket view | **Basket**: daily grocery budget, macro rings vs targets, best protein-per-money picks, items with steppers, **Confirm purchase** → recorded as a grocery expense |
| `/budget` (tab) | **Budget**: monthly limit ring, safe-to-spend per day, end-of-month projection, alert threshold, quick-add chips, spending by category vs category limits (paid bills included automatically), 6-month chart, recent expenses, floating “add expense” |
| `/expense`, `/budget-settings` (modals) | Add/edit an expense; monthly limit, daily grocery budget, alert at 70–100 %, per-category limits |
| `/currency`, `/language` (modals) | Currency picker grouped by dinars / dollars / others with editable exchange rate; language picker |
| `/nutrition` (tab) | **Nutrition**: goal (cut / maintain / bulk) → kcal & macro targets, meal-prep entry card with recipe previews, protein-per-money leaderboard |
| `/recipes`, `/quran` | Meal-prep recipes (cost / kcal / protein per portion, add ingredients); Quran reading page |
| `/profile` | Opened from the avatar in every tab header: Name, theme colour, language, currency, budget settings, bills, my prices, default market, body stats, hydration target + hot-climate toggle, routines, data source, reset |
| `/routine` (modal) | Create / edit / delete a routine: type, name, time, days |
| `/report` (modal) | Report a price you paid (warns on unit/centimes mistakes) |
| `/add-items` (modal) | Catalogue picker with search in any language |

## Code layout

```
src/app/        routes (Expo Router)
src/ui/         design system: Txt (Cairo + RTL), kit (Card, Button, Badge, Chip, Stepper, Field…),
                motion (PressScale + haptics, staggered entrances), Ring, Charts, Segmented, TabBar, Toast
src/data/       catalogue, recipes, currencies, bills, demo price history, optional live API overlay
src/lib/        calculations (totals, macro & water targets, protein value), formatting, dates
src/store/      persisted app state (Zustand + AsyncStorage, versioned with migrations)
src/theme/      colour themes: --brand-* CSS variables (Tailwind `brand-*` classes) + useTheme() hex palette
src/i18n/       one file per language, each type-checked against fr.ts (a missing key is a compile error); products.ts = product names
src/lib/money   currency conversion + locale formatting (separators, symbol position, Arabic-script symbols)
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
