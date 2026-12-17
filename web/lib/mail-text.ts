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
<p style="margin:0 0 20px;font-weight:700;color:#b0164f">PremSetu</p>
${en.lines.map((l) => p(l)).join("\n")}
<p style="margin:20px 0 28px"><a href="${esc(link)}" style="background:#b0164f;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:600">Open PremSetu</a></p>
<div lang="hi" style="line-height:1.7">${hi.map((l) => p(l)).join("\n")}</div>
<hr style="border:none;border-top:1px solid #e7dfdb;margin:20px 0">
${p(footEn, "font-size:13px;color:#5e5458")}
<div lang="hi">${p(footHi, "font-size:13px;color:#5e5458")}</div>
</div></body></html>`;
  return { to, subject: en.subject, text, html };
}
