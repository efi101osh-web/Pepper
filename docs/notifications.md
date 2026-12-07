# New-order alerts

Every order appears in the dashboard straight away, with a count on the Orders tab. The page checks for new orders every minute while it is open.

## Phone alerts

A notification appears on the owner's phone or computer for each new order, even when the dashboard is closed. It is free and needs no account. Each person turns it on once on each device:

- **Android or computer:** sign in to the dashboard in Chrome, press **Turn on alerts**, then **Allow**.
- **iPhone or iPad:** open the dashboard in Safari, tap Share, then **Add to Home Screen**. Open it from the home screen, sign in, press **Turn on alerts**, then **Allow**. Apple does not allow alerts any other way.

A test alert is sent straight away, and **Settings > Order alerts** can send another at any time. Alerts need mobile data or Wi-Fi: one sent while the phone is off arrives when it reconnects, for up to a day. Signing out turns them off on that device.

The alert shows the customer's name, what they ordered and the total. The phone number and address stay in the dashboard.

How it works: `public/admin-sw.js` shows the alert, `src/lib/push` sends it, and Firestore keeps the devices (`alertDevices`) and the keys that prove an alert came from this site (`secrets/webPush`). The keys are made the first time they are needed. Deleting them turns alerts off everywhere.

## Other ways

None of these is connected, because each needs an account and some charge per message.

| | Email | SMS | WhatsApp |
| --- | --- | --- | --- |
| Example service | Resend | Termii | WhatsApp Business Platform (Meta) |
| Cost | [Free up to 100 a day and 3,000 a month](https://resend.com/docs/knowledge-base/resend-email-quota) | Pay per message. Sources disagree; roughly ₦4 to ₦16 each | Pay per message. Sources disagree; roughly $0.007 to $0.010 each |
| Setup | Account and a domain name | Account, credit, and an approved sender name | Meta business account, a separate phone number, and an approved message |
| Works without internet | No | Yes | No |

Costs were looked up on 6 December 2026. Check the provider's own price list before paying.

Add **SMS** if orders are being missed, because it also arrives without mobile data.

## Connecting one

The code is ready for a provider: implement `NotificationProvider` in `src/lib/notifications/providers.ts` and add it to `PROVIDERS`. Each order sends once per channel, failures are recorded, and a failed alert never affects the order. The recipient comes from the dashboard's settings.

Until a channel has been tested with a real message, the dashboard shows it as "Not set up".
