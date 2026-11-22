# Google Wallet setup (free to try, needs Google's approval to go public)

The website and server code are already built. The button stays "Coming soon" until you finish these steps.

1. Google Pay & Wallet Console (pay.google.com/business/console): create an account for NOVA, open Google Wallet API,
   and copy your Issuer ID (a long number).
2. Google Cloud Console, project nova-loyalty: enable "Google Wallet API".
3. In the Wallet Console, Users: invite the email of your Firebase service account (client_email inside the key file)
   with Developer access.
4. Supabase: run migration 008, deploy the google-wallet function (turn "Verify JWT" OFF for it),
   add the secret GOOGLE_WALLET_ISSUER_ID. It reuses FIREBASE_SERVICE_ACCOUNT and SITE_URL.
5. Cloudflare build variable VITE_GOOGLE_WALLET_ENABLED = true, then rebuild.
6. Test (Demo mode): only you (Admin or Developer in the console) and test accounts you add can save the pass.
   The pass title starts with [TEST ONLY].
7. Request publishing access in the console (needs a complete business profile and at least one pass class,
   which the first save creates). After approval, any customer can save the card.
8. Before public launch, swap the button for Google's official "Add to Google Wallet" artwork if the review asks for it.

Set NOVA's latitude and longitude under Cafe profile so Google can show the card near the cafe.
Google decides the distance and timing of those alerts.
