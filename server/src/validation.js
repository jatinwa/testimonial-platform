const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_STATUSES = ["pending", "approved", "rejected"];

// Straightforward field validation for a testimonial submission.
// Returns a map of field -> error message; an empty object means the
// submission is well-formed (still subject to the junk/duplicate checks below).
export function validateSubmission({ name, email, company, text, rating }) {
  const errors = {};

  if (!name || !name.trim()) errors.name = "Name is required.";
  else if (name.trim().length > 100) errors.name = "Name is too long.";

  if (!email || !email.trim()) errors.email = "Email is required.";
  else if (!EMAIL_RE.test(email.trim())) errors.email = "Enter a valid email address.";

  if (company && company.trim().length > 100) errors.company = "Company name is too long.";

  if (!text || !text.trim()) errors.text = "Testimonial text is required.";
  else if (text.trim().length < 10) errors.text = "Please write at least 10 characters.";
  else if (text.trim().length > 2000) errors.text = "Testimonial is too long (max 2000 characters).";

  const ratingNum = Number(rating);
  if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    errors.rating = "Rating must be a whole number between 1 and 5.";
  }

  return errors;
}

// Lightweight spam/junk heuristic — not a moderation replacement, just a
// first filter so obviously bad submissions never reach the dashboard queue.
export function isJunkText(text) {
  const trimmed = text.trim();

  // Same character repeated 8+ times in a row ("aaaaaaaaaa...").
  if (/(.)\1{7,}/.test(trimmed)) return true;

  // No actual letters at all (e.g. just punctuation/emoji/numbers).
  if (!/[a-zA-Z]/.test(trimmed)) return true;

  // Fewer than 3 distinct words.
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  if (wordCount < 3) return true;

  return false;
}

function normalize(str) {
  return str.trim().toLowerCase().replace(/\s+/g, " ");
}

// A submission counts as a duplicate if the same email already submitted
// text that's identical (after normalization) regardless of its current
// moderation status — an identical resubmission adds no new signal.
export async function findDuplicate(prisma, { email, text }) {
  const candidates = await prisma.testimonial.findMany({
    where: { email: normalize(email) },
    select: { id: true, text: true },
  });
  const normalizedText = normalize(text);
  return candidates.find((c) => normalize(c.text) === normalizedText) ?? null;
}

export function isValidStatus(status) {
  return VALID_STATUSES.includes(status);
}

export { VALID_STATUSES };
