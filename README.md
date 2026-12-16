# Compare Ghana

Ghana's price-comparison marketplace — compare electrical gadgets, electronics,
insurance and promotions across shops, all priced in Ghana cedis (GHS).

**Developer:** MindsEYE Cr8tive Ltd.
**Platforms:** Android & iOS (React Native + Expo, SDK 58)

## Features (v1 — core marketplace)

- Product catalogue with search, category/brand/price filters
- Side-by-side product comparison (up to 3 products)
- Per-shop offers with prices in GH₵, promo codes and "best price" highlighting
- Favourites saved locally (AsyncStorage)
- Shopping enquiries sent to shops
- Nearby shop discovery via GPS (expo-location) with distance sorting
- Ghanaian regions and categories built in
- Email/password authentication via Firebase Auth (Firestore backend)
- Pluggable payment providers (Paystack + Hubtel) — backend-verified only
- Firestore security rules with role-based access (customer / seller / admin)

## Project structure

```
src/
  app/                  Expo Router screens
    (tabs)/             Home, Browse, Compare, Saved, Shops, Account
    auth/               Login & register
    product/[id].tsx    Product detail + offers + enquiry
  components/           Reusable UI (ProductCard, SearchBar, PriceTag, Stars, EmptyState)
  config/               firebase.ts, ghana.ts (regions/categories), theme.ts
  context/              AuthContext
  hooks/                useCatalogue, useFavourites/useCompareList
  services/             auth, products (Firestore + seed fallback), storage, payments
  types/                Shared TypeScript types
  utils/                GHS formatting, haversine distance
```

## Getting started

```bash
npm install
cp .env.example .env   # fill in Firebase config
npx expo start
```

The app runs in **demo mode** without Firebase: it browses built-in seed data.
Set the `EXPO_PUBLIC_FIREBASE_*` variables to enable accounts and live data.

## Firebase setup

1. Create a project at https://console.firebase.google.com
2. Enable **Authentication → Email/Password**
3. Create a **Firestore** database
4. Deploy rules & indexes:

   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore
   ```

5. Copy the web app config into `.env` (see `.env.example`)

Seed the catalogue by adding documents to the `products`, `shops` and
`promotions` collections (schema in `src/types/index.ts`). Set a user's
`role` to `admin` in `users/{uid}` to manage catalogue data.

## Payments

The app never stores secret keys. `src/services/payments.ts` calls your
backend (`EXPO_PUBLIC_API_BASE_URL`), which must:

- `POST /payments/paystack/initialize` → returns `{ reference, authorization_url }`
- `POST /payments/paystack/verify` → server-side verification with Paystack secret key
- `POST /payments/hubtel/initialize` → returns `{ checkoutUrl, clientReference }`
- `POST /payments/hubtel/verify` → server-side verification with Hubtel secret key

Always verify transactions on the backend before fulfilling orders.

## Building & deployment

```bash
npm install -g eas-cli
eas login

# Development build (includes native modules)
eas build --profile development --platform android

# Preview APK (internal distribution)
eas build --profile preview --platform android

# Production builds (AAB for Play Store, IPA for App Store)
eas build --profile production --platform all

# Submit
eas submit --platform android
```

App identifiers: `com.mindseye.compareghana` (Android package / iOS bundle ID).

## Roadmap

- [x] Insurance plan comparison module (`/insurance`, Firestore `insurancePlans`)
- [x] Push notifications — Expo push token registration stored on user doc
- [x] Payment checkout UI — Paystack/Hubtel provider selection, hosted checkout via `expo-web-browser`, server-side verify (`/checkout`)
- [x] Seller registration & product listing (`/seller`, Seller Centre)
- [x] Admin panel — role-gated stats + quick product/promotion creation (`/admin`)
- [ ] Admin web dashboard (full product/seller/order management, analytics)
- [ ] Cloud Functions / Node backend for payment verification & webhooks
- [ ] Order tracking & seller order management
