# 기지 필드·건물·조형물 COC급 비주얼 준비

이 문서는 **다음 구현이 바로 따라갈 준비 패키지**다. 라이브 기지를 미완성 아트로 바꾸지 않았고, `public/`에도 실패 합성물을 넣지 않았다.

기준 커밋: `64a8437` (`main`). 라이브 기지는 `/yard` → `YardClient` → `YardCanvas` 3D다.

품질 기준:
- Clash of Clans처럼 아이소메트릭에서 읽히는 실루엣, 재질, 그림자, 소품 밀도
- 이 저장소의 고퀄 기준 아트: `public/images/play/keyart.png`, `public/images/cast/*.png`, `public/images/play/plan/*.jpg`, `public/images/play/expo/*.jpg`
- `art/CONCEPT.md` 룩데브: 건물 실루엣 구분, 얀마로 읽히는 굴착기, YK 표지, 기본 회색 큐브 없음
- 사용자가 반복 거절한 것: 저품질, 과도한 원형, 클립아트, SVG-only, 캐릭터와 안 맞는 아트

바꾸지 말 것:
- 장비 도감 4등급 이미지 (`public/images/gear/**`)
- 미니게임 규칙, 방어 슬롯 수, 이벤트 QR/운영 흐름
- `art/world/**` 실패 합성물을 `public/`으로 복사

---

## 1. 지금 기지가 실제로 그리는 것

### 라이브 경로
- 페이지: `app/yard/page.tsx` (로그인 필수, 미로그인 `/login`)
- 셸: `src/components/YardClient.tsx` → `YardCanvas`
- 렌더러: `src/game/yard/YardCanvas.tsx` + `@react-three/fiber` Canvas
- 카메라: `src/game/yard/YardCamera.tsx` (아이소 `ISO = (1, 1.18, 1)`, 휠/핀치 줌, 드래그 팬)
- 월드: `src/game/models/World.tsx`
- 건물: `src/game/models/Buildings.tsx` 절차 메시 (`OfficeBuilding` 등)
- 장비: `CuteMachine` → `TrialMachine` → `public/models/free-trial/cute-*.glb`
- 트럭: `src/game/models/Props.tsx`의 박스 `DumpTruck`
- 더미/철근/부품: `DirtPile`, `SteelRack`, `SalvageCrates` 원기둥·원뿔·박스

로컬 `http://localhost:3001/yard`에서 확인한 화면:
- 단색 초록 잔디 + 단색 황토 마당
- 사무소·창고는 낮은 상자 건물, 깃발 2개, `^ ^` 업그레이드 표시
- 얀마 굴착기는 free-trial GLB로 마당을 돌아다님 (장비만 상대적으로 읽힘)
- 덤프트럭은 작은 노란 상자
- 잠긴 구역은 울타리·원뿔 나무·반투명 구체
- 배경은 단색 하늘 + 상자 도시 + 원뿔 언덕 + 파란 물 평면
- 수거 배지, 건물 클릭 시트, 줌/팬, 구역 탭은 동작함

### 쓰지 않는 2D 경로
`src/game/yard/YardStage2D.tsx`는 파일만 있고 **어디에서도 import하지 않는다.**
이 컴포넌트가 쓰는 그림:
- 배경 `public/images/play/yard.png` (900×1400, 하늘/잔디/흙의 납작한 그라데이션)
- 건물 `office.png` `warehouse.png` `workshop.png` `hangar.png` (저폴리 GLB 렌더, 마젠타 키 전제)
- 트럭 `truck.png` (네모 얼굴 밴)

`public/images/play/office.png`는 방어 화면 `DefenseClient`에서도 쓴다. 도감이 아니므로 기지 작업과 분리하되, 방어 UI를 건드리지 말 것.

---

## 2. COC 대비 품질 공백

