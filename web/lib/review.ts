// Why the team can send a profile back, and where on the edit page each thing is fixed.
// The list is repeated in migration 20261231000022 (the database accepts only these).
export const REVIEW_REASONS = ["photo_face", "photo_alone", "contact", "about", "name", "details"] as const;
export type ReviewReason = (typeof REVIEW_REASONS)[number];
export type ReviewReply = { reasons: ReviewReason[]; message: string | null; at: string };

/** The part of /me/edit to open for each reason. */
export const REASON_AT: Record<ReviewReason, string> = {
  photo_face: "photo-h", photo_alone: "photo-h", contact: "about", about: "about", name: "fullName", details: "details",
};

/** What the team reads next to each box in Admin. */
export const REASON_ADMIN: Record<ReviewReason, string> = {
  photo_face: "Photo: face not clear", photo_alone: "Photo: other people in it", contact: "Phone, email or social name in the words",
  about: "About is too short or unclear", name: "Name looks wrong", details: "Some details do not match",
};
