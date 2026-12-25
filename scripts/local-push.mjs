import { spawnSync } from "node:child_process";

function git(args) {
  const result = spawnSync("git", args, { encoding: "utf8" });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || result.stdout || "git 명령이 실패했습니다.\n");
    process.exit(result.status ?? 1);
  }
  return (result.stdout || "").trim();
}

const branch = git(["branch", "--show-current"]);
if (!branch) {
  console.error("현재 브랜치를 확인할 수 없습니다.");
  process.exit(1);
}

const dirty = git(["status", "--porcelain"]);
if (dirty) {
  console.error("커밋하지 않은 변경이 있습니다. 먼저 커밋한 뒤 다시 푸시하세요.");
  process.stderr.write(`${dirty}\n`);
  process.exit(1);
}

const push = spawnSync("git", ["push", "-u", "origin", "HEAD"], { stdio: "inherit" });
if (push.status !== 0) process.exit(push.status ?? 1);

if (branch === "main") {
  console.log("main 푸시가 끝났습니다. Railway가 이 커밋으로 배포합니다.");
} else {
  console.log(`${branch} 푸시가 끝났습니다. 운영 배포는 main에 올린 뒤에 시작됩니다.`);
}