| 항목 | 현재 라이브 | COC급에 필요한 것 |
|---|---|---|
| 지형 레이어 | 단색 plane, office Lv3에만 포장색 | 잔디 결, 다져진 흙, 콘크리트 패드, 가장자리 블렌드, 구역별 바닥 |
| 도로 | 얇은 단색 띠 | 기지 안 진입로, 구역 연결 도로, 가장자리 연석 |
| 성벽/울타리 | 잠긴 구역만 단순 기둥+봉 | 열린 마당 경계, 게이트, 코너 기둥, 그림자 |
| 건물 실루엣 | 상자+얇은 지붕. 4동이 멀리서 비슷함 | 사무소/창고/정비동/격납고가 한눈에 구분. 층·차양·간판·설비 |
| 건물 성장 | `visualTier` 1/2/3에 상자만 덧댐 | 레벨이 오르면 실루엣·재질·소품이 같이 커짐 |
| 그림자 | ContactShadows + directional. 건물이 납작 | 건물 밑 접지 그림자, 처마 그림자, 장비 트랙 그림자 |
| 자원 건물 | 원뿔 흙더미, 원기둥 철근, 상자 상자 | 흙/골재 더미 결, 야적 랙, 부품 상자, 적재량에 따른 형태 |
| 조형물 | 라바콘 2, 바리케이드 1, 가로등 4, 원뿔 나무 | 바위, 덤불, 꽃, 케이블 릴, 팔레트, 드럼통, YK 입간판, 깃발 군 |
| 배경 | 상자 6개 도시, 원뿔 언덕 | 키아트급 나무 군락·공사 현장 스카이라인·구름. 줌아웃해도 납작하지 않음 |
| 장비 | free-trial GLB는 기지에서 가장 나음 | 유지. 트럭만 품질이 뒤처짐 |
| 2D 배경 후보 | `yard.png`는 필드가 비어 있음 | 라이브 3D를 이 그림으로 되돌리면 퇴보 |

추가 관찰:
- `ToonMat`는 툰 셰이더가 아니라 `meshStandardMaterial` 단색이다.
- 건물 GLB `public/models/{office,warehouse,workshop,hangar}.glb`는 있고 `GlbBuildingGate`도 있으나 **YardCanvas가 호출하지 않는다.** 메시 수 office 12 / warehouse 12 / workshop 10 / hangar 7, 텍스처 0. 지금 2D 스프라이트와 같은 저폴리라 COC급이 아니다.
- `public/models/free-trial/cute-dump-truck.glb`는 free-trial 미리보기에만 쓰인다. 디퓨즈 맵에 빨간 얼룩이 있어 라이브 트럭으로 바로 넣으면 안 된다.
- `Flower`, `Cloud`는 `Props.tsx`에 있으나 `YardWorld`가 배치하지 않는다.

---

## 3. 저장소 아트 인벤토리

### 재사용 가능 (품질은 기준에 가깝거나, 이미 라이브)
- `public/models/free-trial/cute-yanmar-excavator.glb` 외 브랜드 7종: **이미 라이브 기지 장비**
- `public/images/cast/*.png`: 고퀄 캐스트. 초상/카드용. 아이소 필드 스프라이트로 바로 깔기엔 배경·시점이 다름
- `public/images/play/{yanmar,johndeere,manitou,wirtgen,voegle,gehl,hamm,kleemann}.png`: 고퀄 장비. 검정 배경
- `public/images/play/keyart.png`: 스타일 바이블. 하늘·나무·흙·장비 밀도
- `public/images/play/plan/jpg-0.jpg`~`jpg-6.jpg`, `*-play.jpg`: 미니게임 목업. 현장 밀도 참고
- `public/images/play/expo/play-bg.jpg`, `main-bg.jpg`: 현장 배경 참고
- `public/images/play/plan/scoop-truck.png`, `scoop-excavator.png`: 덤프·굴착 참고. 해상도 작음
- `public/images/play/plan/farm-gate.png`, `farm-rock.png`, `farm-hay*.png`: 소품 참고. 미니게임 크롭
- `src/game/models/Props.tsx` 절차 소품: 실루엣 초안. 최종 룩은 아님

