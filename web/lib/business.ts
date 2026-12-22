// The business details every legal and contact page shows. Change them here only.
export const BUSINESS = {
  owner: "Karmveer Singh",
  trade: "PremSetu",
  address: "D-5, Teachers Colony, Shradhapuri Phase 2, Meerut, Uttar Pradesh 250001, India",
  addressLines: ["D-5, Teachers Colony, Shradhapuri Phase 2", "Meerut, Uttar Pradesh 250001, India"],
  email: "officialpremsetu@gmail.com",
  phone: "+91 74098 68966",
  hours: "Monday to Saturday, 10 am to 6 pm",
  site: "premsetu.ulki.in",
  courts: "Meerut, Uttar Pradesh",
  legalUpdated: "22 December 2026",
  /** Does the team really look at an ID and address proof, match a live photo to it and ring the family before a
      profile goes live? true: "Why PremSetu", the steps, the Terms and the Privacy Policy all say so. false: they
      all say only what the site itself does (a person reads every profile, photo and edit). Set it to the truth
      before the first real member: the marketing and the Terms must never disagree. */
  idChecks: true as boolean,
} as const;
