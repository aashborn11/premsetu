import { rupees } from "@/lib/fields";
import { pricePaise } from "@/lib/plans";
import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell, PolicySection } from "@/components/policy-shell";
import { BUSINESS } from "@/lib/business";
import { PLANS } from "@/lib/plans";

// Binding text: English only, formal. Keep it in step with how the app actually works
// (review, payments, what members see). Any change goes past the owner's lawyer.
export const metadata: Metadata = { title: "Terms and conditions" };

export default function Page() {
  return (
    <PolicyShell
      title="Terms & Conditions"
      subtitle="Please read these terms carefully before using PremSetu."
      lastUpdated={BUSINESS.legalUpdated}
    >
      <PolicySection title="1. About PremSetu and these Terms">
        <p>
          PremSetu (&quot;Platform&quot;, &quot;we&quot;, &quot;us&quot;, &quot;our&quot;) is an online matrimonial service
          operated by {BUSINESS.owner}, a sole proprietor, trading as {BUSINESS.trade}, with its place of business at{" "}
          {BUSINESS.address}. The Platform is available at {BUSINESS.site}.
        </p>
        <p>
          PremSetu is a <strong>matrimonial service only</strong>. It exists to help individuals and their families from
          every community in India find a partner for marriage. It is <strong>not a dating or friendship service</strong>,
          and it must not be used as one.
        </p>
        <p>
          These Terms are an electronic record under the Information Technology Act, 2000 and the rules made under it,
          and do not need a physical or digital signature. By creating an account, making a profile or making a payment,
          you agree to these Terms and to our <Link href="/privacy">Privacy Policy</Link> and{" "}
          <Link href="/refund">Refund &amp; Cancellation Policy</Link>. If you do not agree, please do not use the Platform.
        </p>
        <p>
          PremSetu is an &quot;intermediary&quot; under section 2(1)(w) of the Information Technology Act, 2000. We help
          people find and contact each other; we do not author what users write about themselves.
        </p>
      </PolicySection>

      <PolicySection title="2. Who may use PremSetu">
        <p>You may use PremSetu only if all of the following are true for the person the profile is about:</p>
        <ul>
          <li>They have reached the legal age to marry in India: at least <strong>21 years for men</strong> and{" "}
            <strong>18 years for women</strong>. The Platform refuses younger ages.</li>
          <li>They <strong>intend to marry</strong> and are using PremSetu only to find a life partner.</li>
          <li>They are legally free to marry (never married, divorced, widowed, or awaiting divorce, stated truthfully).</li>
          <li>Their use of the Platform is not prohibited by any law that applies to them.</li>
        </ul>
        <p>
          <strong>Profiles made by family.</strong> A parent, brother or sister, relative or friend may create and manage a
          profile on someone&apos;s behalf, but only with that person&apos;s knowledge and agreement. The profile shows who
          created it. The person who creates the profile accepts these Terms both for themselves and on behalf of the
          person the profile is about, and confirms that they have that person&apos;s permission.
        </p>
      </PolicySection>

      <PolicySection title="3. Your account and your information">
        <ul>
          <li>You must give accurate, complete and current information and keep it up to date. At sign-up you confirm the
            intent to marry and that the information is true to the best of your knowledge.</li>
          <li>You must not impersonate anyone or misrepresent identity, age, marital status, religion, community,
            education, work, income or any other detail.</li>
          <li>&quot;About&quot; text and interest notes must not contain phone numbers, email addresses or social media
            handles. Contact details are shared only through the Platform, after a mutual match.</li>
          <li>You are responsible for keeping your password secret and for everything done with your account. Tell us at
            once if you think someone else has used it.</li>
          <li>One person may have only one profile.</li>
        </ul>
      </PolicySection>

      <PolicySection title="4. How PremSetu works">
        <ul>
          <li><strong>Review.</strong> Every new profile, every edit to a live profile and every new photo is read by a
            member of our team before it is shown to others. We may approve, send back for changes, or hide a profile.
            {BUSINESS.idChecks ? (
              <> Before a new profile goes live we may ask to see a government ID and proof of address, compare a fresh
                photo with the ID, and speak to a parent or guardian. We look at these and keep no copies on the Platform.
                This lowers the risk of a false profile, but <strong>it is not a background check or a guarantee</strong>:
                please make your own enquiries.</>
            ) : (
              <> Review is a check for obvious problems; <strong>it is not an identity or background check</strong>, and
                we do not verify identity documents.</>
            )}</li>
          <li><strong>What others see.</strong> Visitors and free users see only a short card (first name, age, city,
            state, religion and work). Members see full approved profiles and photos, subject to each person&apos;s photo
            setting. A phone number is shown only when both people have accepted each other&apos;s interest (a
            &quot;match&quot;).</li>
          <li><strong>Interest.</strong> Members may send interest, with an optional short note, to up to{" "}
            {PLANS.silver.interestsPerDay} profiles a day on Silver and {PLANS.gold.interestsPerDay} on Gold and Setu Sathi. Anyone may accept or decline interest they receive. Either person may block the other at any time.</li>
          <li>There is no chat between members and no guaranteed introduction on the Platform.</li>
          <li><strong>Kundali, Guna Milan and Jyotish Baba</strong> are worked out from the birth details you give and are
            for guidance only. They are not a promise about anyone&apos;s future, health or marriage, and we never ask you
            to pay for remedies or pujas.</li>
          <li>We do not promise that you will find a match, meet anyone, or marry.</li>
        </ul>
      </PolicySection>

      <PolicySection title="5. Membership and payment">
        <ul>
          <li>Creating a draft profile and browsing cards are free. A profile goes live after a one-time{" "}
            <strong>registration fee</strong> (currently {rupees(pricePaise("registration"))}) and our check. Membership comes with a{" "}
            <strong>plan</strong>: Silver (3 months), Gold (6 months) or Setu Sathi (12 months), at the prices shown on the{" "}
            <Link href="/membership">Membership</Link> page at the time of purchase, inclusive of applicable taxes.
            Nothing renews automatically.</li>
          <li>A plan lasts until the end date shown on the Membership page; buying again adds the time to what is left. While a bigger plan is running, a smaller one is not sold.
            Members who paid before plans existed keep their membership. Membership is personal to the profile it was
            bought for and cannot be transferred.</li>
          <li><strong>Paying through the payment gateway.</strong> Payments by UPI, card or net banking on the gateway
            page are processed by Cashfree Payments India Private Limited, a payment aggregator authorised by the Reserve
            Bank of India. We never see or store your card, UPI PIN or bank login. Membership starts when the gateway
            confirms the payment to our server.</li>
          <li><strong>Paying by UPI directly.</strong> You may instead pay to our UPI ID shown on the Membership page and
            send us the 12-digit UTR (bank reference). Membership starts when our team has matched the payment to our
            bank statement, normally within a few hours between 9 am and 9 pm. Sending a UTR for a payment that was not
            made, or one made by someone else, is fraud and may be reported to the police.</li>
          <li>We may change the price for future purchases. A change never affects a membership already bought.</li>
          <li>Refunds are governed by our <Link href="/refund">Refund &amp; Cancellation Policy</Link>.</li>
        </ul>
      </PolicySection>

      <PolicySection title="6. What you must not do">
        <p>
          In line with rule 3(1)(b) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code)
          Rules, 2021, you must not post, share or send through PremSetu anything that:
        </p>
        <ul>
          <li>belongs to another person and to which you have no right;</li>
          <li>is obscene, pornographic, paedophilic, invasive of another&apos;s privacy (including bodily privacy),
            insulting or harassing on the basis of gender, racially or ethnically objectionable, relates to or encourages
            money laundering or gambling, or promotes enmity between groups on the grounds of religion or caste with the
            intent to incite violence;</li>
          <li>is harmful to children;</li>
          <li>infringes any patent, trademark, copyright or other proprietary right;</li>
          <li>deceives or misleads about where a message came from, or knowingly and intentionally communicates
            information that is patently false or misleading;</li>
          <li>impersonates another person;</li>
          <li>threatens the unity, integrity, defence, security or sovereignty of India, friendly relations with foreign
            States, or public order, or incites any offence, or prevents the investigation of any offence, or insults
            another nation;</li>
          <li>contains software viruses or any other code designed to interrupt, destroy or limit any computer resource;</li>
          <li>is patently false and untrue, and is written or published with the intent to mislead or harass a person,
            entity or agency for financial gain or to cause injury to any person; or</li>
          <li>violates any law for the time being in force.</li>
        </ul>
        <p>You also must not:</p>
        <ul>
          <li>use PremSetu for dating, friendship, commercial matchmaking, marketing, spam or any purpose other than a
            personal search for a marriage partner;</li>
          <li>ask any user for money, gifts, documents or financial details for any reason;</li>
          <li>harass, threaten, stalk, abuse or discriminate against any user;</li>
          <li>share another user&apos;s phone number, photos or details outside the Platform without their consent;</li>
          <li>scrape, copy or download profiles, or try to get around any limit, privacy setting or security measure; or</li>
          <li>access or try to access another person&apos;s account.</li>
        </ul>
        <p>
          <strong>Consequences.</strong> We may remove content, hide a profile, or suspend or close an account that
          breaks these rules, without refund. Breaking them may also be an offence under the Information Technology Act,
          2000 (for example sections 66C and 66D on identity theft and cheating by personation, and sections 67 and 67A
          on obscene content), the Bharatiya Nyaya Sanhita, 2023 and other laws. Where the law requires, we will preserve
          information and cooperate with law enforcement agencies.
        </p>
      </PolicySection>

      <PolicySection title="7. Reporting and grievances">
        <p>
          Every profile page has &quot;Report this profile&quot;. Our team reads every report, normally within one working
          day. You may also complain to our Grievance Officer (details in section 15 and on the{" "}
          <Link href="/contact">Contact</Link> page). We acknowledge complaints within 24 hours and resolve them within 15
          days. A complaint that content shows you in a state of nudity or sexual act, or impersonates you, is acted on
          within 24 hours.
        </p>
        <p>
          If you are the victim of fraud, also call the National Cyber Crime Helpline <strong>1930</strong> or report at{" "}
          cybercrime.gov.in. In an emergency, call <strong>112</strong>. See our <Link href="/safety">safety tips</Link>.
        </p>
      </PolicySection>

      <PolicySection title="8. Your safety and dealings with other users">
        <p>
          You are responsible for your own decisions about whom to contact, meet or marry. We strongly advise involving
          your family, verifying what you are told, speaking by phone or video before meeting, meeting in public places,
          and never sending money. PremSetu is not a party to any relationship, meeting or agreement between users and is
          not responsible for any user&apos;s conduct on or off the Platform.
        </p>
      </PolicySection>

      <PolicySection title="9. Your content">
        <p>
          You keep ownership of what you post. You give us a non-exclusive, royalty-free licence to store it and show it to
          other users according to your settings, only to run the Platform. This licence ends when you remove the content
          or delete your account, except for copies we must keep by law (see the Privacy Policy).
        </p>
        <p>
          The PremSetu name, logo, design, software and text are owned by {BUSINESS.owner} and protected by law.
        </p>
      </PolicySection>

      <PolicySection title="10. Closing your account">
        <p>
          You may hide your profile at any time, and delete your account for good under{" "}
          <strong>My PremSetu → Account and privacy</strong>. Deleting removes your profile, photos, interests,
          shortlist and settings straight away. Payment records are kept for accounts and tax (see the Privacy Policy).
          A membership is not refunded when you delete your account.
        </p>
        <p>
          We may suspend or close an account that breaks these Terms or the law, or to protect other users, with or
          without notice depending on how serious the matter is.
        </p>
      </PolicySection>

      <PolicySection title="11. Disclaimer">
        <p>
          The Platform is provided &quot;as is&quot; and &quot;as available&quot;. Profiles are written by users and their
          families; we do not guarantee that any profile is accurate, complete or truthful, or that the Platform will
          always be available or free of errors.
        </p>
      </PolicySection>

      <PolicySection title="12. Limitation of liability and indemnity">
        <p>
          To the fullest extent the law allows, {BUSINESS.owner} is not liable for any indirect, incidental, special or
          consequential loss arising from your use of the Platform or from any dealings with another user. Our total
          liability for any claim is limited to the amount you paid us for membership. Nothing in these Terms limits any
          liability that cannot be limited under Indian law, including under the Consumer Protection Act, 2019.
        </p>
        <p>
          You agree to compensate us for any loss, claim or cost caused by your breach of these Terms or of the law, or by
          content you posted.
        </p>
      </PolicySection>

      <PolicySection title="13. Governing law and disputes">
        <p>
          These Terms are governed by the laws of India. Subject to your rights under consumer protection law, the courts
          at {BUSINESS.courts} have exclusive jurisdiction. Please contact us first: most problems can be solved quickly.
        </p>
      </PolicySection>

      <PolicySection title="14. Changes and general">
        <p>
          We may update these Terms. The new version is posted here with a new date, and we will tell registered users
          about important changes by email or a notice on the Platform. If a part of these Terms is found invalid, the
          rest still applies. These Terms, the Privacy Policy and the Refund &amp; Cancellation Policy are the whole
          agreement between you and us about PremSetu.
        </p>
      </PolicySection>

      <PolicySection title="15. Contact and Grievance Officer">
        <p>
          <strong>{BUSINESS.owner}</strong> (Proprietor, {BUSINESS.trade}), who is also the Grievance Officer
          <br />
          {BUSINESS.address}
          <br />
          Email: {BUSINESS.email}
          <br />
          Phone: {BUSINESS.phone}
        </p>
      </PolicySection>
    </PolicyShell>
  );
}
