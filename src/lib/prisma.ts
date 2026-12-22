import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/src/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaSchema?: string;
};

const PRISMA_SCHEMA_STAMP = "yk-base-missions-v2-completedMissions";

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

function getPrisma() {
  if (globalForPrisma.prisma && globalForPrisma.prismaSchema === PRISMA_SCHEMA_STAMP) {
    return globalForPrisma.prisma;
  }
  const client = createPrisma();
  globalForPrisma.prisma = client;
  globalForPrisma.prismaSchema = PRISMA_SCHEMA_STAMP;
  return client;
}

/** Lazy client so `next build` can import API routes without DATABASE_URL. */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrisma();
    const value = Reflect.get(client as object, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
