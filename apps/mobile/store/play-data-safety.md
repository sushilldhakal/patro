# Google Play Data safety

Play Console → App content → Data safety. Every row below: processed ephemerally **No** (location: **Yes**), and users **can choose** unless it says Required.

- Collects or shares user data: **Yes**
- Encrypted in transit: **Yes**
- A way to request deletion: **Yes**, in-app Account → Delete account, and https://www.vedicpatro.com/privacy

| Category | Data type | Collected | Shared | Purposes |
| --- | --- | --- | --- | --- |
| Location | Approximate location | Yes | No | App functionality |
| Location | Precise location | Yes | No | App functionality |
| Personal info | Name | Yes | No | App functionality, Account management |
| Personal info | Email address | Yes | No | App functionality, Account management, Developer communications |
| Personal info | User IDs | Yes | No | App functionality, Account management |
| Personal info | Address | Yes | No | App functionality (Banshabali, one's own) |
| Personal info | Phone number | Yes | No | App functionality (Banshabali, one's own) |
| Personal info | Other info | Yes | No | App functionality (birth dates, gender, gotra, relatives) |
| Health and fitness | Health info | Yes | No | App functionality (Banshabali, one's own blood group) |
| Photos and videos | Photos | Yes | No | App functionality (Banshabali) |
| Files and docs | Files and docs | Yes | No | App functionality (Banshabali) |
| Calendar | Calendar events | Yes | No | App functionality (events the user imports) |
| App activity | App interactions | Yes, Required | Yes (Meta: install and app opens) | Analytics; shared for Advertising or marketing |
| App activity | Other user-generated content | Yes | No | App functionality |
| App info and performance | Crash logs | Yes, Required | No (Sentry is a service provider) | Analytics |
| App info and performance | Diagnostics | Yes, Required | Yes (Meta: device model, OS and app version) | Analytics; shared for Advertising or marketing |
| Device or other IDs | Device or other IDs | Yes | No | App functionality (notification token), Analytics (made-up install number) |

Banshabali sharing with relatives or the public is the user's own action, and R2, Sentry, Maileroo and Expo are service providers: neither counts as "shared".

## Not collected

Financial info, messages, audio, video, contacts (address book), web browsing, race, politics, religion, installed apps. The advertising ID is blocked (AD_ID).

- **Camera:** live sky overlay only; nothing is saved or sent. **Microphone:** blocked. **Motion / compass:** on the device only.
- Photos come from the system picker, so READ_MEDIA_IMAGES stays blocked.

See `permissions-review.md`.
