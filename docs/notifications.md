# New-order alerts

Every order appears in the dashboard straight away, with a count on the Orders tab. The page checks for new orders every minute while it is open.

No alert reaches the owner's phone when the dashboard is closed. That needs one of the services below. None is connected, because each needs an account and some charge per message.

| | Email | SMS | WhatsApp |
| --- | --- | --- | --- |
| Example service | Resend | Termii | WhatsApp Business Platform (Meta) |
| Cost | [Free up to 100 a day and 3,000 a month](https://resend.com/docs/knowledge-base/resend-email-quota) | Pay per message. Sources disagree; roughly ₦4 to ₦16 each | Pay per message. Sources disagree; roughly $0.007 to $0.010 each |
| Setup | Account and a domain name | Account, credit, and an approved sender name | Meta business account, a separate phone number, and an approved message |
| Works without internet | No | Yes | No |

Costs were looked up on 6 December 2026. Check the provider's own price list before paying.

## Recommendation

Start with **email**: it is free at this size and the phone's mail app gives the alert. Add **SMS** if orders are being missed, because it also arrives without mobile data.

## Connecting one

The code is ready for a provider: implement `NotificationProvider` in `src/lib/notifications/providers.ts` and add it to `PROVIDERS`. Each order sends once per channel, failures are recorded, and a failed alert never affects the order. The recipient comes from the dashboard's settings.

Until a channel has been tested with a real message, the dashboard shows it as "Not set up".
