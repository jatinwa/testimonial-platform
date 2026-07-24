import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const samples = [
  {
    name: "Priya Sharma",
    email: "priya@northwind.io",
    company: "Northwind Studio",
    text: "We switched our onboarding flow over in an afternoon and support tickets dropped by half in the first week. Genuinely didn't expect it to be this painless.",
    rating: 5,
    status: "approved",
  },
  {
    name: "Marcus Lee",
    email: "marcus@fernbridge.com",
    company: "Fernbridge Co.",
    text: "Solid product, does what it says. The dashboard could use a bit more polish but the core experience is reliable.",
    rating: 4,
    status: "approved",
  },
  {
    name: "Aisha Khan",
    email: "aisha@lumenlabs.dev",
    company: "Lumen Labs",
    text: "Customer support answered every question within minutes and actually understood our use case. Rare these days.",
    rating: 5,
    status: "pending",
  },
  {
    name: "Dev Patel",
    email: "dev@ridgeworks.com",
    company: "Ridgeworks",
    text: "It's fine. Does the basics. Wish there were more integrations out of the box.",
    rating: 3,
    status: "pending",
  },
  {
    name: "Sam Okafor",
    email: "sam@brightloop.app",
    company: "Brightloop",
    text: "Not for us — too rigid for how our team works, and the pricing tier we needed felt steep for the feature set.",
    rating: 2,
    status: "rejected",
  },
];

async function main() {
  for (const data of samples) {
    await prisma.testimonial.create({ data });
  }
  console.log(`Seeded ${samples.length} testimonials.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
