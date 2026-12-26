// The words of PremSetu's emails, in English with Hindi underneath (we do not store which language
// someone prefers, and families often share one inbox). Pure functions: tested in tests/unit.
// Only public-card facts about the other person (first name, age, city): never a phone number,
// never the interest note, never a photo.

export type Mail = { to: string; subject: string; text: string; html: string };
export type Person = { firstName: string; age: number; city: string | null; /** The city as the Hindi half says it. */ cityHi?: string | null };
export type MailKind = "interest" | "match";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

/** "Kavya", "26, from Jaipur": first word of the name only, whatever was stored. */
export function who(p: Person): { first: string; en: string; hi: string } {
  const city = p.city?.trim() || null;
  return {
    first: p.firstName.trim().split(/\s+/)[0] ?? "",
    en: city ? `${p.age}, from ${city}` : `${p.age}`,
    hi: city ? `${p.age} साल, ${p.cityHi || city}` : `${p.age} साल`,
  };
}

export function buildMail(kind: MailKind, to: string, other: Person, site: string): Mail {
  const w = who(other);
  const base = site.replace(/\/$/, "");
  const settings = `${base}/me/account#email`;
  const foot = [`You get this email because you have a PremSetu profile. To stop these emails: ${settings}`,
    `यह ईमेल आपको इसलिए मिला क्योंकि PremSetu पर आपकी प्रोफ़ाइल है। ये ईमेल बंद करने के लिए: ${settings}`];
  if (kind === "interest") return letter({
    to, site, foot, art: "letter", subject: `${w.first} sent you interest on PremSetu`, link: `${base}/me`, label: "See and answer", hiLabel: "देखें और जवाब दें",
    en: [`${w.first} sent you interest.`, `${w.first} is ${w.en}. A yes or a no takes one tap. If you both say yes, you will see each other's phone number.`],
    hi: [`${w.first} ने आपको रुचि भेजी है।`, `${w.first}: ${w.hi}। हाँ या ना, बस एक टैप। आप दोनों हाँ कहें तो एक-दूसरे का फ़ोन नंबर दिखेगा।`],
  });
  // The newest match is the first line of "What's new", with the call button on it.
  return letter({
    to, site, foot, art: "match", subject: `You and ${w.first} both said yes`, link: `${base}/me/activity`, label: `Call or message ${w.first}`, hiLabel: `${w.first} को कॉल या मैसेज करें`,
    en: [`You and ${w.first} both said yes.`, `${w.first} is ${w.en}. You can now see each other's phone number on PremSetu.`, "Talk on the phone first, and please read our safety tips before you meet."],
    hi: [`आपने और ${w.first} ने, दोनों ने हाँ कहा है।`, `${w.first}: ${w.hi}। अब आप PremSetu पर एक-दूसरे का फ़ोन नंबर देख सकते हैं।`, "पहले फ़ोन पर बात करें, और मिलने से पहले हमारी सुरक्षा सलाह ज़रूर पढ़ें।"],
  });
}

/** What the team decided about a profile, as admin_review() says it. */
export type ReviewNews = "live" | "changes_live" | "sent_back";

/** To the member, when the team has read their profile. The reasons stay on the site: inboxes are often shared. */
export function buildReviewMail(to: string, site: string, news: ReviewNews): Mail {
  const base = site.replace(/\/$/, "");
  const m = {
    live: {
      subject: "Your PremSetu profile is live", path: "/browse", label: "Meet people", art: "checked" as const,
      en: ["Your profile is live.", "Our team read it and members can find you now. Set who you are looking for, and we suggest people every day."],
      hi: ["आपकी प्रोफ़ाइल लाइव है।", "हमारी टीम ने इसे पढ़ लिया है और अब सदस्य आपको देख सकते हैं। बताएँ कि आप किसे ढूँढ रहे हैं, हम रोज़ लोग सुझाएँगे।"],
    },
    changes_live: {
      subject: "Your changes are live on PremSetu", path: "/me", label: "See your profile", art: "checked" as const,
      en: ["Your changes are live.", "Our team read them, and members can find your profile again."],
      hi: ["आपके बदलाव लाइव हैं।", "हमारी टीम ने उन्हें पढ़ लिया है, और सदस्य आपकी प्रोफ़ाइल फिर से देख सकते हैं।"],
    },
    sent_back: {
      subject: "Your PremSetu profile needs a small change", path: "/me", label: "See what to change", art: "papers" as const,
      en: ["Your profile needs a small change before it goes live.", "Open PremSetu to see what our team asked for. Fix it, send it again, and we will read it again."],
      hi: ["लाइव होने से पहले आपकी प्रोफ़ाइल में एक छोटा बदलाव चाहिए।", "हमारी टीम ने क्या कहा है, यह देखने के लिए PremSetu खोलें। उसे ठीक करके दोबारा भेजें, हम फिर पढ़ेंगे।"],
    },
  }[news];
  return letter({ to, site, subject: m.subject, art: m.art, en: m.en, hi: m.hi, link: base + m.path, label: m.label });
}

