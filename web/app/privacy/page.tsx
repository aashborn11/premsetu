import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell, PolicySection } from "@/components/policy-shell";
import { BUSINESS } from "@/lib/business";

// Binding text: English only. This is the notice under the Digital Personal Data Protection
// Act, 2023 and Rules, 2025. It must describe what the app really stores and who sees it:
// when a table or a processor is added, add it here too. Changes go past the owner's lawyer.
export const metadata: Metadata = { title: "Privacy policy" };

export default function Page() {
  return (
    <PolicyShell
      title="Privacy Policy"
      subtitle="What personal data PremSetu keeps, why, who can see it, and how you control it."
      lastUpdated={BUSINESS.legalUpdated}
    >
      <PolicySection title="1. Who we are">
        <p>
          PremSetu is run by {BUSINESS.owner}, a sole proprietor, at {BUSINESS.address}. For your personal data we are
          the &quot;Data Fiduciary&quot; under the Digital Personal Data Protection Act, 2023 (&quot;DPDP Act&quot;) and the
          Digital Personal Data Protection Rules, 2025. Questions about this policy: {BUSINESS.email} or {BUSINESS.phone}.
        </p>
        <p>
          This policy covers everyone who visits {BUSINESS.site}, creates a profile, or pays for membership. It is
          written so that it can be read in one sitting. Please read it before you sign up.
        </p>
      </PolicySection>

      <PolicySection title="2. The personal data we keep">
        <p><strong>When you sign up and build your profile:</strong></p>
        <ul>
          <li><strong>Account:</strong> email address and password (stored only as a one-way hash; nobody, including us,
            can read it).</li>
          <li><strong>Identity:</strong> full name of the person getting married, gender, the gender they are looking
            for, date of birth, and who created the profile (self, parent, sibling, relative or friend).</li>
          <li><strong>Contact:</strong> mobile number.</li>
          <li><strong>Profile:</strong> religion, community, mother tongue, city, state, education, profession, annual
            income, height, marital status, diet, family type, parents&apos; work, brothers and sisters, manglik status, the
            &quot;About&quot; text and your answers to the short questions.</li>
          <li><strong>Photos:</strong> one main photo and up to four more, and your choice of who may see them.</li>
          <li><strong>Partner preferences:</strong> the age range, religions, marital status, states, community, smallest height,
            and manglik or vegetarian choices you set for the person you are looking for.</li>
          <li><strong>Kundali (optional):</strong> your birth time (or that you don&apos;t know it) and your birth place,
            chosen from our list of cities. With your date of birth, we use them to work out your kundali and Guna Milan.</li>
          <li><strong>Consent record:</strong> the date and time you agreed to these terms.</li>
        </ul>
        <p><strong>When you use PremSetu:</strong></p>
        <ul>
          <li>Interest you send and receive, with any short note, and whether it was accepted.</li>
          <li>Your shortlist, the people you blocked, and reports you file.</li>
          <li>If you send a family link: the link, and the name each family member types (such as &quot;Mummy&quot;) with their
            answers, until you end the link or delete your account. Anyone who has
            the link sees your first name and, for the people on your shortlist, only what every visitor may see (first name,
            age, city, state, religion and work). It works for 30 days.</li>
          <li>The <strong>date</strong> you were last active (never the time).</li>
          <li>Your email settings (interest and match emails, and the weekly email about new people, which is off until you
            switch it on), and when we last sent you a reminder.</li>
          <li>Which live profiles you opened and when (one line per profile, removed after 90 days), unless you turn
            &quot;Let people see that I viewed their profile&quot; off in Account. Your setting for this is kept too.</li>
          <li>If we send your profile back for a change: what we asked for, until the profile is approved.</li>
          <li>Which checks our team did for your profile (ID, address, live photo, a call, a home visit) and on what date;
            and short notes the team makes while helping you, for example the best time to call.</li>
          <li>For Setu Sathi members: when you asked us to call you back, and when we did.</li>
          <li>When you sent each interest and to whom, kept for 7 days even if you take it back, so the daily limit works.</li>
          <li>Your language, light or dark look and text size, kept in cookies in your browser.</li>
          <li>Kept <strong>only on your own phone or computer</strong>, and never sent to us: profiles you looked at
            recently, your private notes about people, the ones you tapped &quot;Not now&quot; on, and the steps you ticked with a match.</li>
          <li><strong>Jyotish Baba</strong> (when it is switched on): the questions you ask, how many you asked each day,
            and your written kundali reading and match readings, saved so you can read them again without asking twice.</li>
          <li>For security: a one-way fingerprint of an email address after wrong passwords (to stop password guessing),
            kept for 15 minutes; a one-way fingerprint of your account or network address, to stop floods of sign-ups,
            uploads or messages, kept for a day or two; and, by our hosting providers, routine server logs such as IP address and browser type.</li>
        </ul>
        <p><strong>When you pay:</strong></p>
        <ul>
          <li>Order number, amount, date and status. For a direct UPI payment, also the 12-digit UTR you send us and our
            team&apos;s note if we could not confirm it.</li>
          <li>We never receive or store your card number, UPI PIN or bank login.</li>
        </ul>
        <p>
          {BUSINESS.idChecks ? (
            <>If our team asks to see an ID or proof of address before a profile goes live, they look at it and keep{" "}
              <strong>no copy</strong>: identity documents (Aadhaar, PAN, passport) are never uploaded to or stored on
              PremSetu.</>
          ) : (
            <>We do <strong>not</strong> collect identity documents (Aadhaar, PAN, passport).</>
          )}{" "}
          We do not hold chat messages between members; PremSetu has no chat between members.
        </p>
      </PolicySection>

      <PolicySection title="3. Why we use it, and on what basis">
        <ul>
          <li><strong>Matchmaking</strong> (showing your profile to suitable people, suggestions, interest and matches):
            on the basis of your consent, given at sign-up.</li>
          <li><strong>Safety and trust</strong> (reviewing every profile, edit and photo; acting on reports; stopping
            password guessing, spam and fraud): to provide the service you asked for safely.</li>
          <li><strong>Membership and payments</strong> (confirming payments, keeping records for accounts and tax): to
            provide what you paid for and to meet legal obligations.</li>
          <li><strong>Emails</strong> about interest you receive, matches, our answer on your profile, your membership (also a week before
            a plan ends), and important changes to these terms; and, only if you switch it on, a weekly count of new
            people who fit. We do not send marketing email, and you can switch interest, match and weekly emails off.</li>
          <li><strong>Legal</strong>: to answer lawful requests from courts, police and other authorities, as Indian law
            requires.</li>
        </ul>
        <p>Religion, community, date of birth and photos are used only because they are part of matchmaking you ask for.</p>
      </PolicySection>

      <PolicySection title="4. Who can see your data">
        <ul>
          <li><strong>Nobody</strong> sees your profile until our team has approved it.</li>
          <li><strong>Visitors and free users</strong> see only a short card: first name, age, city, state, religion and
            work, and whether you have a photo.</li>
          <li><strong>Members</strong> see your full approved profile and, depending on your setting, your photos (all
            members, or only people you match with). Members also see roughly how recently you were active (today, this
            week, or in the last two weeks).</li>
          <li><strong>Photo marks:</strong> when a member opens someone&apos;s photo, their own PremSetu ID (for example
            PS10234) shows faintly across it. If a screenshot turns up outside PremSetu, we can see whose screen it came from.</li>
          <li><strong>Profile views:</strong> when you open a live profile, members can see that you looked, for 30 days
            (others see only how many people looked). You can turn this off in Account; then your visits are not noted and
            the ones already noted are removed, and you will not see who viewed you either. Our team&apos;s visits are never noted.</li>
          <li><strong>Your phone number</strong> is shown only to someone you have matched with (both of you said yes).</li>
          <li><strong>Your email address, date of birth, preferences, shortlist, blocks and reports</strong> are never
            shown to other users.</li>
          <li><strong>Your birth time and place</strong> are never shown to anyone else. Members see only the Guna Milan
            score with you, and your Moon sign and nakshatra, worked out on our server.</li>
          <li><strong>Our team</strong> (the proprietor and anyone he authorises) can see profiles, phone numbers and
            reports to review and keep the Platform safe. Every action they take is recorded in a log that cannot be
            changed.</li>
        </ul>
        <p>We do not sell or rent personal data, and we do not show advertising.</p>
      </PolicySection>

      <PolicySection title="5. Service providers (Data Processors)">
        <p>We use these companies to run PremSetu. They process data only on our instructions:</p>
        <ul>
          <li><strong>Supabase</strong>: database, login and private photo storage, in its Mumbai (India) region.</li>
          <li><strong>Vercel</strong>: hosting of the website; requests may pass through its servers in India and abroad.</li>
          <li><strong>Resend</strong>: sending our emails (your email address and the email text).</li>
          <li><strong>Anthropic</strong> (only when Jyotish Baba is switched on): writes the kundali reading and the
            answers. It receives your gender, date, time and city of birth, the chart worked out by us, and your
            question; never your name, photos, phone number or email address. When a member asks Baba about a match,
            it also receives the other person's Moon sign, nakshatra and Mangal dosha, and the Guna Milan result; never
            their name, birth date, time or place.</li>
          <li><strong>Cashfree Payments</strong>: card, UPI and net banking payments on its own page, under its own
            privacy policy. It is a payment aggregator authorised by the Reserve Bank of India.</li>
        </ul>
        <p>
          Some providers process data outside India. We transfer personal data abroad only as the DPDP Act allows, and
          not to any country the Government of India has restricted.
        </p>
      </PolicySection>

      <PolicySection title="6. How long we keep it">
        <ul>
          <li><strong>While your account exists</strong>, we keep your profile and activity so the service works.</li>
          <li><strong>When you delete your account</strong>, your profile, photos, phone number, preferences, interests,
            shortlist, blocks, reports you filed or that were filed about you, and your settings are deleted at once.
            Any backup copies held by our database provider are overwritten in the normal course within about 7 days.</li>
          <li><strong>Payment records</strong> (amount, date, order number, UTR) are kept, without your profile attached,
            for as long as Indian tax and accounting law requires (up to 8 years).</li>
          <li><strong>Profile views</strong> are removed after 90 days, or at once if you turn them off.</li>
          <li><strong>The team&apos;s action log</strong> keeps an account number and what was done (for example
            &quot;profile approved&quot;), never the profile itself, to deal with fraud and lawful requests.</li>
        </ul>
      </PolicySection>

      <PolicySection title="7. Your rights, and how to use them">
        <p>Under the DPDP Act you, the Data Principal, have these rights. Most of them work directly on the site:</p>
        <ul>
          <li><strong>Access</strong>: <em>My PremSetu → Account and privacy → Download my data</em> gives you a file of
            everything we keep about you.</li>
          <li><strong>Correction and update</strong>: <em>Edit profile</em> and <em>Set preferences</em>.</li>
          <li><strong>Erasure</strong>: <em>Account and privacy → Delete my account</em> (immediate and permanent).</li>
          <li><strong>Withdraw consent</strong>: hide your profile, change who sees your photo, switch off emails, or
            delete your account. Withdrawing consent does not affect what was done lawfully before, and some features
            stop working without the data they need.</li>
          <li><strong>Nominate</strong> someone to use these rights for you if you die or become unable to: email us
            their name and contact details from your registered email address.</li>
          <li><strong>Grievance redressal</strong>: complain to our Grievance Officer (section 11). If you are not
            satisfied, you may complain to the Data Protection Board of India.</li>
        </ul>
        <p>
          For any request not on the site, email {BUSINESS.email} from your registered email address (that is how we
          confirm it is you). We reply within 15 days at the latest.
        </p>
      </PolicySection>

      <PolicySection title="8. How we protect it">
        <ul>
          <li>All traffic uses HTTPS encryption. Data is encrypted at rest by our database provider.</li>
          <li>Access rules are enforced inside the database itself, so a mistake in a web page cannot show one
            person&apos;s private data to another; these rules are tested automatically before every change.</li>
          <li>Photos are private files, served only to people allowed to see them through short-lived links.</li>
          <li>Passwords are hashed; repeated wrong passwords lock that email for 15 minutes.</li>
          <li>Team accounts need two-step sign-in, and every team action is logged.</li>
        </ul>
        <p>
          No system is perfectly secure. If a personal data breach happens, we will tell the affected people without
          delay, explaining what happened, the likely effect, what we are doing and what they can do, and we will report
          it to the Data Protection Board of India as the law requires.
        </p>
      </PolicySection>

      <PolicySection title="9. Cookies">
        <p>
          We use only cookies that PremSetu needs to work: one that keeps you logged in, and ones that remember your
          language, light or dark look and text size. We do not use advertising or tracking cookies. Clearing cookies logs you out.
        </p>
      </PolicySection>

      <PolicySection title="10. Children">
        <p>
          PremSetu is only for people who have reached the legal age to marry in India (21 for men, 18 for women). We do
          not knowingly process the personal data of anyone under 18. If we learn that a profile belongs to someone under
          age, we delete it.
        </p>
      </PolicySection>

      <PolicySection title="11. Grievance Officer">
        <p>
          Under the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 and the
          DPDP Act, our Grievance Officer is:
        </p>
        <p>
          <strong>Name:</strong> {BUSINESS.owner}
          <br />
          <strong>Email:</strong> {BUSINESS.email}
          <br />
          <strong>Phone:</strong> {BUSINESS.phone} ({BUSINESS.hours})
          <br />
          <strong>Address:</strong> {BUSINESS.address}
        </p>
        <p>
          We acknowledge every complaint within 24 hours and resolve it within 15 days. Complaints about content showing
          you in a state of nudity or a sexual act, or impersonating you, are acted on within 24 hours.
        </p>
      </PolicySection>

      <PolicySection title="12. Changes to this policy">
        <p>
          When we change this policy we post the new version here with a new date. For important changes, we email
          registered users or show a notice on the site before the change applies. See also our{" "}
          <Link href="/terms">Terms</Link> and <Link href="/refund">Refund &amp; Cancellation Policy</Link>.
        </p>
      </PolicySection>
    </PolicyShell>
  );
}
