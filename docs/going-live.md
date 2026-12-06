# Going live

Do these in order. The site reads products from the database while it builds, so the database has to be ready before the first deployment.

## 1. Firebase

1. Create a project at https://console.firebase.google.com.
2. **Firestore Database**: create a database in production mode. The location cannot be changed later; choose one in Europe or Africa.
3. **Authentication > Sign-in method**: turn on Email/Password.
4. **Authentication > Settings > User actions**: turn off account creation. Dashboard access also needs a record only the command line can add, so this is a second lock.
5. **Project settings > Service accounts**: generate a new private key. Keep the downloaded file private and never put it in this folder.
6. Copy `.env.example` to `.env.local` and fill in the Firebase values, `RATE_LIMIT_SALT` and `SEED_NOTIFICATION_PHONE`. Keep the two emulator lines commented out.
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

## 2. Cloudinary (photos)

Create an account at https://cloudinary.com and copy the cloud name, API key and API secret. Until these are set, the dashboard says photo uploads are not set up and everything else works.

## 3. Hosting

**Choose the plan first.** [Vercel's terms](https://vercel.com/legal/terms) limit its free Hobby plan to personal or non-commercial use. A shop needs a paid Vercel plan or another host. [Netlify lists full support](https://docs.netlify.com/integrations/frameworks/next-js/overview/) for this version of Next.js; check its terms for commercial use on the free plan. The site has not been deployed to either yet.

1. Import the GitHub repository into the host.
2. Add the environment variables from `.env.example`, except the emulator lines and `SEED_NOTIFICATION_PHONE`.
3. On a host other than Vercel, or once a custom domain is connected, also set `SITE_URL`, for example `https://www.example.com`.
4. Deploy.

## 4. Before telling customers

Sign in at `/admin` on a phone and check:

- [ ] Prices and availability are right
- [ ] Settings: public phone or WhatsApp number, if you want customers to see one
- [ ] Settings: payment instructions, if you want them shown after an order
- [ ] Product photos are uploaded
- [ ] A test order reaches the dashboard; decline it afterwards
- [ ] "Forgot your password?" sends an email
- [ ] The overview page loads with no error (this confirms the indexes are ready)