type Letter = {
  to: string; site: string; subject: string; en: string[]; hi?: string[]; link: string; label: string;
  /** The button again under the Hindi, for someone who reads only that half. */
  hiLabel?: string;
  /** One of public/art/mail/mark-*.png. */
  art?: "letter" | "match" | "checked" | "papers" | "bell" | "key" | "private" | "gold" | "silver";
  /** A second, quieter link. */
  more?: { href: string; label: string };
  foot?: string[];
};

const SANS = "font-family:'Segoe UI',Roboto,'Noto Sans Devanagari','Nirmala UI',Arial,sans-serif";

/** The buttons in Hindi, for the half of the letter that is. */
const HI_LABEL: Record<string, string | undefined> = {
  "Meet people": "लोग देखें", "See your profile": "अपनी प्रोफ़ाइल देखें", "See what to change": "क्या बदलना है, देखें", "Browse profiles": "प्रोफ़ाइल देखें", "Open My PremSetu": "मेरा प्रेमसेतु खोलें",
  "Answer now": "अभी जवाब दें", "See them": "उन्हें देखें", "See plans": "प्लान देखें", "Choose a new password": "नया पासवर्ड चुनें", "Write to us": "हमें लिखें", "Log in": "लॉग इन करें", "Confirm my email": "ईमेल पक्का करें",
};
/** An address in a small line becomes a link; the words around it are already escaped. */
const linked = (safe: string) => safe.replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" style="color:#6b5760;word-break:break-all">${u}</a>`);

/** One look for every email: the garland, a picture, a big first line, one button, Hindi underneath.
    Tables and inline styles, because that is what mail apps understand; it still reads well with pictures off. */
function letter({ to, site, subject, art, en, hi = [], link, label, hiLabel = HI_LABEL[label], more, foot = [] }: Letter): Mail {
  const base = site.replace(/\/$/, "");
  const text = [...en, link, ...(more ? [more.href] : []), ...(hi.length ? ["", ...hi] : []), ...(foot.length ? ["", "—", ...foot] : [])].join("\n");
  const [head = "", ...rest] = en;
  const [hiHead = "", ...hiRest] = hi;
  const p = (s: string, style: string) => `<p style="margin:0 0 12px;${style}">${esc(s)}</p>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#fff6ea;${SANS};color:#2a1a1f">
<div style="display:none;max-height:0;overflow:hidden">${esc(rest[0] ?? "")}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fff6ea"><tr><td align="center" style="padding:0 14px 32px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px">
<tr><td align="center" style="font-size:0;line-height:0"><img src="${esc(base)}/art/mail/garland.png" width="520" alt="" style="display:block;width:100%;max-width:520px;height:auto;border:0"></td></tr>
<tr><td align="center" style="padding:14px 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:700;letter-spacing:-.01em"><a href="${esc(base)}" style="color:#9b2d40;text-decoration:none">PremSetu</a></td></tr>
<tr><td style="background:#ffffff;border:1px solid #f0e0d2;border-radius:24px;padding:28px 26px 24px">
${art ? `<p style="margin:0 0 14px;font-size:0;line-height:0"><img src="${esc(base)}/art/mail/mark-${art}.png" width="84" height="84" alt="" style="display:block;border:0"></p>\n` : ""}<h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;font-weight:700;color:#2a1a1f">${esc(head)}</h1>
${rest.map((l) => p(l, "font-size:16px;line-height:1.6;color:#4d3b42")).join("\n")}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 ${more ? "14px" : "24px"}"><tr><td style="background:#9b2d40;border-radius:999px"><a href="${esc(link)}" style="display:inline-block;padding:13px 26px;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none">${esc(label)}</a></td></tr></table>
${more ? `<p style="margin:0 0 24px;font-size:15px"><a href="${esc(more.href)}" style="color:#9b2d40">${esc(more.label)}</a></p>\n` : ""}${hi.length ? `<div lang="hi" style="border-top:1px solid #f0e0d2;padding-top:18px">${p(hiHead, "font-size:17px;line-height:1.6;font-weight:700")}
${hiRest.map((l) => p(l, "font-size:15px;line-height:1.75;color:#4d3b42")).join("\n")}${hiLabel ? `\n<p style="margin:0 0 12px;font-size:16px;font-weight:700"><a href="${esc(link)}" style="color:#9b2d40">${esc(hiLabel)}</a></p>` : ""}</div>` : ""}
</td></tr>
${foot.length ? `<tr><td style="padding:18px 12px 0;text-align:center">${foot.map((l, i) => `<p${i % 2 ? ' lang="hi"' : ""} style="margin:0 0 6px;font-size:12.5px;line-height:1.6;color:#6b5760">${linked(esc(l))}</p>`).join("\n")}</td></tr>\n` : ""}</table></td></tr></table>
</body></html>`;
  return { to, subject, text, html };
}

