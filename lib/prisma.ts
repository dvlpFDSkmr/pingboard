import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";

// making stuff singelton, not new connection everytime on NextJS HMR
const globalPrisma = globalThis as unknown as { prisma?: PrismaClient };

function makeClient() {
  const url = new URL(process.env.DATABASE_URL!); // url form env, ! :: promise
  const adapter = new PrismaMariaDb({
    // adapter :: driver to talk to mysql
    host: url.hostname,
    port: Number(url.port) || 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    connectionLimit: 5,
    allowPublicKeyRetrieval: true,
  });
  // returns an object we use everywhere, prisma.monitor.findMany()
  return new PrismaClient({ adapter });
}

export const prisma = globalPrisma.prisma ?? makeClient();

if (process.env.NODE_ENV === "production") {
  globalPrisma.prisma = prisma;
}
