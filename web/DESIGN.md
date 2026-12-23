# PremSetu design direction (Dec 19, 2026)

Karmveer's feedback: the site got worse. The purple feels like a tech or dating app, there is too much
text, and nothing feels Indian or festive. He wants it gentle, a little festive, and something you look at
rather than read.

## What the references do (looked at Dec 19)
- **Shaadi.com:** one warm, full-width hero picture, a single headline, and the search right inside the hero
  ("I'm looking for a … aged … to … of religion …"). Almost nothing else above the fold.
- **Jeevansathi:** hero picture with one line and one button, then two icon tiles with a two-line caption each.
- **WedMeGood:** festive marigold and pink, big photos, everything is a picture with a short label. No paragraphs.
- Common thread: pictures carry the mood, words are labels, the first action sits in the hero.

## Direction
1. **Palette: gentle festive.** Ivory paper (#FFF9F1), sandalwood panels (#F6E8D6), maroon kumkum for actions
   (#9B2D40), soft rose washes (#F9E6E3), marigold for decoration (#E3A23A), leaf green for "good" (#2F6B4A),
   gold hairlines (#D8B57A). Warm cocoa ink (#2E1E1A). No purple outside the logo.
2. **Festive, not loud:** a marigold-and-mango-leaf toran drawn in SVG across the hero and page tops, small
   rangoli and diya marks as section dividers, arch frames for portraits. Motifs are drawn by us (no licence risk)
   and stay soft (low contrast, thin lines).
3. **Show, don't tell:** every section is a picture or icon with a 1 to 4 word label. Paragraphs go. Headlines
   stay to one line where possible.
4. **The first action sits in the hero:** "Looking for a bride/groom, age, religion, Search" as one bar.
5. **One idea per section, and show the product:** home goes hero+search, one maroon ribbon of promises, an example
   rishta you can play, a real biodata, kundali, closing call. The five illustrated steps and the questions families ask
   are on How it works; prices are on Membership. (Dec 23)
6. **Photos:** free-licence photo sites (Pexels, Pixabay, Wikimedia Commons) are blocked from the build machine,
   so scenes are drawn as illustrations. Sample members stay illustrated, never real faces.
7. **Pictures (Dec 22):** one drawn world across the site: a garlanded bridge over a river, two families, dawn in the
   light theme and moonlit evening in the dark one. Big scene on Home and beside the log in form; a small round picture
   (`<Mark>`) for each page, empty screen and email. Drawn in code by `scripts/art/`, fictional people of every community.
   Never one community's symbol where all are meant (bangles, lamps and marigolds yes; a kalash or cross no).
8. **Restraint (Dec 23):** the garland hangs only where something is being celebrated (front page, match, biodata, Guna
   report). Headings in one face, people's own words in another, everything else plain. Nothing useful sits behind a tap.
   Nothing "coming soon" is shown or sold. The page ends in one dark band (`SiteFooter`).
