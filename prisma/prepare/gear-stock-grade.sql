-- `prisma db push`는 고유 제약을 추가할 때 --accept-data-loss 없이는 멈춘다.
-- 기존 (yardId, gearId) 고유 제약 때문에 (yardId, gearId, grade) 중복은 생길 수 없으므로
-- 인덱스를 먼저 만들어 두면 db push가 경고 없이 진행된다. 여러 번 실행해도 안전하다.
DO $$
BEGIN
  IF to_regclass('yk_base."GearStock"') IS NOT NULL THEN
    ALTER TABLE yk_base."GearStock" ADD COLUMN IF NOT EXISTS "grade" TEXT NOT NULL DEFAULT 'normal';
    CREATE UNIQUE INDEX IF NOT EXISTS "GearStock_yardId_gearId_grade_key"
      ON yk_base."GearStock" ("yardId", "gearId", "grade");
  END IF;
END $$;
