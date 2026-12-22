// The words of PremSetu's emails, in English with Hindi underneath (we do not store which language
// someone prefers, and families often share one inbox). Pure functions: tested in tests/unit.
// Only public-card facts about the other person (first name, age, city): never a phone number,
// never the interest note, never a photo.

export type Mail = { to: string; subject: string; text: string; html: string };
export type Person = { firstName: string; age: number; city: string | null };
export type MailKind = "interest" | "match";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

/** "Kavya, 26, Jaipur" — first word of the name only, whatever was stored. */
export function who(p: Person): string {
  const first = p.firstName.trim().split(/\s+/)[0] ?? "";
  return [first, String(p.age), p.city?.trim() || null].filter(Boolean).join(", ");
}

export function buildMail(kind: MailKind, to: string, other: Person, site: string): Mail {
  const w = who(other);
  const link = `${site.replace(/\/$/, "")}/me`;
  const settings = `${site.replace(/\/$/, "")}/me/account#email`;
  const en = kind === "interest"
    ? { subject: `${w.split(",")[0]} sent you interest on PremSetu`,
        lines: [`${w} sent you interest.`, `Open PremSetu to see the profile and answer. If you both say yes, you will see each other's phone number.`] }
    : { subject: `You have a match on PremSetu`,
        lines: [`${w} and you both said yes.`, `You can now see each other's phone number on PremSetu. Please read our safety tips before you meet.`] };
  const hi = kind === "interest"
    ? [`${w} ने आपको रुचि भेजी है।`, `प्रोफ़ाइल देखने और जवाब देने के लिए PremSetu खोलें। आप दोनों हाँ कहें तो एक-दूसरे का फ़ोन नंबर दिखेगा।`]
    : [`${w} और आप, दोनों ने हाँ कहा है।`, `अब आप PremSetu पर एक-दूसरे का फ़ोन नंबर देख सकते हैं। मिलने से पहले हमारी सुरक्षा सलाह ज़रूर पढ़ें।`];
  const footEn = `You get this email because you have a PremSetu profile. To stop these emails: ${settings}`;
  const footHi = `यह ईमेल आपको इसलिए मिला क्योंकि PremSetu पर आपकी प्रोफ़ाइल है। ये ईमेल बंद करने के लिए: ${settings}`;

  const text = [...en.lines, link, "", ...hi, "", "—", footEn, footHi].join("\n");
  const p = (s: string, style = "") => `<p style="margin:0 0 12px;${style}">${esc(s)}</p>`;
  const html = `<!doctype html><html><body style="margin:0;background:#fbf8f6;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#1f1a1c">
<div style="max-width:520px;margin:0 auto;padding:24px">
<p style="margin:0 0 20px;font-weight:700;color:#9b2d40">PremSetu</p>
${en.lines.map((l) => p(l)).join("\n")}
<p style="margin:20px 0 28px"><a href="${esc(link)}" style="background:#9b2d40;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:600">Open PremSetu</a></p>
<div lang="hi" style="line-height:1.7">${hi.map((l) => p(l)).join("\n")}</div>
<hr style="border:none;border-top:1px solid #e7dfdb;margin:20px 0">
${p(footEn, "font-size:13px;color:#5e5458")}
<div lang="hi">${p(footHi, "font-size:13px;color:#5e5458")}</div>
</div></body></html>`;
  return { to, subject: en.subject, text, html };
}

const shell = (body: string) => `<!doctype html><html><body style="margin:0;background:#fbf8f6;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#1f1a1c">
<div style="max-width:520px;margin:0 auto;padding:24px">
<p style="margin:0 0 20px;font-weight:700;color:#9b2d40">PremSetu</p>
${body}
</div></body></html>`;
const para = (s: string, style = "") => `<p style="margin:0 0 12px;${style}">${esc(s)}</p>`;
const button = (href: string, label: string) =>
  `<p style="margin:20px 0 28px"><a href="${esc(href)}" style="background:#9b2d40;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:600">${esc(label)}</a></p>`;

/** To the member, when their payment is confirmed (UPI after the team's check). Always sent: it is about their purchase. */
export function buildMemberMail(to: string, site: string): Mail {
  const link = `${site.replace(/\/$/, "")}/browse`;
  const en = ["Your PremSetu membership is now on.", "You can see full profiles and photos, send interest, and see the phone number of anyone you match with, until your plan ends."];
  const hi = ["आपकी PremSetu सदस्यता अब चालू है।", "अब आप पूरी प्रोफ़ाइल और फ़ोटो देख सकते हैं, रुचि भेज सकते हैं, और जिनसे मैच हो उनका फ़ोन नंबर देख सकते हैं, जब तक आपका प्लान चलता है।"];
  const text = [...en, link, "", ...hi].join("\n");
  const html = shell(`${en.map((l) => para(l)).join("\n")}
${button(link, "Browse profiles")}
<div lang="hi" style="line-height:1.7">${hi.map((l) => para(l)).join("\n")}</div>`);
  return { to, subject: "Your PremSetu membership is on", text, html };
}

