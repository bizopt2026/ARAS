import { execSync } from "node:child_process";

// 단위 테스트 전용 DB(prisma/test.db)를 스키마로 만들고 시드한다.
export default function setup() {
  const env = { ...process.env, DATABASE_URL: "file:./test.db" };
  execSync("npx prisma db push --force-reset --skip-generate", { env, stdio: "ignore" });
  execSync("npx tsx prisma/seed.ts", { env, stdio: "ignore" });
}
