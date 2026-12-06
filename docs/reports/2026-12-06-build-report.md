# Build report, 6 December 2026

All testing so far is on a local copy of the database. The site is not online, and Cloudinary uploads and outside alerts have not been tested against real accounts.

## Phases

| Phase | Implemented | Main files | State |
| --- | --- | --- | --- |
| 1. Foundation | Design system, business rules, database rules, starting data | `src/lib/domain`, `src/app/globals.css`, `firestore.rules`, `scripts` | Ready for review |
| 2. Shop | Home, products, product page, cart | `src/app/(store)`, `src/components/store` | Ready for review |
| 3. Dashboard sign-in | Sign-in, sign-out, password reset, 14-day sessions, no public sign-up | `src/lib/auth`, `src/app/admin/login` | Ready for review |
| 4. Dashboard | Overview, orders, payments, delivery, products, settings | `src/app/admin/(panel)`, `src/lib/admin` | Ready for review |
| 5. Ordering | Checkout, order creation, price and stock re-checks, duplicate protection | `src/app/api/orders`, `src/lib/orders` | Ready for review |
| 6. Alerts | Dashboard alerts; ready for an outside provider | `src/lib/notifications` | Owner to choose a provider |
| 7. Launch preparation | Installable app, 404 and error pages, sitemap, security headers, guides | `src/app/manifest.ts`, `docs` | Ready for review; not deployed |

Dependencies: Next.js, React, firebase-admin, zod, lucide-react, server-only. Development only: Tailwind CSS, TypeScript, ESLint, Vitest. `npm audit` reports no known vulnerabilities.

## Test results

| Check | Result |
| --- | --- |
| Unit tests | 64 passed |
| Database tests (emulator) | 14 passed |
| Typecheck, lint, production build | Passed |

Checked by hand on the production build at phone size:

- A full order, including a price change while the customer was at checkout. The old price was refused, the new one shown, and the order went through once reviewed.
- With the database unreachable, shop pages still load and ordering fails with a clear message after about 14 seconds.
- Signed-out visitors cannot see dashboard data.
- The owner's private alert number is not in the public pages or browser files.

Checked by hand on the development build: order confirmation, cancellation, delivery fee, marking paid, money totals, adding, editing and archiving products, changing business details.

## Problems found and fixed

- Dashboard forms erased what was typed when a value was rejected.
- An order request could hang for over 90 seconds if the database was unreachable.
- Products without a photo showed a large empty panel that pushed the order button off a phone screen.
- The "Saved" message on the product form appeared off screen.

## Outstanding

- **Password reset email, photo uploads, database indexes**: need real accounts to test.
- **Outside alerts**: none connected. See [notifications.md](../notifications.md).
- **Photos, public contact number, payment instructions**: to come from the owner. Left out of the site until added.
- **Starting availability**: both products are set to Available. The owner should confirm.
- **Offline use**: the site can be added to a home screen but needs a connection. It deliberately does not store pages for offline use, so customers never see an old price.
- **If Cloudinary is disconnected after photos are added**, products with photos cannot be saved until it is reconnected.