### 품질이 COC급에 못 미침
- `public/images/play/yard.png`, `art/world/yard-render.png`: 빈 그라데이션 필드
- `public/images/play/{office,warehouse,workshop,hangar,truck,van}.png`
- `art/world/sprite-*.png`: 위 건물/트럭과 동일 계열
- `public/models/{office,warehouse,workshop,hangar}.glb`: 텍스처 없는 저폴리
- `public/images/play/defense.png`, `scoop.png`, `farm.png`, `puzzle.png`: 단색/단순 도형
- 라이브 `Buildings.tsx` / `World.tsx` / 박스 `DumpTruck`

### 쓰면 안 되는 실패작 (`public/` 복사 금지)
- `art/world/rebuild-*.png`, `rebuild-mask*.png`, `yard-draft.png`, `art/world/yard.png`, `scoop.png`
- 키아트 UI·캐릭터를 대충 지운 타일, 초록 블록 잔디, 구멍 난 합성
- `art/world/crops/**`, `art/props/**` 추출물은 참고 크롭. 필드 타일로 쓰기엔 잘림·헤일로가 있음

### “완성 고퀄인데 안 쓰는 기지 세트”는 없음
고퀄 장비·키아트·미니게임 배경은 있다. **아이소 기지 필드, COC급 건물 4동, 장식 소품 세트는 없다.** 그래서 기존 파일을 라이브에 갈아끼우면 안 된다.

---

## 4. 만들거나 다시 뽑을 에셋 (목표 파일명)

모두 `public/` 아래. 아직 만들지 말 것. 구현 단계에서 파일이 실제로 존재하는지 확인한 뒤에만 연결.

### 지형 텍스처 (심리스, 최소 1024)
- `public/images/yard/terrain-grass.png`
- `public/images/yard/terrain-grass-dark.png`
- `public/images/yard/terrain-dirt.png`
- `public/images/yard/terrain-dirt-packed.png`
- `public/images/yard/terrain-concrete.png`
- `public/images/yard/terrain-pave.png`
- `public/images/yard/terrain-gravel.png`
- `public/images/yard/decal-road.png` (투명 가장자리)
- `public/images/yard/decal-yard-edge.png`

### 배경
- `public/images/yard/sky-gradient.png` 또는 씬 배경색 유지 + 
- `public/images/yard/horizon-trees.png` (투명)
- `public/images/yard/horizon-site.png` (크레인·건물, 투명)
- `public/images/yard/cloud-a.png`, `cloud-b.png`

### 건물 (3D 유지. GLB + 가능하면 컬러/노멀. 아이소에서 실루엣이 달라야 함)
레벨 티어 `visualTier` = 1 (`Lv1`), 2 (`Lv2-3`), 3 (`Lv4+`):
- `public/models/yard/office-t1.glb`, `office-t2.glb`, `office-t3.glb`
- `public/models/yard/warehouse-t1.glb`, `warehouse-t2.glb`, `warehouse-t3.glb`
- `public/models/yard/workshop-t1.glb`, `workshop-t2.glb`, `workshop-t3.glb`
- `public/models/yard/hangar-t1.glb`, `hangar-t2.glb`, `hangar-t3.glb`
- `public/models/yard/empty-lot.glb`
- `public/models/yard/scaffolding.glb`

2D 스프라이트로 갈 경우에만 (라이브 전환 전 카메라·줌과 맞는지 확인):
- `public/images/yard/office-t1.png` … 동일 티어 규칙, 투명 배경, 발밑 그림자 포함 또는 별도 `shadow-*.png`

### 자원·하역
- `public/models/yard/dirt-pile.glb` (fill에 따라 scale 가능한 단일 메시 그룹)
- `public/models/yard/gravel-pile.glb`
- `public/models/yard/steel-rack.glb`
- `public/models/yard/salvage-crates.glb`
- `public/models/yard/dump-truck.glb` (노란 덤프, 키아트/scoop-truck 방향. 현재 cute-dump-truck 얼룩 맵은 폐기 후 재작업)

