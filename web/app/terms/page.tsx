import type { Metadata } from "next";
import { PolicyShell, PolicySection } from "@/components/policy-shell";

// Ported from v1 (client/src/pages/TermsAndConditions.jsx). Must be reviewed by a qualified
// Indian lawyer before taking real payments.
export const metadata: Metadata = { title: "Terms and conditions" };

export default function Page() {
  return (
  <PolicyShell
    title="Terms & Conditions"
    subtitle="Please read these terms carefully before using PremSetu."
    lastUpdated="June 2025"
  >
    <PolicySection title="1. About PremSetu">
      <p>
        PremSetu ("<strong>Platform</strong>", "<strong>we</strong>", "
        <strong>us</strong>", "<strong>our</strong>") is an online matrimonial
        service operated by Karmveer Singh — a sole proprietor based in India
        (the business is not yet incorporated as a company) — operating from{" "}
        D-5, Teachers Colony, Shradhapuri Phase 2, Meerut, Uttar Pradesh – 250001.
      </p>
      <p>
        PremSetu provides a digital platform to help individuals from all
        communities across India discover potential life partners. We facilitate
        introductions — we do not guarantee any specific outcome, match, or
        marriage.
      </p>
    </PolicySection>

    <PolicySection title="2. Acceptance of Terms">
      <p>
        By creating an account, completing a profile, or making a payment on
        PremSetu, you confirm that you have read, understood, and agree to be
        bound by these Terms & Conditions and our Privacy Policy.
      </p>
      <p>
        If you do not agree, please do not use this Platform.
      </p>
    </PolicySection>

    <PolicySection title="3. Eligibility">
      <p>You may use PremSetu only if all of the following are true:</p>
      <ul>
        <li>
          You have reached the legal age to marry in India: at least{" "}
          <strong>21 years</strong> for men and <strong>18 years</strong> for women.
        </li>
        <li>
          You are using the Platform for the sole purpose of finding a
          prospective life partner for yourself or, where permitted by law,
          with the full knowledge and consent of the person concerned.
        </li>
        <li>
          You are legally free to marry — i.e., you are unmarried, divorced,
          or widowed, as indicated truthfully in your profile.
        </li>
        <li>
          You are a resident or citizen of India or an Indian national living
          abroad, or you are seeking to connect with such persons.
        </li>
        <li>
          Your use of the Platform is not prohibited by any applicable law.
        </li>
      </ul>
    </PolicySection>

    <PolicySection title="4. Account Registration & Profile Accuracy">
      <p>
        When you register, you agree to provide accurate, complete, and
        current information. You must not impersonate any person, create
        a profile on behalf of another person without their explicit consent,
        or misrepresent your identity, marital status, age, religion, or any
        other profile detail.
      </p>
      <p>
        You are solely responsible for maintaining the confidentiality of your
        login credentials. PremSetu will not be liable for any loss resulting
        from unauthorised access to your account.
      </p>
      <p>
        We reserve the right to verify profile information and to suspend or
        delete any account we reasonably believe contains false or misleading
        details.
      </p>
    </PolicySection>

    <PolicySection title="5. Membership & Payment">
      <p>
        PremSetu operates on a freemium model. Basic registration and
        profile creation are free. Access to full profiles, contact details,
        and messaging requires an active paid membership.
      </p>
      <ul>
        <li>
          The current membership fee is displayed on the Membership page at
          the time of purchase and is inclusive of applicable taxes.
        </li>
        <li>
          Payments are processed by our payment gateway, Cashfree Payments, by
          UPI, card or net banking. PremSetu never sees or stores your card,
          UPI or bank details. Membership is switched on only after the gateway
          confirms the payment to our server.
        </li>
        <li>
          Your membership is for personal use only and is non-transferable.
        </li>
        <li>
          We reserve the right to modify membership fees at any time.
          Changes will not affect memberships already purchased and active.
        </li>
      </ul>
      <p>
        Please review our{" "}
        <a href="/refund">Refund & Cancellation Policy</a> before making a
        payment.
      </p>
    </PolicySection>

    <PolicySection title="6. How Introductions Work">
      <p>
        PremSetu is a self-service platform. The Platform presents potential
        matches based on the preferences and filters you set. You choose whom
        to express interest in, and both parties must consent before a
        connection is established.
      </p>
      <p>
        We do not guarantee that any introduction will result in a meeting,
        engagement, or marriage. We do not conduct background checks on users
        and are not responsible for the conduct of any user outside the
        Platform.
      </p>
      <p>
        We strongly encourage users to exercise independent judgment, meet
        in safe public places, and involve family members when appropriate.
      </p>
    </PolicySection>

    <PolicySection title="7. Acceptable Use">
      <p>You agree <strong>not</strong> to:</p>
      <ul>
        <li>Post false, misleading, defamatory, or obscene content.</li>
        <li>
          Harass, abuse, threaten, or discriminate against any other user.
        </li>
        <li>
          Use the Platform for commercial solicitation, spam, or any purpose
          other than personal matrimonial search.
        </li>
        <li>
          Attempt to gain unauthorised access to any other user's account or
          to our systems.
        </li>
        <li>
          Scrape, crawl, or systematically download data from the Platform.
        </li>
        <li>
          Share another user's personal information (phone number, email,
          photos) outside the Platform without their explicit consent.
        </li>
      </ul>
      <p>
        Violation of these rules may result in immediate account suspension
        without refund.
      </p>
    </PolicySection>

    <PolicySection title="8. Intellectual Property">
      <p>
        All content on this Platform — including the PremSetu name, logo,
        design, software, and text — is the property of{" "}
        Karmveer Singh (Proprietor, PremSetu) and is protected by applicable Indian
        and international intellectual property laws.
      </p>
      <p>
        By uploading photos or other content to PremSetu, you grant us a
        non-exclusive, royalty-free, worldwide licence to display that content
        to other users for the purpose of matchmaking on the Platform. You
        retain ownership of your content.
      </p>
    </PolicySection>

    <PolicySection title="9. Disclaimer of Warranties">
      <p>
        The Platform is provided on an "<strong>as is</strong>" and "
        <strong>as available</strong>" basis. We make no warranty, express or
        implied, that the service will be uninterrupted, error-free, or free
        of viruses. We do not warrant the accuracy or completeness of any
        user's profile information.
      </p>
    </PolicySection>

    <PolicySection title="10. Limitation of Liability">
      <p>
        To the maximum extent permitted by law, Karmveer Singh (Proprietor, PremSetu){" "}
        shall not be liable for any indirect, incidental, consequential, or
        punitive damages arising from your use of or inability to use the
        Platform, or from any interaction with another user whether on or off
        the Platform.
      </p>
      <p>
        Our total liability to you in connection with any claim shall not
        exceed the amount you paid to us in the three months preceding the
        claim.
      </p>
    </PolicySection>

    <PolicySection title="11. Termination">
      <p>
        We may suspend or terminate your account at any time if we believe
        you have violated these Terms, without prior notice. You may also
        delete your account at any time by contacting us at{" "}
        officialpremsetu@gmail.com.
      </p>
      <p>
        Upon termination, your right to use the Platform ceases immediately.
        Paid membership fees are subject to our Refund Policy.
      </p>
    </PolicySection>

    <PolicySection title="12. Governing Law & Dispute Resolution">
      <p>
        These Terms shall be governed by and construed in accordance with the
        laws of India. Any disputes arising out of these Terms shall be
        subject to the exclusive jurisdiction of the courts at{" "}
        Meerut, Uttar Pradesh.
      </p>
    </PolicySection>

    <PolicySection title="13. Changes to These Terms">
      <p>
        We may update these Terms from time to time. The revised Terms will
        be posted on this page with an updated "Last updated" date. Continued
        use of the Platform after changes constitutes acceptance of the new
        Terms.
      </p>
    </PolicySection>

    <PolicySection title="14. Contact Us">
      <p>
        For questions about these Terms, please contact us at:
      </p>
      <p>
        <strong>Karmveer Singh (Proprietor, PremSetu)</strong>
        <br />
        D-5, Teachers Colony, Shradhapuri Phase 2, Meerut, Uttar Pradesh – 250001
        <br />
        Email: officialpremsetu@gmail.com
        <br />
        Phone: +91 74098 68966
      </p>
    </PolicySection>
  </PolicyShell>
);
}
