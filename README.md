# Tebenom Foods

Online shop and owner dashboard for a pepper seller in Calabar, Nigeria. Customers order by the kilogram without an account; the owner confirms each order, agrees delivery, and takes payment by bank transfer or cash. Nothing is charged online.

**Customers** can see current prices and availability, build a cart, place an order and get a reference number.

**The owner** can, from a phone, manage orders, payments, delivery fees, products, prices, availability, photos and business details.

Built with Next.js (App Router), TypeScript, Tailwind CSS, Firebase (Authentication and Firestore) and Cloudinary.

## Run it on your computer

You need Node.js 24 or newer, and Java 21 or newer for the Firebase emulator. No Firebase account is needed for local work.

1. Install the packages:

   ```
   npm install
   ```

2. Create a file called `.env.local` with:

   ```
   FIREBASE_PROJECT_ID=demo-tebenom
   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
   FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
   RATE_LIMIT_SALT=any-long-random-text
   METADATA_SERVER_DETECTION=none
   ```

3. Start the local database and leave it running. It starts empty each time:

   ```
   npm run emulators
   ```

4. In a second terminal, add the starting products and a local test owner, then start the site:

   ```
   npm run seed
   npm run admin:create -- --email owner@example.test --name "Test Owner" --password choose-a-test-password
   npm run dev
   ```

The shop is at http://localhost:3000 and the dashboard is at http://localhost:3000/admin.

## Checks

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | Types |
| `npm run lint` | Code style and common mistakes |
| `npm test` | Prices, totals, phone numbers, form rules, upload signatures |
| `npm run test:emulator` | Orders and dashboard changes against a local database (emulator must be running) |
| `npm run build` | Production build (database must be reachable; stop `npm run dev` first) |

## Put it online

See [docs/going-live.md](docs/going-live.md). For order alerts by email, SMS or WhatsApp, see [docs/notifications.md](docs/notifications.md).

## How it is organised

| Folder | Contents |
| --- | --- |
| `src/app/(store)` | Shop pages |
| `src/app/admin` | Owner dashboard |
| `src/app/api` | Order endpoint and photo-upload signatures |
| `src/lib/domain` | Business rules: prices, order statuses, phone numbers |
| `src/lib/orders` | Creating an order safely |
| `src/lib/admin` | Dashboard data and changes |
| `scripts` | Starting data and dashboard accounts |

## Security

- The browser never reaches the database. Firestore rules refuse all direct access, and every read and write goes through the server.
- There is no public sign-up. A dashboard account is created from the command line, and every dashboard page and action checks the session.
- Prices and availability are checked again on the server when an order is placed. An order keeps the prices it was placed at.
- Placing the same order twice returns the first order instead of creating another.
- Orders and sign-in attempts are rate limited. Visitor addresses are stored only as salted hashes.
- Secrets live in environment variables and are never committed.
