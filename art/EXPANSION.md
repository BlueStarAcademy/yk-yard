# YK BASE 확장 구성 (구역 해금)

CoC식 확장 루프를 고정한다. **외형 메시/텍스처 퀄리티는 마지막 패스**에서 올린다.

## 루프

1. 플레이어가 사무소·핵심 건물을 키운다
2. 다음 구역이 **해금 가능(unlockable)** 상태가 된다 (자동으로 열리지 않음)
3. 명시적 연출: 배너 / 하단 시트 / **「새 구역 개방」** CTA
4. 카메라: 풀백 → 잠긴 구역 강조 → 개방 → 땅 드러남 → 다음 빈 기초로 팬
5. 그제야 해당 구역에 다음 건물을 올릴 수 있다
6. UI 진행 스트립으로 starter → workshop → hangar → gravelYard → steelYard → goldYard → diamondYard → outer 상태를 읽는다

## 구역 사다리

| 구역 | 이름 | 해금 조건 | 개방 비용 | 열리면 |
|------|------|-----------|-----------|--------|
| `starter` | 시작 마당 | 항상 개방 | 무료 | 사무소·흙 창고·굴착기·흙 |
| `workshop` | 정비 마당 | 사무소 건설 + 사무소 Lv≥2 | 흙 15 | 정비동 기초·골재 |
| `hangar` | 브랜드 마당 | 정비동 건설 | 흙 14 · 골재 8 | 격납고 기초·철근 |
| `gravelYard` | 골재 마당 | 브랜드 마당 개방 + 사무소 Lv≥3 | 흙 16 · 골재 10 | 골재 창고 기초 |
| `steelYard` | 철근 마당 | 골재 마당 개방 + 사무소 Lv≥4 | 흙 16 · 골재 10 · 철근 8 | 철근 창고 기초 |
| `goldYard` | 골드 마당 | 철근 마당 개방 + 사무소 Lv≥5 | 흙 20 · 골재 12 · 철근 8 | 골드 생산소 기초 |
| `diamondYard` | 다이아 마당 | 골드 마당 개방 + 사무소 Lv≥6 | 흙 24 · 골재 14 · 철근 10 | 다이아 생산소 기초 |
| `outer` | 외곽 부지 | 격납고 건설 + 사무소 Lv≥5 | 흙 18 · 골재 14 · 철근 12 | 브랜드 전시·YK갤러리 Cafe |

비용은 “부지 정리” 정도의 **의미 있는 한 방**이지, 미접속 손해·시간 압박(FOMO)은 없다.

## 상태

- `open` — `unlockedRegions`에 포함. 건물·이동 가능
- `unlockable` — 조건 충족, 아직 미개방. CTA·강조 연출
- `locked` — 아직 먼 미래. 조건만 힌트로 표시

## 마이그레이션

- **기존 세이브** (`layoutMigrated` 이전 기지): 네 건물·전 구역을 이미 연 상태로 유지
- **신규 플레이어**: `starter`만 열고, 단계적 해금 연출을 탄다
- 이미 `unlockedRegions`에 있는 구역은 되돌리지 않는다 (묵시 해금 제거 후에도 보존)

## 코드 앵커

- 규칙: `src/lib/layout.ts` (`REGION_UNLOCK`, `regionStatus`, `eligibleUnlock`)
- 서버: `src/lib/yard-service.ts` (`unlockRegion`, `getYardState.regions`)
- API: `POST /api/yard/unlock-region`
- UI/연출: `src/components/YardClient.tsx`, `YardCamera`, `YardWorld`
