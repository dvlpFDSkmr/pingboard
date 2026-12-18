import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";
import bcrypt from "bcryptjs";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is not configured in .env");

const url = new URL(databaseUrl);
const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: Number(url.port) || 3306,
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.slice(1),
  connectionLimit: 5,
  allowPublicKeyRetrieval: true,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = "demo@pingboard.dev";
  const password = "PingBoard123!";
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: { name: "PingBoard Demo", passwordHash, active: true },
    create: {
      name: "PingBoard Demo",
      email,
      passwordHash,
      role: "USER",
    },
  });

  const samples = [
    { name: "Google", url: "https://www.google.com", intervalMin: 5, active: true, outcomes: [true, true, true, true, true, true, true, true] },
    { name: "GitHub", url: "https://github.com", intervalMin: 5, active: true, outcomes: [true, true, true, true, true, true, true, true] },
    { name: "Wikipedia", url: "https://www.wikipedia.org", intervalMin: 10, active: true, outcomes: [true, true, false, true, true, true, true, true] },
    { name: "Example API", url: "https://jsonplaceholder.typicode.com", intervalMin: 15, active: true, outcomes: [true, true, true, false, false, false, false, false] },
    { name: "Paused staging site", url: "https://example.com", intervalMin: 30, active: false, outcomes: [true, true, true, true] },
  ];

  for (const sample of samples) {
    const monitor = await prisma.monitor.upsert({
      where: { userId_url: { userId: user.id, url: sample.url } },
      update: { name: sample.name, intervalMin: sample.intervalMin, active: sample.active },
      create: {
        name: sample.name,
        url: sample.url,
        intervalMin: sample.intervalMin,
        active: sample.active,
        userId: user.id,
      },
    });

    // Add realistic demo history only once, so rerunning the seed won't duplicate it.
    const existingChecks = await prisma.check.count({ where: { monitorId: monitor.id } });
    if (existingChecks === 0) {
      const now = Date.now();
      const checks = sample.outcomes.map((ok, index) => ({
        monitorId: monitor.id,
        ok,
        statusCode: ok ? 200 : 503,
        responseMs: ok ? 110 + ((index * 47) % 230) : 5000 + index * 120,
        error: ok ? null : "HTTP 503 — Service Unavailable",
        createdAt: new Date(now - (sample.outcomes.length - index) * 5 * 60_000),
      }));
      await prisma.check.createMany({ data: checks });
    }
  }

  console.log("\nPingBoard demo data is ready.");
  console.log(`Login email: ${email}`);
  console.log(`Password:    ${password}`);
  console.log("Created 5 sample monitors with demo check history.\n");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