/** To the member, when their payment is confirmed (UPI after the team's check). Always sent: it is about their purchase. */
export function buildMemberMail(to: string, site: string): Mail {
  const link = `${site.replace(/\/$/, "")}/browse`;
  const en = ["Your PremSetu membership is now on.", "You can see full profiles and photos, send interest, and see the phone number of anyone you match with, until your plan ends."];
  const hi = ["आपकी PremSetu सदस्यता अब चालू है।", "अब आप पूरी प्रोफ़ाइल और फ़ोटो देख सकते हैं, रुचि भेज सकते हैं, और जिनसे मैच हो उनका फ़ोन नंबर देख सकते हैं, जब तक आपका प्लान चलता है।"];
  return letter({ to, site, subject: "Your PremSetu membership is on", art: "gold", en, hi, link, label: "Browse profiles" });
}

/** Only the registration fee was paid: no plan yet, so the letter says what comes next instead of what members can do. */
export function buildRegisteredMail(to: string, site: string): Mail {
  const link = `${site.replace(/\/$/, "")}/me`;
  const en = ["We have your registration fee. Thank you.", "Finish your profile and send it to us. Once our team has checked it, it goes live and families can find you."];
  const hi = ["आपकी रजिस्ट्रेशन फ़ीस मिल गई है। धन्यवाद।", "अपनी प्रोफ़ाइल पूरी करके हमें भेजें। हमारी टीम की जाँच के बाद वह लाइव होगी और परिवार आपको देख पाएँगे।"];
  return letter({ to, site, subject: "Your registration fee has reached us", art: "gold", en, hi, link, label: "Open My PremSetu" });
}

/** To the team, when someone sends a UPI payment to check. First name and UTR only. */
export function buildUpiAlert(to: string, site: string, firstName: string, utr: string, rupeesText: string): Mail {
  const link = `${site.replace(/\/$/, "")}/admin#upi`;
  const first = firstName.trim().split(/\s+/)[0] ?? "";
  const lines = [`${first} says they paid ${rupeesText} by UPI.`, `UTR: ${utr}`, "Find it in the bank statement, then confirm or refuse it in Admin."];
  return letter({ to, site, subject: `UPI payment to check: ${utr}`, en: lines, link, label: "Open Admin" });
}

/** To the team: a report came in, or the first profile is waiting in an empty review queue. No names: it is all in Admin. */
export function buildTeamAlert(to: string, site: string, kind: "report" | "review", waiting: number): Mail {
  const link = `${site.replace(/\/$/, "")}/admin#${kind === "report" ? "reports" : "queue"}`;
  const lines = kind === "report"
    ? ["A member reported a profile.", `${waiting} open ${waiting === 1 ? "report" : "reports"} in Admin. We promise to look within one working day.`]
    : ["A profile is waiting for your review.", "Members are told it usually takes less than a day. You get this email only when the list was empty before."];
  return letter({ to, site, subject: kind === "report" ? "A profile was reported" : "A profile to review", en: lines, link, label: "Open Admin" });
}

/** Daily reminder: interest is waiting for an answer. Count only, no names (inboxes are often shared). */
export function buildDigestMail(to: string, waiting: number, site: string): Mail {
  const base = site.replace(/\/$/, "");
  const link = `${base}/me/activity`;
  const settings = `${base}/me/account#email`;
  const en = waiting === 1
    ? ["1 family is waiting for your answer on PremSetu.", "A yes or a no takes one tap. If you both say yes, you will see each other's phone number."]
    : [`${waiting} families are waiting for your answer on PremSetu.`, "A yes or a no takes one tap. If you both say yes, you will see each other's phone number."];
  const hi = waiting === 1
    ? ["PremSetu पर 1 परिवार आपके जवाब का इंतज़ार कर रहा है।", "हाँ या ना, बस एक टैप। आप दोनों हाँ कहें तो एक-दूसरे का फ़ोन नंबर दिखेगा।"]
    : [`PremSetu पर ${waiting} परिवार आपके जवाब का इंतज़ार कर रहे हैं।`, "हाँ या ना, बस एक टैप। आप दोनों हाँ कहें तो एक-दूसरे का फ़ोन नंबर दिखेगा।"];
  const footEn = `To stop these emails: ${settings}`, footHi = `ये ईमेल बंद करने के लिए: ${settings}`;
  const foot = [footEn, footHi];
  const subject = waiting === 1 ? "1 family is waiting for your answer" : `${waiting} families are waiting for your answer`;
  return letter({ to, site, subject, art: "bell", en, hi, link, label: "Answer now", foot });
}

