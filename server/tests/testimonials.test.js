import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";

describe("P0 acceptance flow: submit -> pending -> approve -> wall", () => {
  afterAll(() => prisma.$disconnect());

  it("submits a testimonial, sees it pending, approves it, then sees it on the wall", async () => {
    const submitRes = await request(app)
      .post("/api/testimonials")
      .field("name", "Jordan Rivera")
      .field("email", "jordan@example.com")
      .field("company", "Example Co")
      .field("text", "This tool saved our team hours every single week, no exaggeration.")
      .field("rating", "5");

    expect(submitRes.status).toBe(201);
    expect(submitRes.body.status).toBe("pending");
    const id = submitRes.body.id;

    const pendingRes = await request(app).get("/api/testimonials?status=pending");
    expect(pendingRes.status).toBe(200);
    expect(pendingRes.body.some((t) => t.id === id)).toBe(true);

    const wallBeforeApproval = await request(app).get("/api/wall?limit=50");
    expect(wallBeforeApproval.body.items.some((t) => t.id === id)).toBe(false);

    const approveRes = await request(app)
      .patch(`/api/testimonials/${id}`)
      .send({ status: "approved" });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.status).toBe("approved");

    const wallAfterApproval = await request(app).get("/api/wall?limit=50");
    const onWall = wallAfterApproval.body.items.find((t) => t.id === id);
    expect(onWall).toBeTruthy();
    expect(onWall.name).toBe("Jordan Rivera");
    // Email is private — must never be exposed on the public wall.
    expect(onWall.email).toBeUndefined();
  });

  it("never shows a rejected testimonial on the wall or widget feed", async () => {
    const submitRes = await request(app)
      .post("/api/testimonials")
      .field("name", "Casey Nguyen")
      .field("email", "casey@example.com")
      .field("text", "Honestly this did not work well for our workflow at all.")
      .field("rating", "2");
    const id = submitRes.body.id;

    await request(app).patch(`/api/testimonials/${id}`).send({ status: "rejected" });

    const wall = await request(app).get("/api/wall?limit=50");
    expect(wall.body.items.some((t) => t.id === id)).toBe(false);

    const widget = await request(app).get("/api/widget/testimonials?limit=50");
    expect(widget.body.items.some((t) => t.id === id)).toBe(false);
  });
});

describe("submission validation", () => {
  it("rejects missing required fields", async () => {
    const res = await request(app).post("/api/testimonials").field("name", "No Email");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("invalid_fields");
  });

  it("rejects an invalid rating", async () => {
    const res = await request(app)
      .post("/api/testimonials")
      .field("name", "Bad Rating")
      .field("email", "badrating@example.com")
      .field("text", "This is a normal length testimonial about the product.")
      .field("rating", "9");
    expect(res.status).toBe(400);
    expect(res.body.fieldErrors.rating).toBeTruthy();
  });

  it("rejects junk/spam text", async () => {
    const res = await request(app)
      .post("/api/testimonials")
      .field("name", "Spammer")
      .field("email", "spammer@example.com")
      .field("text", "aaaaaaaaaaaaaaaaaaaaaaaa")
      .field("rating", "5");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("junk_content");
  });

  it("rejects a duplicate submission (same email + same text)", async () => {
    const submitDup = () =>
      request(app)
        .post("/api/testimonials")
        .field("name", "Dup User")
        .field("email", "dup@example.com")
        .field("text", "This is a testimonial that I am about to submit twice in a row.")
        .field("rating", "4");

    const first = await submitDup();
    expect(first.status).toBe(201);

    const second = await submitDup();
    expect(second.status).toBe(409);
    expect(second.body.error).toBe("duplicate_submission");
  });
});
