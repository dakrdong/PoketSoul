# PoketSoul

3D 초원에서 2D 도트 캐릭터를 조작하는 [무료 비상업 팬 프로젝트](FAN_PROJECT.md)입니다. 카메라를 돌리면 8방향과 4개 고도에 맞춰 스프라이트가 바뀝니다.

**다음 작업은 [Tripo + Rokoko로 거북왕 보행 검증하기](docs/TRIPO_ROKOKO.md)입니다.** 기존 게임은 그대로 플레이할 수 있습니다. 새 모델을 게임에 적용하기 전에 리깅된 파일을 Blender에서 열고 보행 한 주기를 검수합니다.

## 실행

저장소를 내려받고 [index.html](index.html)을 브라우저에서 열면 됩니다. 캐릭터와 이펙트가 단일 HTML에 포함되어 있어 모델 생성 서비스에 로그인할 필요가 없습니다.

소스에서 다시 만들려면 프로젝트 루트에서 실행합니다. 새 개발 환경에서는 먼저 Node.js와 npm을 준비하고 `npm.cmd ci`로 의존성을 설치합니다.

```powershell
npm.cmd run build
npm.cmd test
npm.cmd start
```

기본 서버 주소는 [localhost:4317](http://127.0.0.1:4317/)입니다. `PORT`를 지정했다면 터미널에 표시된 주소를 사용합니다.

## 조작과 검수

| 입력 | 동작 |
| --- | --- |
| WASD 또는 방향키 / Shift | 이동 / 가속 |
| 마우스 드래그 / 5·6·7·8 | 카메라 회전 / −30°·0°·+30°·+60° |
| H | 캐릭터와 카메라 설정 |
| Space | 피카츄 앞구르기 |
| 좌클릭 또는 J / 우클릭 또는 U | 피카츄 기본 공격 1~5타 / 1~4타 직후 강공격 |
| Y 길게 / N | 전력 충전 / 허수아비 소환·해제 |
| O / I | 5타 / 3타 자동 시연 |

기본 서버에서 [피카츄 콤보 0.25배속](http://127.0.0.1:4317/index.html?hero=auto&review=1&set=combat&pitch=30&speed=0.25)과 [거북왕 8방향 보행](http://127.0.0.1:4317/index.html?hero=blastoise&review=1&pitch=30&speed=0.25)을 비교할 수 있습니다. 검수 화면에서 재생 속도를 1배로 바꾸거나 일시정지한 채 고도를 바꿀 수 있습니다.

## 제작 기록

- [현재 게임 시트, 전투 규칙과 검수 방법](tools/autosprite/README.md)
- [거북왕 실험 결과와 Tripo + Rokoko 제작 계획](docs/TRIPO_ROKOKO.md)
- [스프라이트 제작 가이드와 초기 ComfyUI 실험 기록](SPRITE_PIPELINE.md)
