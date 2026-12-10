import { execSync } from "node:child_process";
import { existsSync, unlinkSync } from "node:fs";

// 단위 테스트 전용 DB(prisma/test.db)를 새로 만들고 시드한다. dev.db는 건드리지 않는다.
export default function setup() {
  const env = { ...process.env, DATABASE_URL: "file:./test.db" };
  for (const f of ["prisma/test.db", "prisma/test.db-journal"]) if (existsSync(f)) unlinkSync(f);
  execSync("npx prisma db push --skip-generate", { env, stdio: "ignore" });
  execSync("npx tsx prisma/seed.ts", { env, stdio: "ignore" });
}
