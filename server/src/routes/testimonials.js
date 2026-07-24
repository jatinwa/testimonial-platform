import { Router } from "express";
import { prisma } from "../db.js";
import { upload } from "../upload.js";
import { validateSubmission, isJunkText, findDuplicate, isValidStatus, VALID_STATUSES } from "../validation.js";

export const router = Router();

// Express 4 doesn't forward rejected promises from async handlers to the
// error middleware on its own — wrap each one so a thrown/rejected error
// still reaches the client as JSON instead of hanging the request.
const asyncHandler = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// Fields safe to expose on public surfaces (wall + widget) — email is
// collected for the business owner's own records, never rendered publicly.
const PUBLIC_SELECT = {
  id: true,
  name: true,
  company: true,
  text: true,
  rating: true,
  photoUrl: true,
  createdAt: true,
};

// POST /api/testimonials — public submission
router.post("/testimonials", upload.single("photo"), asyncHandler(async (req, res) => {
  const { name, email, company, text, rating } = req.body;
  const fieldErrors = validateSubmission({ name, email, company, text, rating });
  if (Object.keys(fieldErrors).length > 0) {
    return res.status(400).json({ error: "invalid_fields", fieldErrors });
  }

  const trimmedText = text.trim();
  if (isJunkText(trimmedText)) {
    return res.status(400).json({ error: "junk_content", message: "That doesn't look like a real testimonial — please add a bit more detail." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const duplicate = await findDuplicate(prisma, { email: normalizedEmail, text: trimmedText });
  if (duplicate) {
    return res.status(409).json({ error: "duplicate_submission", message: "It looks like you've already submitted this testimonial." });
  }

  const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

  const testimonial = await prisma.testimonial.create({
    data: {
      name: name.trim(),
      email: normalizedEmail,
      company: company?.trim() || null,
      text: trimmedText,
      rating: Number(rating),
      photoUrl,
      status: "pending",
    },
  });

  res.status(201).json(testimonial);
}));

// GET /api/testimonials?status=pending|approved|rejected — dashboard listing (no auth, per brief)
router.get("/testimonials", asyncHandler(async (req, res) => {
  const { status } = req.query;
  if (status && !isValidStatus(status)) {
    return res.status(400).json({ error: "invalid_status", validStatuses: VALID_STATUSES });
  }

  const testimonials = await prisma.testimonial.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
  });

  res.json(testimonials);
}));

// PATCH /api/testimonials/:id — moderation action
router.patch("/testimonials/:id", async (req, res) => {
  const { status } = req.body;
  if (!isValidStatus(status)) {
    return res.status(400).json({ error: "invalid_status", validStatuses: VALID_STATUSES });
  }

  try {
    const updated = await prisma.testimonial.update({
      where: { id: req.params.id },
      data: { status },
    });
    res.json(updated);
  } catch {
    res.status(404).json({ error: "not_found" });
  }
});

// GET /api/wall?page=&limit= — public, approved-only, paginated
router.get("/wall", asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 9));

  const where = { status: "approved" };
  const [items, total] = await Promise.all([
    prisma.testimonial.findMany({
      where,
      select: PUBLIC_SELECT,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.testimonial.count({ where }),
  ]);

  res.json({ items, page, limit, total, hasMore: page * limit < total });
}));

// GET /api/widget/testimonials?limit= — CORS-open feed for the embeddable widget
router.get("/widget/testimonials", asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

  const items = await prisma.testimonial.findMany({
    where: { status: "approved" },
    select: PUBLIC_SELECT,
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  res.json({ items });
}));