/** To the team, when someone sends a UPI payment to check. First name and UTR only. */
export function buildUpiAlert(to: string, site: string, firstName: string, utr: string, rupeesText: string): Mail {
  const link = `${site.replace(/\/$/, "")}/admin#upi`;
  const first = firstName.trim().split(/\s+/)[0] ?? "";
  const lines = [`${first} says they paid ${rupeesText} by UPI.`, `UTR: ${utr}`, "Find it in the bank statement, then confirm or refuse it in Admin."];
  return { to, subject: `UPI payment to check: ${utr}`, text: [...lines, link].join("\n"), html: shell(`${lines.map((l) => para(l)).join("\n")}\n${button(link, "Open Admin")}`) };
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
  const text = [...en, link, "", ...hi, "", "—", ...foot].join("\n");
  const html = shell(`${en.map((l) => para(l)).join("\n")}
${button(link, "Answer now")}
<div lang="hi" style="line-height:1.7">${hi.map((l) => para(l)).join("\n")}</div>
<p style="margin:16px 0 0;font-size:12px;color:#6b5f63">${esc(footEn)}<br>${esc(footHi)}</p>`);
  return { to, subject, text, html };
}

/** Tells the team a Setu Sathi family asked to be called back. No phone number in the mail: it is in Admin. */
export function buildCallbackAlert(to: string, site: string, firstName: string, refText: string): Mail {
  const link = `${site.replace(/\/$/, "")}/admin#callbacks`;
  const first = firstName.trim().split(/\s+/)[0] ?? "";
  const lines = [`${first} (${refText}) asked us to call them back.`, "Their number is in Admin. Mark it done after the call."];
  return { to, subject: `Call back: ${refText}`, text: [...lines, link].join("\n"), html: shell(`${lines.map((l) => para(l)).join("\n")}\n${button(link, "Open Admin")}`) };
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
  const text = [...en, link, "", ...hi].join("\n");
  const html = shell(`${en.map((l) => para(l)).join("\n")}
${button(link, kind === "password" ? "Choose a new password" : "Write to us")}
<div lang="hi" style="line-height:1.7">${hi.map((l) => para(l)).join("\n")}</div>`);
  return { to, subject: kind === "password" ? "Your PremSetu password was changed" : "Your PremSetu account was deleted", text, html };
}

/** The "choose a new password" link (local mode; Supabase sends its own). Works once, for 1 hour. */
export function buildResetMail(to: string, link: string): Mail {
  const en = ["Someone (we hope you) asked to reset your PremSetu password.", "Open this link within 1 hour to choose a new one. It works once.", "If it wasn't you, ignore this email: your password stays the same."];
  const hi = ["किसी ने (उम्मीद है आपने) PremSetu का पासवर्ड बदलने को कहा है।", "नया पासवर्ड चुनने के लिए यह लिंक 1 घंटे के अंदर खोलें। यह एक ही बार चलता है।", "अगर यह आप नहीं थे, तो इस ईमेल को अनदेखा करें: आपका पासवर्ड नहीं बदलेगा।"];
  const text = [...en, link, "", ...hi].join("\n");
  const html = shell(`${en.map((l) => para(l)).join("\n")}
${button(link, "Choose a new password")}
<div lang="hi" style="line-height:1.7">${hi.map((l) => para(l)).join("\n")}</div>`);
  return { to, subject: "Reset your PremSetu password", text, html };
}

/** Sent when someone signs up with an email that already has an account, so the page never says so. */
export function buildExistingAccountMail(to: string, site: string): Mail {
  const root = site.replace(/\/$/, "");
  const login = `${root}/login`;
  const forgot = `${root}/forgot`;
  const en = ["Someone (we hope you) tried to register on PremSetu with this email.", "You already have an account, so nothing new was made. Log in, or choose a new password if you forgot it.", "If it wasn't you, ignore this email: your account is safe."];
  const hi = ["किसी ने (उम्मीद है आपने) इस ईमेल से PremSetu पर रजिस्टर करने की कोशिश की।", "आपका खाता पहले से है, इसलिए कोई नया खाता नहीं बना। लॉग इन करें, या पासवर्ड भूल गए हों तो नया चुनें।", "अगर यह आप नहीं थे, तो इस ईमेल को अनदेखा करें: आपका खाता सुरक्षित है।"];
  const text = [...en, login, forgot, "", ...hi].join("\n");
  const html = shell(`${en.map((l) => para(l)).join("\n")}
${button(login, "Log in")}
<p style="margin:0 0 16px"><a href="${esc(forgot)}" style="color:#9b2d40">Forgot your password?</a></p>
<div lang="hi" style="line-height:1.7">${hi.map((l) => para(l)).join("\n")}</div>`);
  return { to, subject: "You already have a PremSetu account", text, html };
}
