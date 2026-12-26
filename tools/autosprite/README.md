# PoketSoul 이동과 전투

> 이 문서는 초기 제작 기록입니다. 현재 공개판은 두 캐릭터의 3D 모델과 ActionMeshV2 모션을 실시간으로 재생합니다. [최신 기준과 검수 기록](../../docs/HANDOFF.md)을 먼저 확인하세요. 이 문서의 검수용 주소와 제작 명령은 [정리 전 작업 트리](https://github.com/dakrdong/PoketSoul/tree/d8e3696)를 기준으로 합니다.

[피카츄](../../index.html?hero=auto) · [거북왕](../../index.html?hero=blastoise) · [피카츄 검수](../../index.html?hero=auto&review=1&speed=0.25) · [거북왕 검수](../../index.html?hero=blastoise&review=1&speed=0.25)

기본 캐릭터는 피카츄입니다. H 또는 우측 상단 버튼으로 옵션을 열고 **연습**에서 캐릭터와 고도를 바꿉니다. WASD 또는 방향키로 이동하고 Shift로 가속합니다. 피카츄는 Space로 앞구르기를 합니다. 드래그로 카메라를 돌리고 숫자 5, 6, 7, 8로 −30°, 0°, +30°, +60°를 선택합니다. 숫자 4로 정면·측면·후면을 나란히 봅니다. 낮은 시점에서는 카메라가 땅 아래로 내려가지 않도록 높이를 제한합니다.

검수 화면에서 0.25배속과 1배속을 선택할 수 있습니다. 일시정지한 채 고도를 전환해 같은 순간을 비교할 수 있습니다. ‘시트 전체 반복’을 켜면 구르기 사이의 휴지 시간을 빼고 각 게임 시트의 모든 프레임을 순서대로 재생합니다.

## 피카츄

[기본 2D 모드](../../index.html?sprite=1)는 기존 게임 도트를 사용합니다. [AGY 시안](../../index.html?sprite=1&art=agy)에서 새 피카츄 동작은 agy가 [승인된 3면도](https://github.com/dakrdong/PoketSoul/blob/d8e3696/raw/pikachu/anime/idle-turnaround.png)를 참조해 각 장면을 그린 투명 스프라이트 시트로 제작합니다. 대기·걷기·달리기 원화는 [agy-frames](../../raw/pikachu/agy-frames/)에서 관리합니다. 좌우 반전 외에는 그림을 실시간 변형하지 않습니다. 도트 모드는 [5세대 일반색](https://www.spriters-resource.com/ds_dsi/pokemonblackwhite/asset/35120/) 중 캐릭터의 [13색](../../src/bw-palette.js)을 조명 적용 전에 사용합니다. 원본 게임의 프레임은 포함하지 않습니다.

### 기존 게임 도트 동작

[기존 도트 기준](classic-poses.json)의 옆걸음, 백스텝, 배리어, 방어 보행은 [픽셀 편집 도구](draw-classic.cjs)로 만들었습니다. 이 네 동작과 스크류 회전은 제작 방식이 다릅니다.

스크류 회전은 [AGY 내장 이미지 생성기 지시문](screw-prompt.txt)과 [생성 원본 및 출처](../../raw/pikachu/screw-native/)를 사용합니다. 12장 정후면 원화를 네 고도에서 공유합니다. 왼쪽은 좌우 반전입니다. 폐기한 실험용 draw-tumble.cjs 출력은 게임에 불러오지 않습니다.

저장소 루트에서 `node tools/autosprite/pack-screw.mjs`로 셀 크기, 기존 도트 팔레트와 몸통 중심을 맞춥니다. `node tools/autosprite/classic-poses.mjs check`로 원본과 생성물 해시, 팔레트, 여백, 면적과 정렬을 확인합니다. [게임 재생 조건](../../src/classic-motion.js)에서 오른쪽 0~11번과 왼쪽 12~23번을 사용합니다.

### AGY 원화 시안의 후면 동작 제작

[동작 명세](agy-motion.json)에 동작 이름과 단계별 포즈를 추가합니다. 기준은 3면도와 AGY 시안의 대기·걷기·달리기 첫 세 원화 시트입니다. 비교 전용 B·C와 이전 전투 시트는 제외합니다. AGY는 매 실행마다 같은 이미지를 참조합니다. 별도 모델 가중치는 만들지 않습니다.

1. 저장소 루트에서 `node tools/autosprite/agy-motion.mjs prompt 동작명`으로 참조 목록과 포즈를 확인합니다.
2. `node tools/autosprite/agy-motion.mjs generate 동작명`으로 새 시트를 제작합니다. 여러 이름을 공백으로 구분할 수 있습니다. 기존 파일은 덮어쓰지 않습니다. 중단된 작업은 `AGY_CONVERSATION`에 이전 AGY 대화 ID를 지정하고 미완성 동작만 요청합니다.
3. `node tools/autosprite/agy-motion.mjs check 동작명`으로 투명도, 8칸의 중앙·여백·접지선과 중복을 검사합니다. 방향, 귀·등 무늬·꼬리, 발의 순서와 루프 연결은 원화와 함께 육안으로 확인합니다.
4. `node tools/autosprite/agy-motion.mjs record 동작명`으로 원화와 결과 해시를 남깁니다. 이후 `check`는 기록과도 대조합니다. 새 동작은 [시트 목록](../../src/agy-sheets.js)과 [재생 조건](../../src/anime-gait.js)에 연결하고 `node tools/build.mjs`로 실행 페이지에 반영합니다.

피카츄의 기본 대기·이동·앞구르기는 모든 각도에서 [실시간 3D 도트 렌더링](../../docs/TRIPO_ROKOKO.md)을 사용합니다. 시트 검수와 모델 로드 실패 시에는 기존 시트를 사용합니다. 공격과 충전에는 계속 아래 시트가 쓰입니다.

사용자가 지정한 `C:\ComfyUI\input\pikachu_ref_S.png`, `pikachu_ref_E.png`, `pikachu_ref_N.png`를 각각 정면, 오른쪽, 후면으로 등록했습니다. [생성 기록](manifest.json)에 원화별 SHA-256, 작업별 매개변수, 작업 ID와 방향별 시트 ID가 있습니다. [AutoSprite MCP 설정](https://www.autosprite.io/mcp)으로 OAuth 로그인한 뒤 `get_account`로 연결을 확인했습니다. 로컬 원화에는 `request_upload_url`, `upload_character`, `save_pose`, `set_reference_view`를 사용했습니다.

`generate_isometric_pack`으로 대기와 이동을 한 번씩, 구르기를 두 번 생성했습니다. 구르기 재생성에 15크레딧을 사용했고 0° 정본 네 건의 누적 사용량은 60크레딧입니다. 기존 작업은 `get_job_status`, `get_spritesheet`로 조회합니다. 다시 생성하면 크레딧이 소비될 수 있습니다. 아래 로컬 빌드는 다운로드해 둔 결과만 사용합니다.

| 동작 | 방향당 게임 프레임 수 | 시연 방식 |
|---|---:|---|
| 대기 | 56 | 원본 재생 속도로 반복 |
| 이동 | 38 | 세 걸음 주기를 실제 이동 거리에 연동 |
| 앞구르기 | 26 | 웅크리기부터 착지 후 기립까지 0.465초에 재생 |

대기는 승인된 [0° 원본](../../sprites/autosprite/idle.png)과 `sprites/autosprite/direct/idle_{m30,p30,p60}.png`를 사용합니다. [approved.json](approved.json)에 정본 대기 시트의 SHA-256을 기록했습니다. 이동과 구르기는 0°를 포함해 모든 방향을 개별 생성한 `sprites/autosprite/direct/{run,roll}_{m30,00,p30,p60}.png`를 사용합니다. 이전 고도 변환본과 구버전 이동·구르기·전투 시트는 정리했습니다.

[동작별 원본과 선택 프레임](../../raw/autosprite/field/manifest.json)에 고도·방향별 시작 자세, 작업과 결과 시트 ID, 문구, 선택 순서를 기록했습니다. 각 56프레임에서 동작 구간을 골랐습니다. 표기의 `frames`는 재생 순서대로 나열한 원본의 0 기준 프레임 번호입니다. 0°는 원래 대기의 0번 프레임으로 저장한 자세, 그 외에는 새 대기 생성에 쓴 같은 방향의 자세로 시작과 끝을 고정했습니다. 이번에는 이동·구르기 64건에 320크레딧, 개별 방향 보완 12건에 60크레딧을 사용했습니다. 무료 재생성 19건은 지정한 방향이 유지되지 않아 게임에서 제외했습니다. 유료 보완본 중 10개 방향은 새 영상으로 교체했습니다. 0° 왼쪽은 첫 원본에서 한 바퀴를 골라 역순으로 재생하고, −30° 후면은 뒤집힌 자세가 더 또렷한 첫 원본을 유지했습니다.

`direct-field.cjs`는 개별 그림을 그대로 골라 등방 배율과 기준점을 맞추고, 대기와 같은 17색으로 줄입니다. 귀와 꼬리가 크게 움직일 때에는 몸통 중심을 추적합니다. 외곽선 밝기는 같은 고도·방향 대기의 평균값을 따릅니다. 0번과 마지막은 각각 해당 대기의 첫 장입니다. 이동은 출발 6장, 달리는 구간 26장, 정지 6장입니다. 계속 이동할 때에는 달리는 구간만 반복합니다. 구르기는 프레임마다 타이밍을 조정해 한 번의 회전을 보여주고, 게임에서 이동과 공중 높이를 더합니다. 직접 생성한 시점은 각도별로 선별한 근사값입니다.

## 위쪽 구르기

[0° 후면 0.25배속](../../index.html?hero=auto&dir=4&pitch=0&speed=0.25)에서 Space를 누릅니다. 방향 표기는 화면 위쪽인 `up`, 인덱스는 4입니다. W를 누른 채 Space로도 같은 방향을 확인할 수 있습니다.

네 고도 모두 26장으로 웅크리기, 반전, 발을 내리는 동작, 착지와 기립 순서를 맞췄습니다. 0° 원본은 등만 보이며 돌아오므로 [선택 기록](../../raw/autosprite/field/manifest.json)의 `roll_00_4.insert`에 지정한 일곱 장은 +30°의 같은 방향 원본에서 얼굴이 정면을 통과하는 장면을 사용합니다. 이 구간의 `frames` 번호는 +30° 원본을 가리킵니다. 시점 변환이나 그림 회전은 없습니다. 다른 고도는 각자 원본에서 골랐습니다. 공중에서 꼬리나 귀 끝이 몸통 높이를 바꾸지 않도록 중심을 고정하고 지면에 닿을 때 접지점으로 돌아옵니다. `check.cjs`는 게임에 포함된 시트에서 양 볼과 아래로 향한 귀, 공중 중심의 안정성, 착지 시 몸을 낮추는 순서를 확인합니다.

## 대기 고도 비교

[같은 프레임에서 정본 네 고도 비교](../../index.html?hero=auto&review=1&set=idle&pitch=60&speed=0.25) · [기본 게임](../../index.html?hero=auto&pitch=60)

0°는 기존 정본입니다. −30°, +30°, +60°는 각 8방향을 AutoSprite에서 개별 제작했습니다. 고도별로 카메라 이동 영상에서 원하는 시점에 가까운 그림을 고른 뒤 `save_pose`로 저장하고 시작과 끝에 같은 자세를 지정해 각 56프레임을 생성했습니다. 시점은 눈으로 고른 근사값입니다. 특히 +60°에서는 머리 윗면과 등, 꼬리의 위치를 기준으로 골랐습니다. [작업 기록](../../raw/autosprite/direct/manifest.json)에 방향별 원본과 선택한 프레임이 있습니다. 자세 시안 87, 카메라 이동 80, 대기 반복 120으로 이번 비교에 총 287크레딧을 사용했습니다.

`direct-idle.cjs`는 방향별로 일정한 등방 배율과 기준점을 쓰고, 팔레트와 외곽선을 맞춥니다. 고도 변환과 좌우 반전은 하지 않습니다. 게임과 8방향 검수 화면 모두 새 시트를 기본으로 사용합니다. 고도 비교 화면은 선택한 방향의 정본 네 고도를 동시에 표시합니다.

## 피카츄 전투

[5연타 시연](../../index.html?hero=auto&demo=combo&speed=0.25) · [4타 뒤 낙뢰 강하](../../index.html?hero=auto&demo=heavy4) · [전투 시트 검수](../../index.html?hero=auto&review=1&set=combat&speed=0.25)

| 조작 | 동작 |
|---|---|
| 좌클릭 또는 J | 한 번에 한 타씩 최대 5타까지 이어집니다. 다음 한 타를 미리 입력할 수 있습니다. |
| 우클릭 또는 U | 1~5타에서 강공격을 예약하거나 타격 직후 이어서 입력할 수 있습니다. |
| E 또는 Y 길게 | 제자리에서 전력을 모읍니다. 이동하면 멈춥니다. |
| N | 현재 정면에 허수아비를 소환하거나 해제합니다. |
| O 또는 I | 현재 방향에서 5타 또는 3타를 자동으로 시연합니다. |
| B 또는 옵션 → 연습의 분기 버튼 | B는 다섯 분기를 순환합니다. 버튼으로는 원하는 분기를 고릅니다. |
| G | 공격 효과와 카메라 진동을 켜거나 끕니다. |
| 9 | 게임 시간을 멈추거나 재개합니다. 멈춘 동안에도 드래그와 5~8로 시점을 바꿀 수 있습니다. |

전투 이펙트는 저장소에 포함된 [PixelFX](../../vendor/pixelfx/LICENSE)를 사용합니다. [공통 화면](../../src/pixel-stage.js)은 저해상도 픽셀 버퍼를 최근접 방식으로 표시합니다. [공격 궤적과 발먼지](../../src/fx.js), [전격](../../src/electric.js), [구체](../../src/orb-fx.js), [물대포·낙탄·내려찍기](../../src/water-fx.js)는 월드 좌표를 이 버퍼에 투영합니다. 물 포의 짙은 외곽과 밝은 물살, 착탄 거품과 파문도 같은 팔레트를 씁니다.

[충전과 피격](../../src/pixel-effects.js)은 캐릭터별 버퍼를 사용합니다. 배리어와 가로등·반딧불의 빛 번짐은 PixelFX로 그린 텍스처를 기존 공간에 배치합니다. 손·꼬리·몸의 잔상은 원래 도트 실루엣에 PixelFX 색상표와 단계별 투명 마스크를 적용합니다. 카메라, 지면 반사광, 그림자, 노멀맵은 기존 렌더러가 처리합니다. [검사](../pixel-stage.test.mjs)에서 화면 크기 변경과 빈 프레임, 공격·방어 효과를 확인합니다.

1타 뒤에는 전격 찌르기, 2타 뒤에는 부채꼴 방전, 3타 뒤에는 회전 전격, 4타 뒤에는 낙뢰 강하, 5타 뒤에는 [대지 방전](../../index.html?hero=auto&demo=heavy5)이 나갑니다. 사거리는 각각 1.8, 2.25, 2.65, 3.2, 3.5입니다. 대지 방전은 착지 지점을 중심으로 퍼집니다.

기본 게임의 공격 열 가지는 [3D 모델](https://github.com/dakrdong/PoketSoul/blob/d8e3696/models/pikachu-soft-tail.glb)로 재생합니다. 아래 원본 시트 검수 화면은 기존 네 분기를 보여 줍니다. 별도 2D 모드에서 대지 방전은 부채꼴 방전의 자세와 전용 원형 효과를 함께 씁니다.

충전 중 0.1초마다 1, 평타 명중 시 5, 강공격 명중 시 10을 얻습니다. 100을 채우면 10초간 공격력이 30% 올라가며 시간이 끝나면 게이지가 사라집니다. 강화 평타와 일반 강공격, 강화 강공격의 전기 축적량은 각각 5, 10, 15입니다. 축적량이 100이면 5초간 마비됩니다. 전기 공격을 받지 않으면 5초마다 5씩 줄어듭니다.

[−30°](https://github.com/dakrdong/PoketSoul/blob/d8e3696/raw/autosprite/battle/m30.json) · [0°](https://github.com/dakrdong/PoketSoul/blob/d8e3696/raw/autosprite/battle/00.json) · [+30°](https://github.com/dakrdong/PoketSoul/blob/d8e3696/raw/autosprite/battle/p30.json) · [+60°](https://github.com/dakrdong/PoketSoul/blob/d8e3696/raw/autosprite/battle/p60.json) 기록에 대기 참조 방향, 생성 요청, 작업과 방향별 시트 ID가 있습니다. 고도마다 정본 대기 원본의 앞·뒤·좌·우 첫 그림을 등록하고 AutoSprite에서 8방향씩 생성했습니다. 각 고도는 대기 그림과 카메라 설명을 따른 근사 시점입니다.

| 원본 | 게임 시트 | 방향당 프레임 |
|---|---|---|
| pair | 1타 가로 휘두르기와 2타 대각선 내려치기 | 18 + 18 |
| spin | 3타 꼬리 회전 | 34 |
| air | 4타 올려치기와 5타 급강하 착지 | 28 + 35 |
| h1~h4 | 전격 찌르기, 부채꼴 방전, 회전 전격, 낙뢰 강하 | 각 24 |
| charge | 기 모으기 진입·반복·해제 | 18 |

총 32개 묶음에 480크레딧을 사용했습니다. 256개 원본 방향 시트에서 40개 게임 시트에 들어갈 7,904개 프레임을 편집했습니다. 타격을 유지하는 프레임과 동작 간 연결 그림을 포함합니다. [편집 기준](battle-cuts.cjs)에서 각 고도의 타격 시점, 연속 동작 경계, 회전 순서를 지정합니다. 전신 회전이 약한 3타와 회전 전격은 같은 고도에서 생성한 여덟 방향을 순서대로 사용합니다. 4타는 네 고도 모두 뒤집히는 구간에 동일 고도의 AutoSprite 앞구르기 원본을 역순으로 넣었습니다. 0° 정면의 도약과 +60° 급강하의 접지 구간은 해당 고도의 낙뢰 동작에서 가져왔습니다. 고도 변환과 이미지 회전, 그림 겹치기는 사용하지 않습니다.

[8방향 연속 재생](../../index.html?hero=auto&review=1&set=combat&pitch=60&speed=0.25) 상단에서 5연타와 네 가지 마무리를 선택합니다. 실제 플레이어의 선입력, 타격 정지와 높이를 4ms마다 기록해 표시합니다. 재생 막대를 옮기고 5~8로 같은 순간의 고도를 비교할 수 있습니다. ‘시트 전체 반복’은 개별 동작만 표시합니다. 전진 거리, 충격파, 번개와 카메라 흔들림은 게임 시연에서 확인합니다.

## 거북왕

[트리포 모델](../../docs/TRIPO_ROKOKO.md#거북왕-3면도-모델) 한 개를 [직교 카메라](companion-camera.mjs)로 촬영했습니다. [원본](https://github.com/dakrdong/PoketSoul/blob/d8e3696/raw/companion/tripo-views.png)과 [게임용 기본 자세](../../sprites/companion/tripo/idle.png)는 위에서부터 −30°, 0°, +30°, +60°입니다. 각 행은 정면부터 오른쪽을 거쳐 45°씩 회전합니다. 0° 정면에서 180픽셀로 피카츄의 귀를 제외한 키의 네 배입니다. 게임 시작 시 카메라 거리는 피카츄의 두 배입니다.

[부위별 자세](companion-pose.mjs)는 몸통에 등껍질과 포를 고정합니다. +60°에서는 턱을 들어 눈을 보이고 손을 위와 바깥으로 당겨 발톱과 구분합니다. −30°는 게임의 카메라 하한에 맞춰 발바닥을 지면에 둡니다. 윤곽선과 겹친 부위의 경계는 깊이 차로 구분하고 21색과 투명 배경을 씁니다. 한 칸은 256×264픽셀로 지면 기준은 221픽셀입니다. +30°와 +60°에서 접지 중심을 각각 19픽셀과 46픽셀 올립니다.

[통합 시트](../../sprites/companion/tripo/atlas.png)는 고도마다 8열씩 총 32열입니다. [재생 정보](../../sprites/companion/tripo/atlas.json)의 행 번호는 0부터 시작합니다.

| 행 | 동작 | 사용처 |
| --- | --- | --- |
| 0 | 두 발로 선 기본 자세 | 게임 |
| 1~16 | 두 걸음 | 게임과 [8방향 검수](../../index.html?hero=blastoise&review=1&pitch=60) |
| 17~28 | 한 걸음 어깨치기 | 원거리 돌진과 미리보기 영상 |
| 29~30 | 좌우 45° 시선 | 게임 |

[피카츄 필드의 보스](../../index.html?sprite=1)에는 같은 모델에서 [목만 돌려 만든 시트](pack-boss-look.mjs) 네 장을 씁니다. 각 고도에서 가로 8방향, 세로 −54°부터 +54°까지 9° 간격입니다. 가운데 행은 기존 기본 자세와 같습니다. [보스 카메라](../../src/boss.js)는 발 위치를 기준으로 거리를 조정합니다. [검사](../boss.test.mjs)에서 시선 전환, 접지, 락온 구도, 옆걸음 반경과 명중을 확인합니다.

[물대포 자세](pack-water.mjs)는 기존 모델의 두 발을 고정하고 양팔과 포신, 몸통을 움직입니다. 여섯 자세와 다섯 시선을 고도별 8방향으로 촬영합니다. [포구 위치와 시트 정보](../../sprites/companion/tripo/water.json)는 같은 변환에서 계산합니다. [공격 설계와 검증](../../docs/BOSS_PATTERNS.md)에 박자, 조준과 반사 규칙이 있습니다.

[시선 시연](../../index.html?hero=blastoise&look=1&pitch=60)에서 N으로 움직이는 허수아비를 켜고 끕니다. [시선 계산](../../src/companion-look.js)은 몸 정면에서 목표가 26° 이상 벗어나면 고개를 돌리고 17° 안으로 돌아오면 정면을 봅니다. 걷거나 대상이 사라지거나 등 뒤로 넘어가면 추적을 풉니다. [AGY 자세 데이터](companion-action.mjs)와 [관절 변환](companion-strike.mjs)을 이용해 같은 거북왕 모델로 매 프레임을 그립니다. 기본 어깨치기는 760ms, 접촉은 290ms입니다. 게임에서는 [곡사와 돌진 조립](pack-barrage.mjs)에서 양 포신 들어 올리기와 양쪽 반동 네 자세, 어깨치기 열두 자세, 밀고 나가는 중간 자세 여섯 개를 고도마다 16열 11행으로 만듭니다. 오른쪽 어깨가 먼저 닿도록 몸을 틀고 턱을 당긴 뒤 팔꿈치를 접습니다.

[전진 사격 조립](pack-march.mjs)은 기존 보행과 [포신의 각도 및 반동](companion-cannon.mjs)을 결합해 26개 자세를 8방향과 네 고도로 촬영합니다. 지면을 딛는 발의 위치는 게임의 [전진 거리 계산](../../src/boss-patterns.js)을 따릅니다. 발사와 반동이 끝나는 순간마다 프레임을 나누고 [양쪽 포구 위치](../../sprites/companion/tripo/march.json)를 함께 기록합니다.

[내려찍기 조립](pack-hammer.mjs)은 어깨치기 직후부터 시작하는 23개 자세를 8방향과 네 고도로 촬영합니다. 주먹이 닿는 프레임이 0ms입니다. [손 위치와 여백](../../sprites/companion/tripo/hammer.json)을 저장하고, 게임에서 위쪽 여백만큼 셀 위치를 보정해 발을 고정합니다. 손에 모인 물살은 충돌 시 손끝에서 터져 판정 지점으로 퍼집니다.

[등껍질 회전 조립](pack-shell.mjs)은 AGY에서 받은 휘두르기·착지 관절값을 조정한 [자세 데이터](shell-action.mjs)와 [등껍질 회전 및 팔다리 수납](companion-shell.mjs)을 사용합니다. 60개 자세를 8방향과 네 고도로 출력해 고도별 두 장에 나눕니다. [시트 정보](../../sprites/companion/tripo/shell.json)의 포구와 주먹 좌표를 이펙트에도 사용합니다. 회전은 15° 간격의 세 자세와 8방향을 조합해 한 바퀴에 24방향을 표시합니다.

[쌍포 봉쇄 자세](hydro-action.mjs)는 같은 거북왕의 팔 관절을 좌우로 대칭 적용합니다. 26개 공격·회복 자세와 패링 반동 4개를 8방향과 네 고도로 출력합니다. [시트 정보](../../sprites/companion/tripo/hydro.json)는 양쪽 포구와 입 좌표, 반사 동작의 시작 칸을 담습니다.

[철벽 반격 자세](iron-action.mjs)는 기존 등껍질과 팔 관절을 유지하며 양발을 번갈아 디딥니다. 30개 자세를 8방향과 네 고도로 출력합니다. [시트 정보](../../sprites/companion/tripo/iron.json)의 오른손과 등껍질 위치에 맞춰 패링 신호를 표시합니다. [판정 및 시트 검사](../iron.test.mjs)에서 960칸의 잘림과 빈 칸을 확인합니다.

[파도타기 자세](surf-action.mjs)는 양손을 들고 지면을 친 뒤 역류하는 물을 끌어모아 위로 뿜는 동작입니다. 포신은 바닥 쪽으로 기울입니다. 30개 자세를 8방향과 네 고도로 출력합니다. [시트 정보](../../sprites/companion/tripo/surf.json)에 양쪽 포구와 포신 축, 오른손, 입의 기준 좌표를 저장하고 [시트 검사](../surf.test.mjs)에서 손의 높이와 960칸의 잘림을 확인합니다.

[권투 자세](boxing-action.mjs)는 두 잽의 공통 자세 20개와 오른손·앞구르기·하단 회전 45개, 어깨·훅·꼬리·무릎 동작 25개로 구성합니다. [시트 정보](../../sprites/companion/tripo/boxing.json)의 `split`과 `shoulderStart`가 각 갈래의 시작 칸입니다. 잽을 뻗을 때는 무릎을 굽힌 자세에서 지면 기준으로 양손의 목표를 정하고 팔꿈치를 풉니다. 타격 위치와 이펙트에는 손목 대신 왼주먹 표면의 중심을 사용합니다. [시트 검사](../boxing.test.mjs)는 주먹 표면의 높이와 전진 거리, 하단 꼬리의 한 바퀴 회전 및 세 페이지의 2,880칸을 확인합니다.

프로젝트 루트에서 Node.js, three, pngjs와 FFmpeg로 아래 순서대로 재현합니다. 모델이 있으면 외부 생성 서비스를 다시 호출할 필요가 없습니다. [빌드 도구](../build.mjs)는 기본 시트의 19행과 시선·물대포·곡사 시트를 고도별로 나눠 HTML에 넣습니다. 영상은 기존 파일을 덮어쓰지 않으므로 다시 만들 때 마지막 명령에 새 출력 경로를 전달합니다.

```sh
node tools/autosprite/pack-companion.mjs
node tools/autosprite/pack-boss-look.mjs
node tools/autosprite/pack-water.mjs
node tools/autosprite/pack-barrage.mjs
node tools/autosprite/pack-march.mjs
node tools/autosprite/pack-hammer.mjs
node tools/autosprite/pack-shell.mjs
node tools/autosprite/pack-shell.mjs --hydro
node tools/autosprite/pack-shell.mjs --iron
node tools/autosprite/pack-shell.mjs --surf
node tools/autosprite/pack-shell.mjs --boxing
node tools/build.mjs
node --test tools/companion.test.mjs tools/boss.test.mjs tools/water.test.mjs tools/barrage.test.mjs tools/shell.test.mjs tools/boxing.test.mjs
node tools/autosprite/preview-companion.mjs
```

[거북왕 검사](../companion.test.mjs)에서 992칸의 경계와 색, 32시점의 기본 자세와 보행 중복, 단일 HTML에 실린 네 시트, 시선 전환과 어깨치기 착지 검사를 통과했습니다. 인앱 브라우저에서 +60° 정면의 양쪽 시선과 측후면 자세, 8방향 보행을 확인했습니다. 영상은 `artifacts/companion/Motion.mp4`에 저장합니다.

### 이전 보행 시트 비교 자료

[정면·우측·후면](https://github.com/dakrdong/PoketSoul/blob/d8e3696/sprites/companion/turnaround.png)은 사용자가 이전에 지정한 AGY 8방향 원화 [source.jpg](https://github.com/dakrdong/PoketSoul/blob/d8e3696/raw/companion/source.jpg)에서 분리했습니다. 이전 방식에서는 `companion.py`가 팔과 다리를 분리하고 걸음마다 무게중심과 발 디딤을 바꿉니다. 5개 시점을 사용하고 반대편 3개 방향은 좌우 대칭을 적용합니다. −30°에서는 한 열에 있는 픽셀의 순서를 유지해 발과 등껍질 가장자리가 겹치지 않도록 했습니다. 모든 고도에서 21개 불투명 색상과 투명 배경을 사용합니다.

이전 +30°와 +60°에는 [AutoSprite 원본](https://github.com/dakrdong/PoketSoul/blob/d8e3696/raw/autosprite/elevated/manifest.json)을 사용합니다. 처음 받은 8방향 보행은 시점이 낮아 +30°에 배치했습니다. +60°는 등껍질 윗면이 보이는 5방향 자세를 각각 생성해 보행의 시작과 끝에 고정했습니다. 왼쪽 3방향은 대칭입니다. 고도 값은 게임의 카메라 설정이며 각 그림의 실제 시점에는 차이가 있습니다.

원본 56장 중 양발로 한 번씩 내딛는 주기를 골라 16장으로 배치합니다. 방향별로 한 가지 배율과 위치를 쓰며 가로와 세로 배율이 같습니다. 카메라가 높아질 때 발과 머리가 그림자 앞까지 나오는 만큼 접지 중심을 +30°에서 12픽셀, +60°에서 48픽셀 올렸습니다.

고도 수정 과정에서 8방향 묶음 두 건에 30크레딧, 개별 자세 열 건에 30크레딧, 보행 다섯 건에 25크레딧을 사용했습니다. 로컬 재빌드에는 추가 크레딧이 들지 않습니다.

## 3~5타 재생 검수

Chrome의 60Hz 환경에서 고도 4개마다 8방향을 동시에 녹화했습니다. 0.25배속에서는 선입력으로 다음 타에 연결되는 구간까지 3타 30장, 4타 23장, 5타 35장이 모두 표시됐습니다. 1배속에서는 각각 20장, 22~23장, 33~34장이 표시됐습니다. 한 화면 주기보다 짧게 배정한 그림은 1배속에서 건너뛸 수 있습니다.

[프레임 선택 도구](choose-combo-poses.cjs)로 정한 [연결 자세](combo-poses.json)를 시트 조립에 사용합니다. 3타는 회전축, 4타는 뒤집히는 동안 몸의 중심, 5타는 착지 후 발 위치를 기준으로 조정했습니다. [측정 도구](measure-combo.cjs)는 각 타의 연속 두 그림에서 불투명 픽셀의 중심이 이동한 거리를 측정합니다. 게임에서의 전진과 점프 높이는 제외합니다.

| 구간 | 수정 전 최대 | 수정 후 최대 | 수정 후 95백분위 |
| --- | ---: | ---: | ---: |
| 3타 회전 | 10.90px | 5.18px | 2.39px |
| 4타 백덤블링 | 9.38px | 4.56px | 2.30px |
| 5타 전체 | 6.84px | 4.36px | 1.75px |
| 5타 13번 그림부터 기립까지 | 6.84px | 3.17px | 1.64px |

중심 이동만으로 팔다리 모양을 판정할 수 없습니다. 두 실루엣이 겹치지 않는 비율(1 − IoU)의 최댓값은 3타에서 0.56에서 0.58로 커졌습니다. 4타는 0.65에서 0.55로, 5타는 0.51에서 0.49로 줄었습니다. 녹화와 프레임별 측정값은 검수 실행 시 `artifacts/autosprite/combo-audit/`에 저장합니다.

## 재현과 검증

ComfyUI 모델 가중치는 정리했습니다. 시트 재조립과 게임 실행에는 모델이 필요하지 않습니다. 게임 시트가 있으면 `node tools/build.mjs`로 단일 HTML을 만듭니다. `npm.cmd run build`는 빌드 전에 대기 시트의 해시, 이동·구르기의 개별 생성 기록과 시트의 크기를 확인합니다.

시트 조립과 검수에는 추가로 Node 모듈 `pngjs`, `playwright`와 Chrome이 필요합니다. 거북왕의 이전 시트를 재현할 때는 Python의 NumPy, Pillow, SciPy를 사용합니다. 아래 경로는 작업 PC 기준입니다.

```powershell
$env:NODE_PATH = "$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules"
node tools/autosprite/bake.cjs
C:\ComfyUI\.venv\Scripts\python.exe tools/autosprite/companion.py
node tools/autosprite/direct-idle.cjs
node tools/autosprite/direct-field.cjs
node tools/autosprite/strikes.cjs
node tools/autosprite/battle-check.cjs
npm.cmd run build
npm.cmd test
node tools/autosprite/check.cjs
node tools/autosprite/combat-check.mjs
node tools/autosprite/check-strikes.cjs
node tools/autosprite/measure-combo.cjs
node tools/autosprite/check-combo-motion.cjs after
node tools/autosprite/check-idle.cjs
```

검사기는 정본 3종 × 4고도 × 8방향에서 기본 노랑, 외곽선 밝기, 구르기와 이동 구간의 프레임 변화, 대기 연결, 시트 경계, HTML 포함 여부를 확인합니다. 이전 거북왕 보행 시트는 32시점에서 시트 경계와 보행 프레임 중복을 검사합니다. 이전 +60°는 136장 각각에서 전신 높이가 150픽셀 이상이고 등껍질 계열 색이 불투명 영역의 30%를 넘는지 확인합니다. 브라우저에서 두 캐릭터의 시트를 순서대로 확인하고 일반 플레이 화면에서 캐릭터가 한 번씩만 그려지는지 검사합니다. 피카츄의 방향별 색 검사 기록은 `artifacts/autosprite/color.json`에 있습니다. 전투의 방향별 검사 결과는 `artifacts/autosprite/combat-color.json`에 기록합니다. `battle-check.cjs`는 32개 생성 기록, 256개 원본 방향 시트 ID, 선입력 시 256개 연결부의 픽셀 일치, 320개 동작·시점의 주색과 외곽선을 검사합니다.
