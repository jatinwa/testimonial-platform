import { PrismaClient } from "@prisma/client";

// Single shared Prisma client for the process — re-instantiating per request
// exhausts SQLite's connection handling under `node --watch` reloads.
export const prisma = new PrismaClient();
