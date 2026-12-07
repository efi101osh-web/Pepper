# Going live

The shop uses three services. Do them in this order: the site reads its products from Firebase while it builds, so Netlify cannot publish it until Firebase is ready.

| Service | What it does | Needed to go live? |
| --- | --- | --- |
| Firebase | Keeps products, orders and the owner's sign-in | Yes |
| Netlify | Puts the site on the internet | Yes |
| Cloudinary | Stores product photos | No, add it any time |

## 1. Firebase

1. Create a project at https://console.firebase.google.com.
2. **Firestore Database**: create a database in production mode, in `us-east5 (Columbus)`. Netlify's free plan runs the site's server in the same city, which keeps ordering fast. The location cannot be changed later.
3. **Authentication > Sign-in method**: turn on Email/Password.
4. **Authentication > Settings > User actions**: turn off account creation. Dashboard access also needs a record only the command line can add, so this is a second lock.
5. **Project settings > Service accounts**: generate a new private key. Keep the downloaded file private and never put it in this folder.
6. Keep a copy of your local `.env.local`, then replace it with a copy of `.env.example`. Fill in the Firebase values, `RATE_LIMIT_SALT` and `SEED_NOTIFICATION_PHONE`. Keep the two emulator lines commented out.
7. Publish the database rules and indexes:

   ```
   npx firebase-tools@15.38.1 login
   npx firebase-tools@15.38.1 deploy --only firestore --project YOUR_PROJECT_ID
   ```

8. Add the starting products and the owner's account:

   ```
   npm run seed
   npm run admin:create -- --email OWNER_EMAIL --name "OWNER NAME"
   ```

   The second command prints a one-time link. The owner opens it to choose a password.

Optional: add a Firestore time-to-live policy on `rateLimits`, field `expiresAt`, to remove old rate-limit records. Google requires billing to be turned on for this. The site works without it.

## 2. Netlify

1. In Netlify, add a new project and import this GitHub repository. The build settings come from `netlify.toml`.
2. Before the first deploy, add these environment variables with the same values as `.env.local`:

   | Variable | Mark as secret? |
   | --- | --- |
   | `FIREBASE_PROJECT_ID` | No |
   | `FIREBASE_CLIENT_EMAIL` | No |
   | `FIREBASE_PRIVATE_KEY` | **Yes** |
   | `FIREBASE_WEB_API_KEY` | No |
   | `RATE_LIMIT_SALT` | **Yes** |

   Do not add the emulator lines or `SEED_NOTIFICATION_PHONE`.

3. Deploy.
4. This repository is public, so check **Untrusted deploys policy** in the project's continuous deployment settings. Leave it on **Require approval** (Netlify's default), and never approve a deploy from someone you don't know: it could read the secrets above.

Netlify publishes the site again each time `main` changes on GitHub. A changed environment variable takes effect only after the next deploy.

## 3. Cloudinary (photos)

Create an account at https://cloudinary.com. Add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` to Netlify, marking the last one as secret, then deploy again. Until then, the dashboard says photo uploads are not set up and everything else works.

## 4. Before telling customers

Sign in at `/admin` on a phone and check:

- [ ] Prices and availability are right
- [ ] Changing a price in the dashboard changes it in the shop
- [ ] Settings: public phone or WhatsApp number, if you want customers to see one
- [ ] Settings: payment instructions, if you want them shown after an order
- [ ] Product photos are uploaded
- [ ] Order alerts are turned on, on each phone that should get them (see [notifications.md](notifications.md))
- [ ] A test order reaches the dashboard and the phone; decline it afterwards
- [ ] "Forgot your password?" sends an email
- [ ] The overview page loads with no error (this confirms the indexes are ready)
- [ ] After signing out, `/admin` asks you to sign in again
