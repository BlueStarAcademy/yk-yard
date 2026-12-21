# YK BASE

YK건기 홍보를 중심에 둔 한손 기지 타이쿤입니다. 플레이어는 YK건기 브랜드 장비로 기지를 키웁니다.

## 로컬 실행

```bash
npm install
npx prisma db push
npm run dev
```

브라우저에서 http://localhost:3001 로 접속합니다.

로컬 `.env` 예시:

```env
DATABASE_URL="postgresql://USER:PASSWORD@127.0.0.1:5432/DB?schema=yk_base"
AUTH_SECRET="replace-with-long-random-string"
AUTH_URL="http://localhost:3001"
```

운영 배포에서는 전용 PostgreSQL 데이터베이스를 사용하세요.

## 플레이

- 시작 마당의 얀마 굴착기가 자리를 비운 동안에도 흙을 모읍니다. 더미나 덤프를 탭해 수거합니다.
- 창고가 가득 차면 추가 생산만 멈추고, 이미 가진 자재는 사라지지 않습니다.
- 빈 기초를 탭해 건물을 하나씩 올립니다. 조건이 되면 **새 구역 개방** CTA로 정비 마당 → 브랜드 마당 → 외곽을 직접 엽니다(자동 해금 없음). 상세 규칙은 `art/EXPANSION.md`.
- 한 손가락으로 기지를 밀고, 두 손가락 또는 마우스 휠로 확대·축소합니다.
- 현장 출동은 금색 타이밍 구간을 맞히는 굴착입니다. 장비 레벨이 오르면 구간이 넓어지고 수율이 좋아집니다.
- 일일 숙제, 미접속 페널티 없음

YK건기 소개: https://www.sunnyyk.co.kr/
