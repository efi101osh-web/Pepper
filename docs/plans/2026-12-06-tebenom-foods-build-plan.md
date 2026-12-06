# Tebenom Foods: build plan

**Goal:** A public storefront where customers order pepper by the kilogram without an account, and a phone-first private dashboard where the owner runs products, prices, availability, orders, payments and business settings.

**Architecture:** Next.js App Router renders every page on the server. All reads and writes go through server code using the Firebase Admin SDK. The browser never talks to Firestore directly, and the Firestore rules deny all client access. Admin sign-in uses Firebase Authentication through its REST API from the server. The server then sets an httpOnly session cookie, and every admin page and action checks that cookie and an `admins/{uid}` record. Product images are uploaded straight from the phone to Cloudinary, using a signature from an admin-only endpoint.

**Stack:** Next.js 16.5 (App Router, Cache Components), React 19.3, TypeScript 5, Tailwind CSS 4.3, firebase-admin 14.5, zod 4.6, lucide-react 1.88, Vitest 5 (dev), Firebase Emulator Suite (local testing only).

**Spec:** the owner's brief, "Tebenom Foods — Software Engineering Brief & Master Development Instructions" (kept outside the repo because it contains the private notification number).

## Global constraints

- No prices, business name or contact details hardcoded in components. All of them come from Firestore. Defaults live in one file (`src/lib/config/defaults.ts`) and are used only for seeding and as a fallback.
- The notification number is never committed, shown publicly or sent to the browser. The seed reads it from `SEED_NOTIFICATION_PHONE` in `.env.local`.
- Quantities are whole kilograms with a minimum of 1. Prices are whole naira (integers), so totals are exact.
- Availability is `AVAILABLE | LOW_STOCK | UNAVAILABLE`. Product status is `ACTIVE | INACTIVE | ARCHIVED`.
- Order status is `NEW | AWAITING_CONFIRMATION | CONFIRMED | PROCESSING | COMPLETED | CANCELLED`. Payment status is `UNPAID | PAYMENT_PENDING | PAID`. Payment method is `BANK_TRANSFER | CASH`.
- No customer accounts, payment gateway, tracking portal, discounts or delivery-fee calculation.
- No paid services and no external notification provider until the owner chooses one.
- UI: Lucide icons only, no emoji, no fake testimonials or claims, no placeholder copy, sentence case, no all-caps eyebrows.
- No commits or pushes without the owner's explicit approval.

## Review focus

1. **Price changes between adding to cart and checkout.** The server rejects the order with the new prices. The cart updates and asks the customer to review, and it never silently charges a different amount. *(Task 5.2: `rejects stale expected price`.)*
2. **Double-tapping "Place order" or a flaky connection resending.** One order only, and the same reference comes back. *(Task 5.2: `same idempotency key returns existing order`.)*
3. **A product made unavailable or archived while it sits in someone's cart.** The cart flags it, checkout blocks it, and the server rejects it. *(Task 5.2: `rejects unavailable` / `rejects inactive`; cart UI check in Task 2.3.)*
4. **Nigerian phone formats** (`0803…`, `+234 803…`, `234803…`, with spaces or dashes) are accepted and normalised, and junk is rejected with a clear message. *(Task 5.1: `normalizes Nigerian phone formats`.)*
5. **Offline or backend down at checkout.** The customer sees a clear failure and keeps their cart, and is never told the order was placed. *(Task 5.3: browser check with the emulator stopped.)*

---

## Phase 1: foundation

