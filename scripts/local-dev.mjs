import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { spawn } from "node:child_process";

if (!existsSync(".env")) {
  if (!existsSync(".env.example")) {
    console.error(".env.example이 없습니다.");
    process.exit(1);
  }
  copyFileSync(".env.example", ".env");
  console.error(".env를 .env.example에서 만들었습니다. DATABASE_URL과 AUTH_SECRET을 로컬 값으로 바꾼 뒤 다시 실행하세요.");
  process.exit(1);
}

const envText = readFileSync(".env", "utf8");
if (!/^DATABASE_URL=/m.test(envText) || /USER:PASSWORD/.test(envText)) {
  console.error(".env의 DATABASE_URL을 로컬 PostgreSQL 주소로 바꾸세요.");
  process.exit(1);
}
if (!/^AUTH_SECRET=/m.test(envText) || /replace-with-long-random-string/.test(envText)) {
  console.error(".env의 AUTH_SECRET을 로컬용 긴 문자열로 바꾸세요.");
  process.exit(1);
}

const child = spawn("npm", ["run", "dev"], {
  stdio: "inherit",
  shell: true,
});
child.on("exit", (code) => process.exit(code ?? 1));
