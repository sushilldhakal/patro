# Release 1.2.5 — App Store + Google Play

Native build for the three new widgets (Weather, Clock, Daily verse), which an OTA cannot add.
Build and submit: `npm run release -- none` in apps/mobile (the version is already 1.2.5 in app.json).
iOS goes to TestFlight, Android to the Play internal track as a draft; promote both after a device check.

## What's new (store "What's new", max 500 chars per language)

**English (en-US)**
<en-US>
• New Home Screen widgets: Weather, Clock and Daily verse
• Festivals that come twice in one year (January and December) are now both shown
• Safer sign-out: changes not yet sent are kept for your account and restored when you sign back in
• Many fixes for dates, places and sign-in
</en-US>

**नेपाली (ne-NP)**
<ne-NP>
• नयाँ होम स्क्रिन विजेट: मौसम, घडी र दैनिक श्लोक
• एकै वर्षमा दुई पटक पर्ने चाडपर्व (जनवरी र डिसेम्बर) अब दुवै देखिन्छन्
• साइन-आउट गर्दा नपठाइएका परिवर्तन तपाईंकै खातामा राखिन्छन्, फेरि साइन-इन गर्दा फर्किन्छन्
• मिति, ठाउँ र साइन-इनका धेरै सुधार
</ne-NP>

## Before promoting
- [ ] Install from TestFlight / Play internal; add each of the 7 widgets on the Home Screen (Weather, Clock, Daily verse are new)
- [ ] Lock Screen card and island still start and update
- [ ] App Review notes: demo account in store/app-review-reply.md (owner)