### 조형·경계
- `public/models/yard/fence-post.glb`, `fence-span.glb`, `gate.glb`
- `public/models/yard/wall-span.glb`, `wall-corner.glb` (열린 마당용, 방어 슬롯 수와 무관)
- `public/models/yard/tree-a.glb`, `tree-b.glb`, `bush.glb`, `rock-a.glb`, `rock-b.glb`
- `public/models/yard/cone.glb`, `barrier.glb`, `lamp.glb`, `pallet.glb`, `drum.glb`, `cable-reel.glb`
- `public/models/yard/sign-yk.glb`, `flag.glb`

배치 좌표는 `src/lib/layout.ts`의 `LOTS`, `*_PAD`, `REGION_META.bounds`를 유지한다. 소품은 보행 `walkable` 반경을 막지 않게 `YardCanvas` `BLOCKS`를 확인한 뒤 추가.

---

## 5. 코드 터치 포인트와 유지할 동작

### 구현 때 만질 곳
1. `src/game/models/World.tsx` — 지형 텍스처, 도로, 배경, 소품 밀도
2. `src/game/models/Buildings.tsx` — 티어별 고퀄 메시/GLB. `visualTier(level)` 유지
3. `src/game/models/Props.tsx` — 더미, 트럭, 울타리, 나무, 빈 기초, 비계
4. `src/game/yard/YardCanvas.tsx` — 필요 시 GLB 로더 연결. 클릭/수거/업그레이드 마크 유지
5. `src/game/look/palette.ts`, `ToonMat.tsx` — 텍스처 머티리얼이 필요하면 여기부터
6. 선택: `src/game/models/glb/GlbMachine.tsx`의 `GlbBuildingGate` — **새 고퀄 GLB가 준비된 뒤에만** 연결. 현재 `public/models/*.glb` 건물은 연결 금지

### 유지해야 하는 동작
- 로그인 후에만 `/yard`
- 휠·핀치 줌아웃, 드래그 팬 (`YardCamera`, `cameraLimits`)
- 건물·장비·더미·트럭 클릭 → `onSelect`
- 수거 배지 클릭 → `onHarvest` (`dirt|truck|gravel|steel|salvage`)
- 업그레이드 `^ ^` 마크와 `upgradeReady`
- 빈 기초 / 다음 건설 하이라이트 / 비계
- 구역 잠금·해금 가능 강조·개방 시네마틱 (`cameraCue`)
- 얀마 순찰 + 보유 브랜드 보행, 드래그 중 클릭 억제 (`draggedRef`)
- 하단 미션/장비/상점/현장/방어/랭킹, 가이드 오버레이

### 건드리지 말 것
- `YardClient`의 경제·미션·상점 API
- `public/images/gear/**`
- 미니게임 `plan` 규칙 및 아트 파이프라인 (참고만)
- 방어 슬롯, QR, 운영 플로우
- 라이브를 `YardStage2D` + `yard.png`로 되돌리기

---

## 6. 권장 구현 순서

1. 지형 텍스처 5~8장을 먼저 깔고, 줌아웃에서 단색이 사라지는지 확인
2. 사무소 t1/t2/t3만 올려 실루엣·그림자·클릭을 검증
3. 창고·정비동·격납고를 같은 파이프라인으로
4. 덤프트럭·더미·철근·부품
5. 울타리/게이트/나무/바위/현장 소품
6. 호라이즌·구름
7. 마지막에 기존 저퀄 `public/models/*building*.glb`와 2D 건물 스프라이트 교체 여부 결정. 방어 화면 `office.png`는 별도 패스

합격 기준:
- 기본 카메라에서 사무소/창고가 상자 두 개로 안 보임
- 줌아웃해도 잔디·흙이 단색 판이 아님
- 장비가 필드보다 혼자 고퀄로 떠 보이지 않음
- 수거·클릭·줌·팬·업그레이드 마크가 이전과 같음

---

## 7. 이번 준비에서 추가한 파일

- `art/yard-coc-upgrade/PREP.md` (이 문서)
- `art/yard-coc-upgrade/inventory.json`
- `art/yard-coc-upgrade/asset-targets.json`
- `src/game/yard/yardVisualPrep.ts` (라이브에서 import하지 않음)

라이브 `YardCanvas` / `World` / `Buildings`는 변경하지 않았다.
