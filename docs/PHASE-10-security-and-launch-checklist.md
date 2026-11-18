# Phase 10: Security and launch checklist

## A. Already done and tested
- Database security (Row Level Security) on all 11 tables; the public can only read cafés and live offers.
- Customers can only touch their own data, through functions that check a secret key.
- A café owner sees only their own café; phone and email are hidden unless the customer accepts offers.
- Secret key hashes cannot be read by anyone on the website.
- Sign-ups are closed. Only the administrator creates logins.
- Sending notifications runs on Supabase servers; secret keys never reach the website.
- Limits: 20 sign-ups per 5 minutes, 60 card recoveries per 5 minutes, 3 notification sends a day.
- Customers can delete their own data and turn offers off.

## B. Run the checks (5 minutes)
Supabase -> SQL Editor -> paste supabase/launch/security_checks.sql. Expected answers are in the file.
Then open Database -> Advisors -> Security Advisor. Expected notices: "RLS enabled, no policy" for 3 locked tables,
and "security definer" for the functions the website calls on purpose.

## C. Supabase settings
- Authentication -> Sign In / Providers: "Allow new users to sign up" is OFF.
- Authentication -> Sign In / Providers -> Email: minimum password length 10 or more.
- Authentication -> URL Configuration: Site URL = your website address.
- Use a long, unique password on your administrator login.
- Free projects can be paused after about a week with no activity (check Supabase's current rules). A busy café keeps it
  awake. If NOVA could have quiet weeks, consider a paid plan, which also adds daily backups. Check Database -> Backups.
- Backup habit: once a month, Table Editor -> each table -> Export CSV, and keep the files somewhere private.

## D. Decide the web address BEFORE launch
Changing it later makes customers lose their saved cards on their phones (they must use Recover) and turn
notifications on again, and old printed QR codes stop working.
To move to your own domain: buy it, add it to Cloudflare, Workers & Pages -> project -> Settings -> Domains & Routes
-> Add custom domain. Then update: the SITE_URL secret in Supabase, the QR page address, Authentication -> Site URL.

## E. Security headers
public/_headers adds protective headers. The content-security rule runs in "report only" mode first.
Open every page with F12 -> Console. If no "Content Security Policy" messages appear, tell your developer to switch
Content-Security-Policy-Report-Only to Content-Security-Policy.

## F. Phone testing
Android Chrome: join, card QR, enlarge QR, notifications on, receive a message with the page closed, delete data.
iPhone Safari: join, card QR. Add to Home Screen, open from it, Recover your card, turn notifications on, receive a message.
Laptop: staff login, stamp desk scanner, offers with picture, QR print, customer export.
Slow connection: switch phone to 3G or airplane mode, check friendly error messages appear.

## G. Legal and people
- Have a lawyer review the privacy notice (India's Digital Personal Data Protection Act).
- Replace the temporary email with a permanent NOVA address (Settings in src/lib/config.ts and the staff login).
- Create a separate login for each staff member who uses the stamp desk, and remove people who leave.

## H. Go-live day
1. Last full test on real phones.
2. Run supabase/launch/launch_reset.sql (deletes test customers and logs).
3. Delete test pictures in Supabase -> Storage -> offer-images, and test offers.
4. Print the QR sign, test it with 3 different phones, then place it.
5. Keep the dashboard open on the counter device for the first day.
