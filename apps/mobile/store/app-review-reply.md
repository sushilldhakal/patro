# App Review reply — Guideline 2.1 Information Needed

Paste sections 2–6 into BOTH the Reply in App Store Connect and App Review Information → Notes.
Items marked TODO need your input before sending.

## 1. Screen recording (you must record this)
Record on a physical iPhone running the latest iOS, one take, starting from the home screen:
1. Tap the Vedic Patro icon (launch).
2. Home calendar -> tap a day -> day detail (tithi, nakshatra, festivals).
3. Switch language Nepali <-> English.
4. Allow location -> panchanga updates for your place (or search a city).
5. Account tab -> Sign up with email (or Sign in with Apple) -> verify email -> signed in.
6. Create a kundali profile (name, birth date/time/place) -> open kundali.
7. Aakash Gochar (sky view): allow camera/motion, tilt phone.
8. Account -> Delete account -> confirm -> signed out (show this last, with a throwaway account).
Do not cut between steps. The app has no in-app purchases or subscriptions, so no paid content to show.

## 2. Purpose and audience
Vedic Patro is a Nepali Bikram Sambat calendar and Vedic astrology (jyotish) reference for
Nepali-speaking users and the diaspora. It gives daily panchanga (tithi, nakshatra, yoga,
karana, sunrise/sunset), festivals and public holidays, muhurta, kundali (birth chart) and a
live sky view, in Nepali and English. It replaces printed patros and scattered websites with
one accurate, offline-capable app. Audience: general public, ages 4+/12+ per our rating.

## 3. How to access the main features
Calendar, panchanga, festivals, muhurta, sky view: no login needed; open the app.
Kundali profiles and cloud sync need an account.
Demo account: TODO create a verified account on the production API and put the email +
password here (verification email blocks reviewers otherwise).
Sign in with Apple, Google and Facebook are also offered.
Permissions: location (when in use, for place-specific times; city search is the alternative),
camera (only in the sky view as backdrop; never recorded/uploaded), motion/compass (sky view,
on-device only), Face ID (optional app unlock).

## 4. External services
- Our own backend: a Rust server + Postgres on a self-hosted server (vedicpatro.com), behind
  Cloudflare; static data files on Cloudflare R2. Panchanga, festivals and kundali are computed
  on the device from our own ephemeris data; the server stores accounts and serves data files.
- Authentication: Sign in with Apple, Google Sign-In, Facebook Login, email/password.
- Transactional email for verification, password reset and family-tree invites: Maileroo (SMTP).
- Crash and performance reporting: Sentry and Expo (EAS) Observe — error stacks and timings,
  no advertising data.
- Meta (Facebook) SDK for App Events only: install and app-open events for measuring our own
  ad campaigns. No IDFA is requested (no App Tracking Transparency prompt); iOS measurement goes
  through SKAdNetwork.
- Our own anonymous install count: a random install id, device model, OS/app version, time zone
  and the names of screens opened, sent to our server; it names no person.
- No ads shown in the app, no payment processor, no AI services.
- Before sending, check the App Privacy answers in App Store Connect match this list.

## 5. Regional differences
Identical in all regions. Nepali public-holiday data is Nepal-specific by nature, but all
features work the same everywhere; times are computed for the user's chosen location.

## 6. Regulated industry / third-party material
Not a regulated industry. No third-party protected content; astronomical calculations are our
own, using the Swiss Ephemeris library by Astrodienst AG under its GNU AGPL v3 license; our source code is public on GitHub (github.com/sushilldhakal).
Astrology content is informational/cultural, not medical, legal or financial advice.

## Account deletion and UGC
Account deletion: Account tab -> "Delete account" (app/account/index.tsx), calls DELETE /auth/me
and permanently removes the account, its kundali profiles, events and saved lists.
User-generated content: kundali profiles are private. The family tree (Banshabali) is shared:
members a tree's owner invites can add people, photos and sources, and an owner may make a tree
public (living people are hidden in public views). Every tree has "Report" (reviewed by us in an
admin panel) and owners can block a member; reports and blocks are on the tree's menu. There is
no public chat or comment feed.