/** Once a week, only for members who switched it on: new people who fit. Count only, no names. */
export function buildPeopleMail(to: string, n: number, site: string): Mail {
  const base = site.replace(/\/$/, "");
  const settings = `${base}/me/account#email`;
  const one = n === 1;
  return letter({
    to, site, art: "match", subject: one ? "1 new person fits what you are looking for" : `${n} new people fit what you are looking for`,
    en: [one ? "1 new person fits what you are looking for." : `${n} new people fit what you are looking for.`, "They joined PremSetu this week. See them first, and send interest if you like someone."],
    hi: [one ? "आपकी पसंद का 1 नया व्यक्ति आया है।" : `आपकी पसंद के ${n} नए लोग आए हैं।`, "वे इसी हफ़्ते PremSetu से जुड़े हैं। सबसे पहले देखें, और कोई पसंद आए तो रुचि भेजें।"],
    link: `${base}/me#suggested-h`, label: "See them",
    foot: [`You switched this weekly email on. To stop it: ${settings}`, `यह साप्ताहिक ईमेल आपने चालू किया था। बंद करने के लिए: ${settings}`],
  });
}

/** A week before a plan ends. Plans never renew by themselves, so this is the only notice. */
export function buildPlanEndMail(to: string, plan: "silver" | "gold" | "setu_sathi", until: string | Date, site: string): Mail {
  const base = site.replace(/\/$/, "");
  const [en, hi] = { silver: ["Silver", "सिल्वर"], gold: ["Gold", "गोल्ड"], setu_sathi: ["Setu Sathi", "सेतु साथी"] }[plan] as [string, string];
  const day = (lang: string) => new Date(until).toLocaleDateString(lang, { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
  return letter({
    to, site, art: plan === "setu_sathi" ? "letter" : plan, subject: `Your ${en} plan ends on ${day("en-IN")}`,
    en: [`Your ${en} plan ends on ${day("en-IN")}.`, "It does not renew by itself, and nothing will be charged.", "Your profile stays live and you can still accept interest. To keep seeing full profiles and sending interest, choose a plan again: the new time is added to what is left."],
    hi: [`आपका ${hi} प्लान ${day("hi-IN")} को खत्म हो रहा है।`, "यह अपने आप रिन्यू नहीं होता, और कोई पैसा नहीं कटेगा।", "आपकी प्रोफ़ाइल लाइव रहेगी और आप रुचि स्वीकार कर सकेंगे। पूरी प्रोफ़ाइल देखते रहने और रुचि भेजने के लिए फिर से प्लान चुनें: नया समय बचे हुए समय में जुड़ जाएगा।"],
    link: `${base}/membership?pick=${plan}`, label: "See plans",
  });
}

/** Tells the team a Setu Sathi family asked to be called back. No phone number in the mail: it is in Admin. */
export function buildCallbackAlert(to: string, site: string, firstName: string, refText: string): Mail {
  const link = `${site.replace(/\/$/, "")}/admin#callbacks`;
  const first = firstName.trim().split(/\s+/)[0] ?? "";
  const lines = [`${first} (${refText}) asked us to call them back.`, "Their number is in Admin. Mark it done after the call."];
  return letter({ to, site, subject: `Call back: ${refText}`, en: lines, link, label: "Open Admin" });
}

/** A notice after a change only the account owner should make: if it was not them, they can act at once. */
export function buildSecurityMail(to: string, site: string, kind: "password" | "deleted"): Mail {
  const root = site.replace(/\/$/, "");
  const forgot = `${root}/forgot`;
  const contact = `${root}/contact`;
  const en = kind === "password"
    ? ["Your PremSetu password was just changed, and other phones and computers were signed out.", "If this was you, there is nothing more to do.", "If it was not you, choose a new password now and write to us."]
    : ["Your PremSetu account and profile were deleted, as asked.", "Your profile, photos, interests and notes are gone. Payment records stay, without your name, as the law asks.", "If you did not ask for this, write to us straight away."];
  const hi = kind === "password"
    ? ["आपका PremSetu पासवर्ड अभी बदला गया, और बाकी फ़ोन और कंप्यूटर से साइन आउट कर दिया गया।", "अगर यह आपने किया, तो कुछ और करने की ज़रूरत नहीं।", "अगर यह आपने नहीं किया, तो अभी नया पासवर्ड चुनें और हमें लिखें।"]
    : ["आपके कहने पर आपका PremSetu खाता और प्रोफ़ाइल हटा दिए गए।", "आपकी प्रोफ़ाइल, फ़ोटो, रुचियाँ और नोट हट गए हैं। पेमेंट के रिकॉर्ड कानून के मुताबिक आपके नाम के बिना रहते हैं।", "अगर आपने यह नहीं कहा था, तो हमें तुरंत लिखें।"];
  const link = kind === "password" ? forgot : contact;
  return letter({
    to, site, subject: kind === "password" ? "Your PremSetu password was changed" : "Your PremSetu account was deleted", art: kind === "password" ? "key" : "private",
    en, hi, link, label: kind === "password" ? "Choose a new password" : "Write to us",
  });
}

/** The "choose a new password" link (local mode; Supabase sends its own). Works once, for 1 hour. */
export function buildResetMail(to: string, site: string, link: string): Mail {
  const en = ["Someone (we hope you) asked to reset your PremSetu password.", "Open this link within 1 hour to choose a new one. It works once.", "If it wasn't you, ignore this email: your password stays the same."];
  const hi = ["किसी ने (उम्मीद है आपने) PremSetu का पासवर्ड बदलने को कहा है।", "नया पासवर्ड चुनने के लिए यह लिंक 1 घंटे के अंदर खोलें। यह एक ही बार चलता है।", "अगर यह आप नहीं थे, तो इस ईमेल को अनदेखा करें: आपका पासवर्ड नहीं बदलेगा।"];
  return letter({ to, site, subject: "Reset your PremSetu password", art: "key", en, hi, link, label: "Choose a new password" });
}

/** Sent when someone signs up with an email that already has an account, so the page never says so. */
export function buildExistingAccountMail(to: string, site: string): Mail {
  const root = site.replace(/\/$/, "");
  const login = `${root}/login`;
  const forgot = `${root}/forgot`;
  const en = ["Someone (we hope you) tried to register on PremSetu with this email.", "You already have an account, so nothing new was made. Log in, or choose a new password if you forgot it.", "If it wasn't you, ignore this email: your account is safe."];
  const hi = ["किसी ने (उम्मीद है आपने) इस ईमेल से PremSetu पर रजिस्टर करने की कोशिश की।", "आपका खाता पहले से है, इसलिए कोई नया खाता नहीं बना। लॉग इन करें, या पासवर्ड भूल गए हों तो नया चुनें।", "अगर यह आप नहीं थे, तो इस ईमेल को अनदेखा करें: आपका खाता सुरक्षित है।"];
  return letter({ to, site, subject: "You already have a PremSetu account", art: "key", en, hi, link: login, label: "Log in", more: { href: forgot, label: "Forgot your password?" } });
}

/** The two emails Supabase sends itself (confirm sign-up, new password), for its dashboard: Authentication, Emails.
    The link carries the token to our own page, so it also works when it is opened on another phone or computer.
    `node scripts/mail-templates.mjs` writes them to supabase/email-templates. */
export const SUPABASE_MAILS = ["confirm", "recovery"] as const;
export function supabaseMail(kind: (typeof SUPABASE_MAILS)[number]): Mail {
  const site = "{{ .SiteURL }}";
  const link = (type: string, next: string) => `${site}/auth/confirm?token_hash={{ .TokenHash }}&type=${type}&next=${encodeURIComponent(next)}`;
  if (kind === "recovery") return buildResetMail("", site, link("recovery", "/reset"));
  return letter({
    to: "", site, subject: "Confirm your email for PremSetu", art: "letter",
    en: ["One tap and your account is ready.", "Confirm that this is your email. Then finish the profile and send it to us for a check."],
    hi: ["बस एक टैप, और आपका खाता तैयार।", "पक्का करें कि यह आपका ईमेल है। फिर प्रोफ़ाइल पूरी करें और हमें जाँच के लिए भेजें।"],
    link: link("email", "/me/start?welcome=1"), label: "Confirm my email",
    foot: ["If you did not sign up on PremSetu, ignore this email: nothing happens.", "अगर आपने PremSetu पर साइन अप नहीं किया, तो इस ईमेल को अनदेखा करें: कुछ नहीं होगा।"],
  });
}
