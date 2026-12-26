# PoketSoul 스프라이트 제작 가이드

> 이 문서는 초기 제작 기록입니다. 현재 공개판은 두 캐릭터의 3D 모델과 ActionMeshV2 모션을 실시간으로 재생합니다. [최신 기준과 검수 기록](docs/HANDOFF.md)을 먼저 확인하세요. 이 문서의 검수용 주소와 제작 명령은 [정리 전 작업 트리](https://github.com/dakrdong/PoketSoul/tree/d8e3696)를 기준으로 합니다.

거북왕은 [트리포 3면도 모델](docs/TRIPO_ROKOKO.md#거북왕-3면도-모델)에서 32시점을 촬영합니다. [기본 자세와 동작 시트 제작](tools/autosprite/README.md#거북왕)에 촬영과 보정, 게임 반영 절차가 있습니다.

현재 게임의 원본, 시트 조립 순서, 조작법과 검수 방법은 [AutoSprite 제작 가이드](tools/autosprite/README.md)에 있습니다. 게임만 다시 빌드할 때는 `npm.cmd run build`를 실행합니다. 현재 정본 시트와 게임 빌드에는 로컬 생성 모델이 필요하지 않습니다.

## 보관용 문서 · 초기 ComfyUI 실험

아래는 이전 제작 방식입니다. 일부 모델과 중간 시트는 정리했습니다.

생성형 AI(로컬 **ComfyUI + Qwen-Image-Edit-2511 Multi-Angle LoRA**, 무료·무제한)로 **4단계 고도(`-30° · 0° · +30° · +60°`) × 8방향** 캐릭터 원화를 생성하고, [`tools/pixelize_sprites.py`](tools/pixelize_sprites.py)로 도트 후처리해 `PoketSoul` 3D 초원 씬에 적용하는 전체 가이드입니다.

---

## 1. 파이프라인 전체 흐름

```text
[기준 원화 (S/SE/E/NE/N)]
        │
        ▼  (1) ComfyUI + Qwen-Image-Edit-2511 + Multiple-Angles LoRA
[5개 기본 방향 원화 생성 (S, SE, E, NE, N) × 4고도(-30°, 0°, +30°, +60°)]
        │
        ▼  (2) tools/pixelize_sprites.py
[배경·포켓 제거 → 도트 격자 위상 스냅 → 17색 HD-2D 팔레트 통일 → 발바닥 정렬 → 8방향 미러링]
        │
        ▼  (3) src/sprites.js 슬롯 연결 & node tools/build.mjs
[단일 실행 HTML (index.html) 빌드 및 3D 월드 확인]
```

### 관련 프로젝트 파일
- [`tools/pixelize_sprites.py`](tools/pixelize_sprites.py): 생성형 원화 → 무손실 8방향 도트 시트 변환 CLI
- [`tools/multiangle_manifest.json`](tools/multiangle_manifest.json): 4고도 × 5방위(20개) Qwen `<sks>` 프롬프트 및 실행 예시
- [`src/animation.js`](src/animation.js): 8방향 방위각 및 4단계 고도(`-30°, 0°, +30°, +60°`) `±2.5°` 히스테리시스 전환
- [`src/sprites.js`](src/sprites.js): 액션별 4단 고도 텍스처 슬롯 `[m30, e00, p30, p60]`
- [`src/main.js`](src/main.js): `-31.5° ~ +64°` 카메라 고도 제어(로우앵글 지면 관통 방지 및 상공 시야 확보)

---

## 2. 집 PC 설치 가이드 (Windows + AMD Radeon RX 9070 XT 16GB)

모든 모델과 도구는 **Apache 2.0 / 오픈소스**로 공개되어 있어 API 키나 토큰 과금 없이 로컬에서 무제한 실행할 수 있습니다.

### 2-1. 드라이버 및 시스템 사전 설정
1. **AMD Adrenalin 26.1.1 이상** 설치
   - 설치 옵션에서 **AI Bundle** (Windows 네이티브 ROCm 7.x + PyTorch 포함)을 선택하면 가장 간편합니다.
2. **BIOS 설정 (권장)**: `Resizable BAR (Smart Access Memory)` 활성화
3. **시스템 RAM**: **32GB 이상 권장** (16GB VRAM에서 텍스트 인코더와 메인 모델 교체 시 RAM 캐시 사용)

### 2-2. ComfyUI 설치 및 실행 옵션
1. **ComfyUI Desktop (AMD ROCm Windows 공식 지원 버전)** 또는 Git 버전 ComfyUI 설치
2. **RX 9070 XT (16GB VRAM) 안정화 실행 옵션** (OOM 방지):
   - 실행 인자: `--reserve-vram 3`
   - 환경 변수: `PYTORCH_HIP_ALLOC_CONF=expandable_segments:True`
   - *참고: 최초 1회 이미지 생성은 MIOpen 커널 컴파일로 시간이 걸리며, 두 번째 생성부터 정상 속도로 동작합니다.*

### 2-3. 필수 ComfyUI 커스텀 노드 2개
ComfyUI Manager 또는 `ComfyUI/custom_nodes/`에서 아래 2개를 설치합니다.
1. **`ComfyUI-GGUF`** — 16GB VRAM에 맞는 GGUF 양자화 모델 로딩용
2. **`ComfyUI-qwenmultiangle`** ([github.com/jtydhr88/ComfyUI-qwenmultiangle](https://github.com/jtydhr88/ComfyUI-qwenmultiangle)) — Three.js 3D 카메라 핸들로 96개 각도를 지정해 `<sks>` 프롬프트를 자동 출력하는 노드

### 2-4. 다운로드할 오픈소스 모델 (모두 Apache 2.0, 무료)
16GB VRAM에서는 FP8(~19.5GB)보다 **GGUF `Q4_K_M` 조합**이 오프로드가 적고 훨씬 안정적입니다. (디스크 여유 약 20~25GB 필요)

| 역할 | 모델 (Hugging Face) | 권장 파일 | ComfyUI 배치 경로 |
| :--- | :--- | :--- | :--- |
| **메인 편집 모델** | `unsloth/Qwen-Image-Edit-2511-GGUF` | `Q4_K_M` (여유 시 `Q5_K_M`) | `models/unet/` (또는 `models/diffusion_models/`) |
| **텍스트 인코더** | `Qwen2.5-VL` GGUF | `Q4_K_M` 또는 `Q5_K_M` | `models/text_encoders/` |
| **VAE** | `Qwen/Qwen-Image-Edit-2511` 내 VAE | `vae` safetensors | `models/vae/` |
| **다각도 카메라 LoRA** | `fal/Qwen-Image-Edit-2511-Multiple-Angles-LoRA` | `qwen-image-edit-2511-multiple-angles-lora.safetensors` | `models/loras/` (강도 `0.85~0.95`) |
| **고속 추론 LoRA** | `lightx2v/Qwen-Image-Edit-2511-Lightning` | 4-step LoRA (`bf16` 또는 `fp32`) | `models/loras/` (스텝 `40 → 4`) |

- 공식 ComfyUI 워크플로우 JSON도 `fal/Qwen-Image-Edit-2511-Multiple-Angles-LoRA` 저장소의 `comfyui-workflow-multiple-angles.json`에서 바로 내려받을 수 있습니다.

### 2-5. 프로젝트 후처리 및 빌드 도구 설치
```bash
# 1) 도트 후처리 스크립트용 Python 패키지 (Python 3.10+)
pip install pillow

# 2) Node.js 20+ 환경에서 리포지토리 빌드 준비
# 참고: 저장소 기본 node_modules에 macOS용 esbuild가 들어 있으므로, Windows에서 빌드하려면:
npm install --no-save @esbuild/win32-x64@0.27.7
```

---

## 3. 4단계 고도 × 8방향 원화 생성 가이드

### 3-1. 좌우 미러링 규칙 (생성량 37.5% 절감)
8방향 중 **고유 5방위(`S, SE, E, NE, N`)만 생성**하면, 나머지 3방위는 [`tools/pixelize_sprites.py`](tools/pixelize_sprites.py)가 자동으로 좌우 대칭 미러링합니다.
- `NW` = `mirror(NE)` / `W` = `mirror(E)` / `SW` = `mirror(SE)`
- 최종 시트 행 순서(`src/animation.js` 일치): `0: S → 1: SE → 2: E → 3: NE → 4: N → 5: NW → 6: W → 7: SW`

### 3-2. 4단계 고도 매핑 (`-30° · 0° · +30° · +60°`)
| 고도 슬롯 | ID | 카메라 각도 구간 | 용도 | Qwen LoRA 고도 키워드 | 현재 상태 |
| :---: | :---: | :---: | :--- | :--- | :---: |
| `0` | `m30` | `-31.5° ~ -15°` | 공중 적 조준 (로우앵글) | `low-angle shot` | 생성 예정 |
| `1` | `00` | `-15° ~ +15°` | 기본 아이레벨 | `eye-level shot` | **완료** (`sprites/pikachu_idle_8dir_poketsoul.png`) |
| `2` | `p30` | `+15° ~ +45°` | 일반 3인칭 쿼터뷰 | `elevated shot` | 생성 예정 |
| `3` | `p60` | `+45° ~ +64°` | 탑다운 하이앵글 | `high-angle shot` | 생성 예정 |

### 3-3. Qwen Multiple-Angles LoRA `<sks>` 프롬프트 표 (20개 고유 각도)
> 전체 JSON 정의는 [`tools/multiangle_manifest.json`](tools/multiangle_manifest.json)에 저장되어 있습니다.  
> 입력 이미지로는 이미 완성된 `0°` 정면/측면 기준 포즈(순백 `#FFFFFF` 배경, 그림자 없음)를 넣으면 일관성이 가장 높습니다.

- **고도 `-30°` (`m30` · 로우앵글)**
  - `S`: `<sks> front view low-angle shot medium shot`
  - `SE`: `<sks> front-right quarter view low-angle shot medium shot`
  - `E`: `<sks> right side view low-angle shot medium shot`
  - `NE`: `<sks> back-right quarter view low-angle shot medium shot`
  - `N`: `<sks> back view low-angle shot medium shot`
- **고도 `0°` (`00` · 아이레벨 — Idle 완료)**
  - `S`: `<sks> front view eye-level shot medium shot`
  - `SE`: `<sks> front-right quarter view eye-level shot medium shot`
  - `E`: `<sks> right side view eye-level shot medium shot`
  - `NE`: `<sks> back-right quarter view eye-level shot medium shot`
  - `N`: `<sks> back view eye-level shot medium shot`
- **고도 `+30°` (`p30` · 쿼터뷰)**
  - `S`: `<sks> front view elevated shot medium shot`
  - `SE`: `<sks> front-right quarter view elevated shot medium shot`
  - `E`: `<sks> right side view elevated shot medium shot`
  - `NE`: `<sks> back-right quarter view elevated shot medium shot`
  - `N`: `<sks> back view elevated shot medium shot`
- **고도 `+60°` (`p60` · 하이앵글)**
  - `S`: `<sks> front view high-angle shot medium shot`
  - `SE`: `<sks> front-right quarter view high-angle shot medium shot`
  - `E`: `<sks> right side view high-angle shot medium shot`
  - `NE`: `<sks> back-right quarter view high-angle shot medium shot`
  - `N`: `<sks> back view high-angle shot medium shot`

### 3-4. 애니메이션 프레임 구성 기준
- **Idle (4프레임)**: `F0` 기본 대기 · `F1` 들숨(하강) · `F2` 날숨(상승) · `F3` 눈 깜빡임(`S/SE/E/W/SW`) 또는 귀 움찔(`NE/N/NW`)
- **네 발 질주 Run (10프레임 권장 설계)**:
  - `0~1 (Start 2)`: 대기(2족) → 앞으로 45° 숙임 → 4발 웅크림 출발
  - `2~7 (Run Loop 6)`: 완전 신전 도약 → 하강 도달 → 앞발 착지 → 몸통 압축 → 뒷발 추진 → 상승 도약
  - `8~9 (Stop 2)`: 앞발 브레이크 감속 → 상체 일으킴 → 해당 방향 `Idle F0` 복귀
  - *4족 질주는 가로 폭이 넓어지므로 `--cell-width 80 --cell-height 64 --target-height 44` 옵션을 권장합니다.*

### 3-5. 생성 시 일관성 유지 팁
- 배경은 반드시 **단색 순백(`#FFFFFF`)**, **바닥 그림자·먼지·텍스트·격자선 금지**로 통일해야 자동 투명화와 발바닥 정렬이 100% 정확히 작동합니다.
- 각 고도별 5방위 턴어라운드를 먼저 뽑아 비율·색감을 맞춘 뒤, 각 방향 포즈를 참조 이미지로 넣어 4프레임(또는 10프레임) 모션을 확장하면 프레임 간 튐이 크게 줄어듭니다.

---

## 4. 도트 후처리 실행 (`tools/pixelize_sprites.py`)

후처리 스크립트가 자동으로 수행하는 작업:
1. 네 모서리 기준 배경 플러드필 + 꼬리·몸통 사이 갇힌 배경 포켓 제거(눈 하이라이트 보존)
2. 16단계 서브픽셀 도트 격자 위상 복원 및 단일 프레임 경계 클램핑
3. 17색 HD-2D 피카츄 마스터 팔레트(`PALETTE`) 메도이드/다수결 양자화
4. 고아 픽셀(`<10px`) 제거 · 눈 하이라이트 1px 정규화 · 발바닥 암갈색 접지 외곽선 보정
5. 발바닥 중심 X / 기준선 Y(`60` 또는 PoketSoul `97`) 고정 및 5방향 → 8방향 미러링
6. 무손실 8-bit 인덱스 PNG(`PLTE + tRNS`) 직렬화

### 사용 명령어

**A. ComfyUI 단컷 파일(`S_0.png~S_3.png`, `SE_0.png~N_3.png`) 변환**
```bash
python tools/pixelize_sprites.py \
  --mode frames \
  --input-dir raw/idle_m30 \
  --cols 4 \
  --name pikachu_idle_m30 \
  --out-dir sprites \
  --poketsoul --preview --gif --meta
```
*(1장짜리 턴어라운드만 먼저 테스트할 때는 `S.png, SE.png, E.png, NE.png, N.png` 넣고 `--cols 1 --blink-frame -1` 지정)*

**B. 방향별 4프레임 가로 스트립(`S.jpg, SE.jpg, E.jpg, NE.jpg, N.jpg`) 변환**
```bash
python tools/pixelize_sprites.py \
  --mode strip \
  --input-dir raw/idle_p30 \
  --cols 4 \
  --name pikachu_idle_p30 \
  --out-dir sprites \
  --poketsoul --preview --gif --meta
```

**C. 방향별 10프레임(`5×2` 그리드) 네 발 질주 변환**
```bash
python tools/pixelize_sprites.py \
  --mode strip \
  --input-dir raw/run_00 \
  --cols 5 --grid-rows 2 \
  --cell-width 80 --cell-height 64 \
  --target-height 44 --blink-frame -1 \
  --name pikachu_run_00 \
  --out-dir sprites \
  --poketsoul --preview --gif --meta
```

생성 후 `*_preview4x.png`와 `*_anim.gif`를 열어 발바닥 기준선(녹색 선), 눈 하이라이트, 꼬리 틈새 투명화를 검수합니다.

---

## 5. PoketSoul 엔진 연결 · 빌드 · 테스트

### 5-1. `src/sprites.js`에 새 고도 시트 연결
생성된 `*_poketsoul.png` 파일을 [`src/sprites.js`](src/sprites.js) 상단 슬롯에 연결합니다.

```js
import idleM30 from '../sprites/pikachu_idle_m30_poketsoul.png';
import idle00  from '../sprites/pikachu_idle_8dir_poketsoul.png';
import idleP30 from '../sprites/pikachu_idle_p30_poketsoul.png';
import idleP60 from '../sprites/pikachu_idle_p60_poketsoul.png';

const sources = {
  idle: [idleM30, idle00, idleP30, idleP60],
  run:  [run00, run00, run00, run00],
  cheer:[cheer00, cheer00, cheer00, cheer00]
};
```

### 5-2. 단일 HTML 빌드 · 테스트 · 로컬 실행
```bash
# 단일 HTML(index.html)만 재빌드 (기존 절차적 sprites/*.png 재압축 방지)
node tools/build.mjs

# 자동 테스트 실행 (8방향 이동 · 4단계 고도 히스테리시스 · 단일 HTML · GLB)
npm test

# 로컬 미리보기 서버 실행 (http://127.0.0.1:4317)
npm start
```
- 화면에서 마우스 상하 드래그 시 `고도 -30° · 로우앵글` / `0° · 아이레벨` / `+30° · 쿼터뷰` / `+60° · 하이앵글` 전환을 바로 확인할 수 있습니다.