### Task 1.1: project setup and design system
**Files:** `package.json`, `next.config.ts`, `tsconfig.json`, `.gitignore` (allow `.env.example`), `.env.example`, `vitest.config.ts`, `src/app/globals.css` (Tailwind theme tokens), `src/app/layout.tsx` (fonts, metadata from settings), `src/lib/format.ts`.
- Tokens: forest `#12372A`, forest-2 `#1E4D3A`, cream `#F4ECDA`, paper `#FBF7EE`, pepper `#C8291C`, ink `#1C2620`, stone `#5E5C50`. Status colours: available `#1F6B3F`, low-stock `#8A5A00`, unavailable `#5F5F5F`.
- Type: Archivo variable (weight and width axes). Condensed heavy for headings and price numerals, normal width for body text, tabular figures for money.
- `formatNaira(amount: number): string` returns `"₦4,000"`. Test: `formatNaira(40000) === "₦40,000"`.
- Security headers in `next.config.ts`: `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'`, `Permissions-Policy`.
- Verify: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` all pass.

### Task 1.2: layouts
**Files:** `src/app/(store)/layout.tsx`, `src/components/store/site-header.tsx`, `site-footer.tsx`, `src/app/admin/layout.tsx` shell.
- The store header shows the business name (from settings), links to Products, How ordering works and Contact, and a cart count.
- Verify in the browser at 375px and 1280px.

## Phase 2: storefront (development data)

### Task 2.1: domain types and data access interface
**Files:** `src/lib/domain/types.ts`, `src/lib/data/catalog.ts` (`getActiveProducts(): Promise<Product[]>`, `getProductBySlug(slug): Promise<Product | null>`, `getPublicSettings(): Promise<PublicSettings>`), `src/lib/data/dev-data.ts` (clearly marked development data, deleted in Phase 3).

### Task 2.2: home, catalogue, product page
**Files:** `src/app/(store)/page.tsx`, `products/page.tsx`, `products/[slug]/page.tsx`, `src/components/store/*`.
- Home: hero with a "today's prices" board read from data, products, ordering steps (a real sequence, so it is numbered), heat note for the habanero, contact, footer.
- `AvailabilityBadge` shows text and an icon, not colour alone. `UNAVAILABLE` disables the quantity and add-to-cart controls.

### Task 2.3: cart
**Files:** `src/lib/cart/cart-store.ts` (localStorage, `{productId, quantity}[]`, `useSyncExternalStore`), `src/lib/domain/pricing.ts`, `src/app/(store)/cart/page.tsx`, `src/components/store/cart-view.tsx`.
- `lineTotal(unitPrice, qty)`, `orderSubtotal(lines)`. Tests: `4000 × 10 = 40000`; 2 kg habanero + 3 kg red = `11000 + 12000 = 23000`.
- The cart merges stored quantities with current product data, so prices are always the latest. Unavailable or missing products are flagged and block checkout.

## Phase 3: Firebase (local emulator)

### Task 3.1: Admin SDK, emulator, seed
**Files:** `firebase.json`, `.firebaserc` (`demo-tebenom`), `firestore.rules` (deny all), `firestore.indexes.json`, `src/lib/firebase/admin.ts` (server-only), `scripts/seed.mjs`, `scripts/create-admin.mjs`.
- Collections: `products/{slug}`, `orders/{idempotencyKey}`, `orderRefs/{reference}`, `settings/public`, `settings/private`, `admins/{uid}`, `notifications/{orderId}_{channel}`, `rateLimits/{hash}`.
- `create-admin` makes the owner's account with **no password**, writes `admins/{uid}`, and prints a one-time "set your password" link. A `--password` flag works only against the emulator.
- Rules test: unauthenticated REST reads and writes to every collection on the emulator return `PERMISSION_DENIED`.

### Task 3.2: real data layer and caching
- Replace `dev-data.ts` with Firestore reads, cached with `'use cache'` plus `cacheTag('catalog' | 'settings')`. Admin writes call `updateTag`.

### Task 3.3: admin auth
**Files:** `src/lib/auth/session.ts` (`requireAdmin(): Promise<AdminUser>`, which redirects to the login page), `src/lib/auth/identity.ts` (REST sign-in, password reset), `src/app/admin/login/*`, `src/app/admin/(panel)/layout.tsx`.
- Session cookie `__session`: httpOnly, `secure` in production, `sameSite=lax`, 14 days. Verified with `checkRevoked`. Sign-out revokes refresh tokens.
- Login is rate-limited per IP (10 attempts per 15 minutes). The password-reset reply is the same whether or not the email exists.

## Phase 4: admin dashboard

### Task 4.1: overview
- Counts per status (Firestore `count()`), paid sales and pending payments (`sum('totalDue')` grouped by `salesBucket: PAID | PENDING | NONE`, set on every order write), active products, low-stock products, 5 most recent orders. Auto-refreshes every 60 seconds while open.

### Task 4.2: products
- List, add, edit (name, description, price, unit, availability, status, photo), archive. One-tap availability switcher on the list. Slug is set when a product is created and never changes.
- `POST /api/admin/uploads/signature` is admin-only and returns a Cloudinary signature for `folder`, `timestamp` and `public_id`. Test: the signature matches Cloudinary's documented example.

### Task 4.3: orders
- Filter by status (composite index `status ASC, createdAt DESC`), 30 per page with "Load more". The order page shows everything, with Call and WhatsApp buttons for the customer.
- `ALLOWED_TRANSITIONS` table, tested. Every change appends to `history` (who, when, from, to, note). The owner can record a delivery arrangement and fee and set payment status. Marking an order paid records `paidAt`.

### Task 4.4: settings
- Public: name, description, logo, location, public phone, WhatsApp, email. Private: notification phone and email. Channel status shows only what is truly active.

## Phase 5: ordering

### Task 5.1: validation
- `orderInputSchema` (zod): `idempotencyKey` uuid, name 2–80, phone normalised to E.164, location 3–300, instructions ≤ 1000, payment method enum, 1–20 items, quantity an integer from 1 to 100000, `expectedUnitPrice` an integer.

### Task 5.2: `createOrder` service (emulator integration tests)
- In one transaction: check the idempotency key, read products, reject inactive, unavailable or stale-priced items (with fresh data in the error), snapshot name, description, unit and unit price, compute the subtotal, generate a unique `YYMMDD-XXXX` reference, then write the order, the reference record and the dashboard notification. External notifications are sent after the response with `after()`.
- `POST /api/orders`: JSON only, rate-limited (5 per 10 minutes per IP hash), returns 201 with the reference, lines and subtotal.

### Task 5.3: checkout and confirmation UI
- The checkout form keeps one idempotency key per attempt. Delivery is described as agreed by location. The subtotal is shown apart from delivery. The confirmation (kept in sessionStorage) shows the reference, items and subtotal, and explains what happens next.

## Phase 6: notifications
- `NotificationProvider` interface and `dispatchOrderNotifications(orderId)`, which records `SENT | FAILED | SKIPPED` per channel with a doc ID that prevents duplicates. The in-dashboard channel is active. WhatsApp, SMS and email stay off until the owner picks a provider; the options and costs are written up in the docs.

## Phase 7: production preparation
- Security review, keyboard and contrast checks, mobile browser pass, `next build`, PWA manifests (store, plus an admin manifest whose start URL is `/admin`), README with setup for Firebase, Cloudinary and Vercel, and phase reports in `docs/reports/`.
