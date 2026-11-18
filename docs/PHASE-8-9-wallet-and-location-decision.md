# Phases 8 and 9: Wallet cards and location features (decision record, Nov 2026)

## Bottom line
- Nothing to build for launch. The website, QR code, stamps and opt-in notifications already work.
- Wallet cards are an optional upgrade. Google Wallet is the realistic one for NOVA.
- Apple Wallet is not worth it for now (cost and enrolment hurdles).
- "Pop up when the customer is near the café" only exists through the wallet apps. A website cannot do it.

## Google Wallet (Android) - free to try, needs Google approval
- Google's developer blog says developers in India can use the Google Wallet API, including loyalty cards.
- One Google support page still carries an older line saying it is not open to new businesses in India.
  The two sources conflict, so approval has to be confirmed by applying.
- To apply: create a business profile in the Google Pay & Wallet Console, request Wallet API access,
  and describe the use case. Google says review takes 1 to 2 business days.
- Location: Google can notify people when they enter a saved location (up to 10 per pass). Google decides
  the distance and timing, and the customer must allow Wallet to use location. 200 to 300 m is NOT guaranteed.
- If approved, the build is one phase: an "Add to Google Wallet" button, a pass that shows stamps and updates
  when stamps change, and NOVA's map position (set latitude and longitude under Café profile first).

## Apple Wallet (iPhone) - not recommended now
- Needs the Apple Developer Program: US$99 a year, about 8,700 rupees (outside the 2,000 rupee budget).
- In India, enrolment goes through the Apple Developer app on an Apple device, and some developers report payment errors.
- iPhone customers still get the card (saved in their browser or Home Screen) and opt-in notifications.

## Phase 9
Nothing separate to build. If Google Wallet is approved, location alerts come from it.

## What to tell NOVA's customers and owner
"A digital loyalty card with a QR code, stamps, offers, and notifications you choose to turn on."
Do not promise "alerts when you are near the café".
