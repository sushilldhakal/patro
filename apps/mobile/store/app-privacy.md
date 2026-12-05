# Apple App Privacy (nutrition labels)

App Store Connect → App Privacy. The app does **not** track (no ATT, no IDFA).

Answer **No** to “Do you or your third-party partners use data for tracking?”

Full permission story: `permissions-review.md`.

## Data collected (linked to identity unless noted)

| Data type | Collected | Linked | Tracking | Purpose |
| --- | --- | --- | --- | --- |
| Email address | Yes | Yes | No | App functionality (account) |
| Name | Yes (optional: account, kundali profiles, Banshabali) | Yes | No | App functionality |
| User ID | Yes | Yes | No | App functionality |
| Other user content | Yes (birth details and notes on kundali profiles; events, tasks and appointments with title, notes, place and invitee emails; events imported from the phone's calendars; Banshabali: relatives' names, dates, places, relations, notes and documents) — only when signed in | Yes | No | App functionality |
| Device ID | Yes (push notification token, with time zone and locale) — only when signed in | Yes | No | App functionality (reminders) |
| Phone number | Yes (Banshabali: one's own, optional) | Yes | No | App functionality |
| Physical address | Yes (Banshabali: one's own, optional) | Yes | No | App functionality |
| Health | Yes (Banshabali: one's own blood group, optional) | Yes | No | App functionality |
| Photos or videos | Yes (Banshabali: photos the user chooses to add) | Yes | No | App functionality |
| Crash data | Yes (Sentry, `sendDefaultPii: false`, no user set) | No | No | App functionality |
| Performance data | Yes (Sentry traces at 20%, EAS Observe launch and screen timings; personal route params filtered) | No | No | App functionality |
| Product interaction | Yes (our own page-use counts, linked to the account while signed in, Analytics; Meta SDK App Events: install and app opens, from 1.2.3) | Yes | No | Developer's advertising or marketing (measuring Meta app-install ads) and Analytics |
| Other diagnostic data | Yes (Meta SDK sends device model, OS version, app version with each event) | No | No | Developer's advertising or marketing, Analytics |
| Precise location | Yes, only if the user allows it | No* | No | App functionality (panchanga place) |
| Coarse location | Yes, only if the user allows it | No* | No | App functionality (panchanga place) |

\* Coordinates are sent to **our** API to compute panchanga for that place. They are **not** stored on the account unless the user saves a birth place on a kundali profile. Compass heading for the sky stays on the device. Do **not** mark location as used for tracking or advertising.

Signed out, events (including imported phone-calendar events) stay on the device and are not collected. Signing in uploads them to the account once.

## Do not declare as collected

| Type | Why |
| --- | --- |
| Video | None is taken or sent. The camera is a **live preview** in Aakash Gochar only; photos (above) are files the user picks for Banshabali. |
| Audio | Microphone permission is off. |
| Fitness / Motion | Tilt and compass stay on the device and are never stored or sent. |
| Browsing history, advertising data, purchases | Not used in the app. No in-app purchases, so Meta needs no App Store shared secret. |
| Contacts | The app never reads the address book. Invitee emails are typed by the user and are declared under Other user content. |

## Third-party partners

Google, Apple and Facebook authenticate the user. We receive an email (or Apple Hide My Email relay). They are **not** trackers.

Meta SDK (App Events, `plugins/with-meta-app-events.js`, from 1.2.3) reports installs and app opens to Meta so app-install ads can be measured. The advertising ID is never collected (no ATT prompt, `FacebookAdvertiserIDCollectionEnabled` false), Meta measures iOS through SKAdNetwork / AEM, and events carry no account id. So it is declared as Product interaction + Other diagnostic data, the Meta part **not linked** and **not tracking**.
