import { Link } from 'react-router-dom'
import {
  PRIVACY_CONTACT_EMAIL,
  PRIVACY_POLICY_UPDATED,
  SITE_ADDRESS,
  SITE_NAME,
} from '../lib/config'

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl font-bold sm:text-4xl">Privacy notice</h1>
      <p className="mt-2 text-sm text-charcoal/60">Last updated: {PRIVACY_POLICY_UPDATED}</p>

      <div className="mt-8 space-y-8 text-charcoal/85">
        <section>
          <h2 className="text-xl font-semibold">Who we are</h2>
          <p className="mt-2 text-sm leading-relaxed">
            {SITE_NAME} ({SITE_ADDRESS}) runs this digital membership card. When you join, we keep
            your details to run your membership.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">What we collect</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
            <li>Your name (required).</li>
            <li>Your mobile number and email address (optional).</li>
            <li>
              Your membership details: your membership ID, your stamps, when you joined and the
              choices you made about consent.
            </li>
            <li>
              A secret key stored in your browser so your card opens on your phone. We store only
              a scrambled version of it.
            </li>
            <li>
              If you turn on notifications: a notification address for your phone (a long code
              made by your browser) so we can send you messages.
            </li>
          </ul>
          <p className="mt-2 text-sm leading-relaxed">
            We do not track your location, and we do not ask for your password because there is
            none.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Why we use it</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
            <li>To create and show your membership card and collect your stamps.</li>
            <li>To let you recover your card if you change phones.</li>
            <li>
              To send you offers and updates from {SITE_NAME}, only if you ticked the separate
              optional box. You can switch this off any time on your card page.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Who can see it</h2>
          <p className="mt-2 text-sm leading-relaxed">
            Only the {SITE_NAME} team can see your details. We do not sell your data. Our technology
            providers, such as the database and hosting services we use, store it on our behalf.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">How long we keep it</h2>
          <p className="mt-2 text-sm leading-relaxed">
            We keep your membership until you delete it or the {SITE_NAME} loyalty programme ends.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Your choices</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
            <li>
              <strong>Delete your data:</strong> open your card page and choose "Delete my
              membership and data". It is removed straight away.
            </li>
            <li>
              <strong>Stop offers:</strong> untick the offers box under "Manage my card". To stop
              notifications on a phone, press "Turn off notifications on this phone" there.
            </li>
            <li>
              <strong>Other requests</strong> (to see, correct or delete your data if you cannot
              use your card page): email us at{' '}
              <a className="text-coffee-600 underline" href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>
                {PRIVACY_CONTACT_EMAIL}
              </a>
              .
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Children</h2>
          <p className="mt-2 text-sm leading-relaxed">
            {SITE_NAME} memberships are meant for people aged 18 and over. If you are under 18,
            please ask a parent or guardian to join for you.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Questions or complaints</h2>
          <p className="mt-2 text-sm leading-relaxed">
            Write to{' '}
            <a className="text-coffee-600 underline" href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>
              {PRIVACY_CONTACT_EMAIL}
            </a>{' '}
            and we will respond.
          </p>
        </section>
      </div>

      <Link to="/" className="btn-secondary mt-10">
        Back to home
      </Link>
    </div>
  )
}
