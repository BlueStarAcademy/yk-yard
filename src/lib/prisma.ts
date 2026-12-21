import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/src/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaSchema?: string;
};

const PRISMA_SCHEMA_STAMP = "yk-base-layout-idle-v3-utc";

function utcUrl(url: string) {
  if (url.includes("timezone%3DUTC") || url.includes("timezone=UTC")) return url;
  return `${url}${url.includes("?") ? "&" : "?"}options=-c%20timezone%3DUTC`;
}

function createPrisma() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  const adapter = new PrismaPg({ connectionString: utcUrl(url) });
  return new PrismaClient({ adapter });
}

export const prisma =
  globalForPrisma.prisma && globalForPrisma.prismaSchema === PRISMA_SCHEMA_STAMP
    ? globalForPrisma.prisma
    : createPrisma();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaSchema = PRISMA_SCHEMA_STAMP;
}
