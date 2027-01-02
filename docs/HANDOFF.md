# PoketSoul 작업 인수인계 · 2026년 12월 29일

[피카츄 대결](https://dakrdong.github.io/PoketSoul/) · [거북왕 직접 플레이](https://dakrdong.github.io/PoketSoul/?hero=blastoise) · [2D 스프라이트판](https://dakrdong.github.io/PoketSoul/sprite.html) · [피카츄 0.25배속](https://dakrdong.github.io/PoketSoul/?speed=0.25) · [거북왕 0.25배속](https://dakrdong.github.io/PoketSoul/?hero=blastoise&speed=0.25)

**아래 3D판 기록은 본편 기준이다.** 캐릭터, 카메라, 발사체와 충돌 위치를 같은 3D 월드에서 계산한다. 피카츄로 거북왕과 대결하거나 거북왕을 직접 조작해 허수아비에 기술을 시험할 수 있다. 기존 도트 원화는 색과 선의 기준으로 남겼다. [무료 비상업 팬 프로젝트의 취지](../FAN_PROJECT.md)와 [전체 조작법](../README.md)을 함께 참고한다.

## 독립 2D판 · 2027-01-02

[독립 2D판](https://dakrdong.github.io/PoketSoul/2d/)은 `edition/2d`에서 `node tools/build.mjs --2d`로 [단일 HTML](../index.html)을 만든다. 아래의 실시간 3D판과 별도다. 2D 기본 주소는 [전장 카메라](../src/faceoff.js) 하나로 좌하단의 피카츄와 우상단의 거북왕을 함께 잡는다. [공개판 로더](../tools/build.mjs)가 기본 대기 그림 두 장과 환경음·첫 곡을 먼저 부른다. 로딩 표시가 사라지면 중앙에 [도트 버튼](../src/gb-intro.js)이 나타난다. 배틀 스타트 또는 Enter·Space를 누르면 음악과 “가랏! 피카츄!”가 나오고 같은 카메라가 뒤로 빠지며 조작이 열린다. 인앱 브라우저에서 가로와 세로 구도를 확인했다. 실제 휴대폰은 미확인이다. 연습 주소는 시작 화면을 건너뛴다.

- [광선 대결 규칙과 연습](BOSS_PATTERNS.md#독립-2d판-광선-대결)을 추가했다. 일반형과 거대형의 [충전 및 승패 판정](../src/beam-clash.js), [전장 안내](../src/link-fx.js), [연타 표시](../src/beam-scene.js)는 독립 2D판에서 확인한다. [전용 동작 35개](../src/pump-motion.js)를 추가했다. [AGY 원화 9종](../sprites/companion/hydro-ink.json)은 몸통과 포신을 유지하고 손, 입, 눈과 쓰러진 발바닥 및 갑각을 바꾼다. [합성기](../src/pump-cels.js)는 방향별로 분리한 밑그림 6개, 화면용 그림 24개까지만 보관한다.
- [입 좌표](../src/pump-rig.js)를 발사와 기싸움에서 공유한다. [검사](../tools/pump-motion.test.mjs)는 양 형태의 입 위치, 준비와 반동, 직격부터 기상까지의 순서를 확인한다. 거북왕 패배 때의 전격과 갑각 충돌은 [기존 효과음](../src/sound.js)을 사용한다. 정산 시 일반 피격과 기절 효과를 중복 재생하지 않는다.
- [필드 카메라](../src/clash-camera.js) 두 대가 실제 자리의 캐릭터를 당겨 잡는다. 사선이 열리면 마우스 이동과 터치 드래그로 [두 광선의 충돌점](../src/clash-field.js) 주위를 돌거나 높이를 바꾼다. 광원은 석판과 캐릭터에 함께 적용하고 [두 발의 접촉 그림자](../src/sole-contact.js)는 현재 그림의 아래 윤곽과 떠오른 높이로 계산한다.
- 광선 대결이 성립하면 거북왕이 필드 바깥쪽으로 물러난다. 기본 시점은 피카츄를 왼쪽 아래에 크게 잡는다. 수동 회전 중에는 [그림과 광선](../src/clash-camera.js)이 같은 방향을 쓰고, 대결 중 거대형을 투명하게 뚫지 않는다.
- [거대형 그림 정리](../tools/seat-shell.mjs)는 묶음 생성 때 17자세 × 8방향 × 4높이의 좌우 방향과 빈틈을 고친다. 원본 PNG는 유지한다. [포신](../src/gmax-turrets.js)과 [철벽 회전](../src/sprite-beats.js)의 중간 방향을 보정했다. [표시 코드](../src/sprites.js)는 높이 변경 시 같은 동작을 유지하고 피카츄에 주먹 변형이 들어가지 않게 한다.
- 이번 관련 검사 75개가 통과했고 공격 시각은 그대로다. [후퇴 지점](../tools/beam-clash.test.mjs)과 [시점](../tools/clash-field.test.mjs)을 검사했다. 인앱에서 일반형 승리와 거대형 승패, 수동 회전, 세로 화면 모의를 확인했다. 필드 효과를 뺀 회전 검수는 일반형 11개, 거대형 16개, 반사 후속 4개, 피카츄 16개를 높이별로 32장씩 기록했다. 실제 모바일 기기와 첫 전투부터 두 형태를 연속 완료하는 플레이는 미확인이다. 로컬 단일 HTML에만 반영했다.
- [공격 자세](../src/sprite-beats.js)는 기존 접촉 시각을 읽어 상체, 팔, 발 디딤, 반동을 제어한다. [2D 렌더러](../src/sprites.js)는 정면의 반동포권과 행진에서 기존 한쪽 팔을 골라 합성한다. 다른 각도는 기존 방향별 그림을 활용한다. [거대 포신](../src/gmax-turrets.js)은 몸과 같은 회전 단계를 따른다.
- AGY의 [한글 도트 글자](../src/gb-type.json)와 [6장씩 세 줄인 효과 시트](../sprites/companion/gmax/salvo-cels.png)를 사용한다. [재생 코드](../src/sprite-cels.js)가 포구 섬광, 먼지, 물보라를 전투 시간에 맞춘다. 공격음, 피해 및 패링 판정은 유지한다.
- [거대형 등포](../src/shell-battery.js)는 전장의 비사격 자세와 [광선 대결](../src/beam-scene.js)에서 등껍질 위쪽을 따라 배치한다. 정면은 가리고 사선에서는 뒤로 기울인다. 광선은 입에서 나간다. 4개 높이 × 7개 방향 × 12개 자세에서 포좌 누락과 5도트 이상 분리된 신규 조각이 없었다. 관련 검사 30개가 통과했고 공격 시각 목록은 동일하다.
- 포격 중에는 [독립 포신 16개](../src/gmax-turrets.js)가 조준과 반동을 맡는다. 일제 사격·레이저포·메아리포·포격전은 [등 방향](../src/sprite-beats.js)을 먼저 맞춘다. 전방위 사격은 몸을 넣고 회전한다. 가려진 포의 섬광과 충전 입자는 숨겨도 투사체와 피격 경고는 유지한다.
- [필드 포획](../src/gb-capture.js)은 마지막 카메라와 전장을 유지하며 상대를 빛가루로 바꾼다. AGY의 [볼 두 장](../src/gb-ball.json)을 사용한다. [같은 시계](../src/capture-time.js)에서 착지, 3회 흔들림, 잠금, 성공 문구와 [효과음](../tools/audio/capture/context.json)을 제어한다. 볼이 흔들린 뒤 24fps에서 16장, 19장, 22장씩 멈춘다. 승리 후 7.125초에 잠금과 별빛, 7.5초에 성공 문구와 승리 음악이 나온다. 2D판의 재대결은 문구가 다 나온 뒤 버튼, Enter, Space, Backspace로 시작한다.
- 직전 포획 검수에서는 관련 검사 78개와 공격 시각 대조를 마쳤다. 이번 필드 수정 후에는 결투, 포획, 공격 자세, 거대형 도트, 전장 깊이와 픽셀 효과에 한정해 검사 42개가 통과했다. 단일 HTML에서 시작 버튼부터 결투까지 확인했다. 별도 검수 페이지에서는 치명 피해 이벤트를 넣어 일반형, 거대형, 근접, 세로 화면의 포획과 재대결을 확인했다. 처음부터 직접 보스를 격파하는 검사는 하지 않았다.
- 물대포나 곡사 시트를 교체하면 [포구 측정](../tools/measure-sprite-ports.mjs)을 실행해 표준 출력과 [현 좌표](../sprites/companion/tripo/muzzle-cells.json)를 비교한 뒤 갱신한다. 화면에서 보이는 포구는 원화에서 측정하고 가린 쪽은 [기존 좌표를 투영](../src/sprite-fist.js)한다.
- 검수는 [자세와 시트 검사](../tools/sprite-beats.test.mjs), 권투, 거대형, 포격, 패링, 물대포 검사와 브라우저 실행을 포함했다. 1280×720 및 390×844에서 구도와 대사를 확인했다. 24fps 비교 영상은 소리를 제외한 연속 잽, 반동포권, 행진, 일제 사격, 전방위 사격, 메아리포 여섯 구간이다. 실제 모바일 기기와 모든 시점의 전 프레임은 미확인이다.

### 도트 캐릭터와 3D 전장이 어울리는 조건

**결론은 피카츄의 표정과 거북왕의 자세를 원화에 맡기고, 빛이 닿는 방향과 바닥까지의 거리를 전장이 설명하게 하는 것이다.** 전투 중에는 주먹이 향하는 쪽과 바닥 경고를 함께 읽어야 한다. 원경의 명암을 줄이는 쪽을 택했고 화면 전체를 흐리는 효과는 넣지 않았다. 승리하는 순간에도 같은 돌바닥, 엄폐물, 카메라를 쓴다.

아래는 공개 자료로 표현 방식이나 제작 의도를 대조할 수 있었던 사례다. 시리즈와 합본은 묶었고, 다른 구현 방식이 섞인 비교작은 따로 구분했다. 전 세계 출시작의 전수 목록은 아니다. 왼쪽 링크는 출처, 오른쪽은 포켓소울에 대한 판단이다.

| 작품과 자료 | 확인한 점 | 전투 화면에 내린 결정 |
| --- | --- | --- |
| [포켓몬스터 블랙·화이트의 그래픽](https://pokemondb.net/black-white)과 [마스다 준이치 발언](https://www.shacknews.com/article/75791/pokemon-dev-explains-why-the-series-hasnt-gone-3d-yet) | 배경에 입체감을 주면서 캐릭터 그림의 만화적인 매력을 중시했다. | 눈, 입, 등 무늬의 색차를 표면의 높이로 해석하지 않는다. |
| [카세트 비스트 개발자 인터뷰](https://www.pockettactics.com/cassette-beasts/interview) | 3D 환경에서 2D 몬스터의 통일감과 높이가 있는 탐험을 함께 살렸다. | 전투에서 포획으로 이어질 때도 높이, 착지, 가림을 같은 월드에서 처리한다. |
| [라그나로크 온라인 프리뷰](https://classic.rpgfan.com/previews/ro/ro.html) | 회전과 확대가 가능한 폴리곤 필드에 거리별로 스프라이트를 표시한다. | 볼과 발밑 그림자까지 실제 전투 카메라의 투영을 기준으로 한다. 작은 볼에는 최소 도트 수를 보장한다. |
| [그란디아](https://www.mobygames.com/game/5751/grandia/) · [제노기어스](https://www.mobygames.com/game/4154/xenogears/) | 3D 공간과 작은 캐릭터 그림을 결합한 초기 사례다. | 캐릭터가 작을 때도 밝은 윗면과 어두운 접점을 분리한다. |
| [파이널 판타지 택틱스 제작진](https://www.destructoid.com/ff-tactics-the-ivalice-chronicles-devs-explain-how-the-team-kept-it-authentic-yet-appealing-to-new-fans/) · [마계전기 디스가이아](https://rpgamer.com/review/disgaea-hour-of-darkness-review-2/) · [디스가이아 DS](https://www.pocketgamer.com/disgaea-ds/review/) | 입체 지형과 캐릭터 도트가 서로 다른 정보를 전달한다. | 피격 범위는 지면에 남기고 접지 그림자가 공격 경고를 덮지 않게 한다. |
| [백영웅전 제작진](https://nintendoeverything.com/interview-eiyuden-chronicle-devs-on-how-the-game-came-to-be-art-style-making-a-unique-rpg-more/) · [스타 오션 더 세컨드 스토리 R 제작진](https://game.watch.impress.co.jp/docs/interview/1532119.html) | 도트 특유의 감정 표현과 3D 배경의 조합을 작품별로 조율했다. | 형태를 새로 만들지 않고 원화 주변의 빛과 배경 대비를 조절한다. |
| [옥토패스 트래블러 개발 발표](https://business.4gamer.net/article/1810/18101801/) · [옥토패스 트래블러 0 소개](https://na.store.square-enix-games.com/octopath-traveler-0) | 1편의 기술 발표에서는 도트에 법선과 반사를 적용해 동적 명암을 만들었다. | 원화의 알파 경계로 기울기를 추정하고 외곽 바로 안쪽의 빛만 강조한다. |
| [옥토패스 트래블러 II 개발자 인터뷰](https://www.unrealengine.com/developer-interviews/octopath-traveler-ii-builds-a-bigger-bolder-world-in-its-stunning-hd-2d-style) · [트라이앵글 스트래티지 제작진](https://nintendoeverything.com/triangle-strategy-devs-on-how-the-game-uses-accurate-hd-2d/) | 큰 카메라 회전과 자유 회전에서 그림이 버티는지 따로 검토했다. | 좌우 반전된 그림은 광원 방향까지 뒤집히지 않게 보정한다. 포획은 구도를 다시 잡지 않는다. |
| [라이브 어 라이브](https://blog.playstation.com/?p=378606) · [드래곤 퀘스트 I & II](https://na.store.square-enix-games.com/dragon-quest-i-_-ii-hd2d-remake) · [드래곤 퀘스트 III 제작진](https://blog.playstation.com/2024/11/08/dragon-quest-iii-hd-2d-remake-interview-how-the-classic-rpg-was-revamped-for-its-ps5-debut/) | 같은 HD-2D 형식에서도 배경의 초점과 선명도는 다르게 설계한다. | 먼 탑과 아치 사이에 차가운 안개를 두고 전투 바닥과 포구는 선명하게 유지한다. |
| [엘리엇의 천년 이야기 제작진](https://www.square-enix-games.com/zh_TW/news/the-adventures-of-elliot-the-millennium-tales-interview) · [컬트 오브 더 램 개발자 인터뷰](https://unity.com/blog/games/recipe-behind-smash-hit-cult-of-the-lamb) | 내려다보는 각도 및 스프라이트 배치를 실제 카메라에서 조정한다. | 가로뿐 아니라 세로에서도 검수한다. 가로 최소 칸 수 때문에 세로에서 볼이 길어지는 문제를 고쳤다. |
| [타이니킨 개발진](https://www.cnc.fr/jeu-video/actualites/comment-le-studio-splashteam-joue-sur-la-nostalgie-avec--tinykin_1893268) · [돈 스타브 공식 소개](https://support.klei.com/hc/en-us/articles/360029554792-What-is-Don-t-Starve) | 입체 배경에 평면 캐릭터를 세우는 방식 자체를 미술 스타일로 활용했다. | 그림의 실루엣을 보존하고 발 밑의 어두운 면으로 땅과의 거리를 전달한다. |
| [문 리더 기술 분석](https://jettelly.com/blog/breaking-down-moon-reader-s-2-5d-pixel-art-style) | 구성 부위의 깊이를 이용해 외곽선을 처리한다. | 기존 깊이 버퍼를 이용해 포획 이펙트에 앞뒤 관계를 준다. 신체 부위별 깊이 맵 생성은 보류했다. |
| [나이트메어 리퍼 개발자 인터뷰](https://80.lv/articles/nightmare-reaper-how-an-indie-studio-created-a-retro-inspired-fps-game) · [워해머 40,000 볼트건 2 아트 인터뷰](https://www.creativebloq.com/3d/video-game-design/warhammer-40-000-boltgun-2s-lead-artist-reveals-how-they-made-pixel-art-feel-authentically-retro) | 전자는 스프라이트의 방향과 범프 맵을, 후자는 8방향 시트 및 법선과 차폐 맵을 설명한다. | 몸과 분리된 포신도 동일한 셰이더로 조명한다. 원화를 다시 굽지 않고 현재 칸 내부만 읽는다. |

표현 범위가 다른 비교작도 참고했다. [페이퍼 마리오 스티커 스타](https://iwataasks.nintendo.com/interviews/3ds/papermario/0/1/)와 [버그 페이블즈](https://store.epicgames.com/news/bug-fables-is-a-paper-rpg-that-stands-toe-to-toe-with-its-aaa-inspiration?lang=en-US)의 종이 표현, [슈퍼 페이퍼 마리오](https://www.nintendo.com/en-gb/News/2007/Interview-Super-Paper-Mario-249673.html)의 차원 전환은 이번 결투의 목표와 거리가 있다. [실크 앤 소로우의 배경 시차](https://jettelly.com/blog/the-2d-sprites-behind-silk-sorrow-s-3d-look)는 여러 겹의 그림으로 깊이를 만든다. 포켓소울의 기둥과 아치는 이미 실제 입체 구조여서 대기 색의 차이로 층을 나눴다.

### 전장 렌더링 근거와 구현 범위

1. [픽셀 아트 법선 생성법 6종 비교 연구](https://arxiv.org/abs/2212.09692)는 원화 명암에 따라 내부 노이즈가 생길 수 있다고 정리했다. [DynaPix 연구 포스터](https://yaksoy.github.io/papers/SIG22b-DynaPix.pdf)는 픽셀화한 이미지와 법선의 일관성을 다룬다. 이번 [조명 코드](../src/panel-light.js)는 신경망이나 별도 텍스처 없이 구현했다. 현재 칸의 상하좌우를 1도트와 3도트 또는 5도트 두 거리에서 읽고, 화면의 오른쪽 방향과 위쪽 방향으로 기울기를 만든다. 캐릭터 내부 굴곡 전체를 복원하는 방식은 아니다.
2. [그림자의 움직임과 깊이 지각 실험](https://www.cns.nyu.edu/csh/csh04/Articles/Kersten-etal-97.pdf)과 [회전하는 빌보드의 그림자 분석](https://tw0catsgames.com/update/2023/11/06/perfecting-unitys_billboard_shader_for_hd2d_01.html)을 참고했다. [석판 셰이더](../src/ashen-court.js)는 기존 방향성 그림자에 캐릭터의 높이와 크기에 맞춘 접지 음영을 더한다. 공중에서 폭은 넓어지고 중심은 옅어진다. 그림자가 깔린 젖은 부분은 반사도 함께 낮춘다. 화로 8개의 빛 번짐은 한 번에 그리며 앞에 있는 물체의 깊이와 재질 정보는 유지한다.
3. [전장](../src/world3d.js)과 [픽셀 효과](../src/world-pixels.js)는 [같은 격자 높이](../src/handheld.js)를 쓴다. 세로 390×844에서 기본 160×240 격자는 약 160×347이 된다. 지나치게 긴 화면에서는 높이를 480칸으로 제한하고 가로 칸 수를 맞춘다. 실제 기기 성능은 미측정이다.
4. [포획 경로](../src/capture-trajectory.js)는 마지막 장면의 카메라와 상대의 발밑을 기준으로 한다. 피카츄와 가려질 때는 볼이 옆으로 떨어지게 한다. 상대의 마지막 몸 그림에서 빛가루를 뽑고 볼과 가루를 전장의 깊이 버퍼에 그린다. 성공 문구와 재대결 버튼은 별도 투명 화면에서 위아래를 선택한다. 무늬가 움직이는 팔과 독립 포신까지 입자 하나하나가 추적하지는 않는다.

## 조작과 시점

- 모바일 대결은 [가로 화면 좌표](../src/game-view.js)를 쓴다. 시작할 때 가능하면 전체 화면과 가로 잠금을 요청한다. 세로로 남는 브라우저에서는 화면을 90도 돌리고 카메라와 스틱 입력 축도 맞춘다.
- [터치 조작](../src/touch.js)에서 왼쪽 스틱의 안쪽은 걷기, 바깥쪽은 달리기다. [입력 처리](../src/drive.js)는 반경 16% 안에서 정지하고 73%에서 달리기 시작, 59% 미만에서 걷기로 돌아간다. 빈 곳을 끌면 시점이 돌아간다. 락온과 충전은 스틱 위에 있다.
- 오른쪽의 약공격·강공격·구르기·패링과 그 위 포션은 기존 전투 판정을 쓴다. 옵션을 열거나 화면 방향을 바꾸면 남아 있던 터치가 해제된다.
- 데스크톱에서 `?touch=1`로 미리 볼 수 있다. [입력 검사](../tools/touch.test.mjs)와 브라우저의 휴대폰·태블릿 크기에서 확인했다. 실기기의 방향 잠금과 여러 손가락을 함께 쓰는 감각은 미확인이다.

- 게임 화면을 처음 좌클릭하거나 WASD 또는 방향키로 이동하면 브라우저에 마우스 고정을 요청한다. 첫 좌클릭으로는 공격하지 않는다. 이후 버튼을 누르지 않고 마우스를 움직이면 좌우 회전과 상하 시점 조절이 된다. 휠을 굴리면 거리가 바뀐다.
- Q 또는 휠 클릭으로 적을 락온하면 카메라가 적을 따라간다. 다시 누르면 자유 시점으로 돌아온다. 마우스를 움직여도 시점이 그대로면 먼저 락온 표식을 확인한다.
- 자유 시점에서 일반 거북왕이 피카츄와 카메라 사이에 들어오면 카메라가 물러난다. 두 형태 모두 피카츄를 가린 부분에만 [원형 투명 효과](../src/hero-window.js)를 적용한다. 가운데는 비우고 반경의 바깥 30%에서 보스의 도트를 점점 촘촘하게 남긴다. [시점 검사](../tools/boss.test.mjs)에서 화면 비율과 시점에 따른 위치와 반경을 확인한다.
- Esc 또는 H로 커서를 풀고 옵션을 연다. 대결은 이때 멈춘다. 메뉴 밖 게임 화면을 클릭하면 공격 없이 복귀한다. 다른 창으로 넘어가면 고정과 이동 입력이 해제된다.
- 고정이 제한된 브라우저에서는 화면 안의 마우스 이동으로 시점을 돌린다. 이때 화면 경계를 넘는 연속 회전은 제한된다. 터치 조작과 모델 비교용 드래그 경로는 별도로 둔다.
- 옵션 안의 그래픽 설정에서 카툰, 도트, 3D 캐릭터 표현을 고른다. 거북왕 조작은 위 전용 링크를 이용한다. F2는 캐릭터 표현, P는 도트 해상도, 9는 정지와 재개다.
- 게임은 1배속이다. 캐릭터 동작은 초당 12장, 방향은 15° 단위로 표시한다. 카메라는 연속으로 움직인다. 별도 검수에만 주소의 `speed`, `fps`, `angleStep`을 쓴다.

## 전투 시작과 음악

[분할 화면](../src/faceoff.js)은 환경음과 함께 기다린다. 전투 시작을 누르면 첫 곡이 시작되고 말풍선 이후 시점이 합쳐진다. 거다이맥스 때는 [새 편곡](../tools/audio/music/context.json)을 미리 준비하고 포효에 맞춰 재생한다. [메아리포 연습](https://dakrdong.github.io/PoketSoul/?pattern=echo&rhythm=B)에서는 첫 키 입력 후 확인한다.

[오디오 재생기](../src/sound.js)는 거다이맥스 도입 14.0625초를 한 번 들려주고 이후 60.46875초만 반복한다. 인앱 브라우저에서 44.1kHz와 48kHz로 각각 141초를 렌더했다. 두 번의 반복 경계에서 전후 3초씩 파형이 일치했고 48kHz로 연결부를 들었다. 실제 모바일 기기와 블루투스 출력 지연은 미확인이다.

재현하려면 SynthDive와 FFmpeg를 설치한 환경에서 [편곡](../tools/audio/music/champion/arrange.py)에 새 세션 폴더와 사용자가 제공한 MP3 경로를 순서대로 넘긴다. [믹스](../tools/audio/music/champion/master.py)에는 그 세션 폴더와 새 출력 폴더를 넘긴다. 원본 MP3는 저장소에 포함하지 않는다. 배포용 파일은 `citadel-champion.mp3`다.

## 입력별 동작

| 입력 | 피카츄 | 거북왕 |
| --- | --- | --- |
| 좌클릭 또는 J | 기본 5연타 | 권투 4연타 |
| 우클릭 또는 U | 단독 강공격 연계 또는 전기 마무리 | 강타·어깨치기 |
| Space | 방향 회피 | 껍질 구르기 |
| F | 금빛 신호에 맞춰 패링 | 철벽·반격 |
| E | 전력 충전 | 물대포. 0.22초 이상 충전하면 강화, 0.45초에 자동 발사 |
| R | 대결에서 물약 | 하이드로펌프 |
| T / G | 응원 전환 / 공격 연출 전환 | 파도타기 / 껍질 필살기 |

## 제작 경로와 코드

초기 ComfyUI·AutoSprite 작업에서는 8방향과 4고도 시트를 제작했다. 시점에 따른 형태 차이와 모션 추가 비용 때문에 3D 모델로 옮겼다. 트리포와 Rokoko를 검토한 기록은 [초기 제작 문서](TRIPO_ROKOKO.md)에 있다. 지금 게임은 트리포 기반 모델에 영상에서 ActionMeshV2로 추출하고 보정한 동작을 연결해 게임용 GLB로 재생한다.

| 범위 | 현재 기준 |
| --- | --- |
| 모델 | [피카츄 36개 클립](../models/pikachu-actionmesh-game.glb), [거북왕 21개 클립](../models/blastoise-actionmesh-game.glb). 클립 수에는 대기와 이동 등도 포함된다. [거다이맥스](../models/blastoise-gmax-game.glb)는 [몸을 움직이는 뼈 8개](../src/gmax-rig.js)와 [포신 회전축 16개](../src/gmax-ports.js)를 쓴다. |
| 모션 | [피카츄](../src/actionmesh-field.js)와 [거북왕](../src/blastoise-field.js)의 동작 선택, [재생과 혼합](../src/actionmesh-playback.js), [타이밍](../src/actionmesh-timing.js) |
| 렌더링 | [잿빛 성소](../src/ashen-court.js), [3D 월드](../src/world3d.js), [피카츄 17색](../src/sprite-ink.js), [거북왕 21색](../src/blastoise-ink.js), [허수아비](../src/scarecrow3d.js). [빛줄기·안개·번짐](../src/souls-air.js)을 더한 화면을 도트 해상도에서 완성한 뒤, 도트 폭이 고르게 유지되도록 실제 화면 픽셀(세로 최대 1440)로 확대한다. 도트 모드의 색은 [배경용과 캐릭터용 팔레트](../src/souls-palette.js)에서만 고른다. 카툰을 끄면 캐릭터는 팔레트를 거치지 않는다. 물체 종류는 색 버퍼의 알파값으로 구분하므로 새 재질은 `souls-air.js`의 표식 규칙을 따른다. 셀 명암과 도트 해상도를 바꿔도 충돌 좌표는 유지된다. |
| 전투 효과 | [PixelFX](../vendor/pixelfx/LICENSE)로 그린 [도트별 깊이](../src/world-pixels.js)를 장면의 깊이와 비교한다. 물줄기는 구간별로, 파도는 삼각형별로 깊이를 보간한다. [전기 충전](../src/world-aura.js)과 [포신·주먹](../src/boxing-hand.js)은 월드 위치를 사용한다. [타격 궤적](../src/strike-geometry.js)을 월드 좌표로 그리고 [동적 광원](../src/battle-light.js) 중 가장 강한 6개까지 캐릭터와 바닥에 반영한다. 락온과 방어 불능 알림은 화면 앞에 유지한다. [두 겹으로 그리는 방식](../src/pixel-stage.js)은 2D판 전용이다. |
| 소리 | [배경음과 효과음 제작](../README.md#제작-기록) · [재생과 전투 시점](../src/sound.js) · [프로젝트 음향 기록](../tools/audio/audio-context.json). 반복 음원 양쪽에 0.12초씩 여유를 둔다. |
| 조작 | [게임 진입과 카메라](../src/main.js), [마우스 고정과 해제](../src/mouse-look.js), [입력 안내와 옵션](../src/page.template) |
| 판정 | [피카츄의 접촉점](../src/contact.js), [거북왕의 궤적과 물줄기](../src/turtle-contact.js), [직접 조작 기술](../src/blastoise-play.js), [보스 권투](../src/boxing.js) |

### 주요 변경 이력

| 커밋 | 변경 |
| --- | --- |
| `a0c27f2` · `46331cb` | 피카츄 모델과 초기 ActionMesh 클립 통합. 좌우 보행과 락온 이동 보정 |
| `47e1e41` | 거북왕과 거다이맥스의 원화·키프레임·영상 자료 추가. 거다이맥스는 현재 선택 캐릭터에 포함되지 않는다. |
| `afd0683` | 두 캐릭터의 실시간 3D 전투와 도트 팔레트 적용. 피카츄는 뒷발 접지, 목 뒤 접힘, 머리와 몸통 변형 및 앞구르기 보정 |
| `cbbcfc0` | 거북왕의 권투에서 팔을 뻗는 거리 개선, 셀 셰이딩 비교 옵션 추가 |
| `d8e3696` | 공격 궤적, 투사체 도착 시점, 착탄 위치와 피해 판정을 조정 |
| `3ff34eb` | 두 캐릭터의 마우스 고정, 자유 시점, 메뉴 복귀와 제한 환경 대응 |

## 전투 규칙

[3D 대결의 거다이맥스](BOSS_PATTERNS.md#거다이맥스)에서는 포신을 제외하고 발바닥부터 정수리까지 재서 몸 크기를 맞춘다. 물 캡슐이 불투명해진 1.93초에 두 모델의 키는 모두 6.63924m였다. 성장이 끝나면 기본 키의 두 배인 약 7.972m가 된다. [일반형](../src/hit-recoil.js)과 거대형 모두 실제 타격 위치로 진동 부위를 고정한다. [검사](../tools/gmax.test.mjs)에서 교체 시점의 높이와 부위별 반동, 돌진과 패링을 대조한다.

로컬 빌드에서 [변신과 전장 확장](../index.html?pattern=gmax), [엄폐 사격 연습](../index.html?pattern=arsenal&cover=1)을 바로 실행할 수 있다. 락온 중 거리를 좁히면 카메라가 올라간다. [렌더러](../src/world3d.js)는 피카츄의 깊이를 따로 읽어 앞을 가리는 거북왕 표면과 윤곽선을 함께 걷어 낸다. [근접 포격 연습](../index.html?pattern=arsenal&close=1)과 [반대 시점](../index.html?pattern=salvo&close=1&dir=4)에서 확인할 수 있다.

인앱 브라우저에서 일반 대결과 변신, 세 번의 돌진, 두 형태의 피격, 근접 가림과 세 포격을 확인했다. 포격별로 초당 24장씩 총 410장을 검사해 2.5배 넘게 늘어난 변이 없었다. 다른 기기와 모든 시점 조합은 미확인이다.

대결에서 피카츄의 체력은 100, 물약은 5개이고 한 번에 48을 회복한다. 거북왕의 체력은 3,200이며 절반이 되면 파도타기로 격노한다. 3D 대결에서는 20%에 변신하고 포효와 함께 새 체력 1,600을 얻는다. [거대형의 다섯 연계와 연습 주소](BOSS_PATTERNS.md#거대형의-다섯-연계)에 반동포권의 몸통 회전, 메아리포 충전 유지, 포격전의 0.14초 빔을 적용했다. 60Hz 전후 비교에서 세 패턴의 13회 접촉 프레임이 일치했다. 관련 검사 248개를 통과했다. 인앱 브라우저에서 패링 21회와 무대응 피격 17회를 확인했다. 소리 시점과 기기 확인 범위는 [음향 검증 기록](../tools/audio/audio-context.json)에 남겼다. [고정 순서 연습](https://dakrdong.github.io/PoketSoul/?mind=0)과 [보스 패턴별 대응](BOSS_PATTERNS.md)을 활용한다.

- 피카츄 기본 공격은 좌우 할퀴기, 회전 꼬리, 공중 올려치기, 급강하 착지 순서다. [현재 공격 정의](../src/attacks.js)에는 5타 뒤의 대지 방전까지 있다. 연계 단계별 전격 사거리는 발동 지점에서 1.80 / 2.25 / 2.65 / 3.20 / 3.50m다.
- [전력과 감전](../src/combat.js)은 기 모으기 0.1초당 1, 기본 적중 5, 연계 강공격 적중 10으로 관리한다. 전력 100에서 기본 10초간 강화되며 일반 공격과 연계 마무리는 피해가 30% 증가한다. 단독 강공격은 별도로 1.5배 배율과 적중에 따른 지속 시간 연장을 쓴다.
- 강화 기본 공격, 일반 전격 강공격, 강화 강공격의 감전 누적은 각각 5 / 10 / 15다. 감전 100이면 5초 마비된다. 전기 피해 없이 5초가 지나면 이후 5초 간격으로 5씩 감소한다.

### 이번 전투 변경과 검수

- 피카츄의 유지 가드를 없애고 회피와 패링을 분리했다. 실패하면 0.55초간 재입력이 막힌다. 붉은 방패로 예고한 타격은 금빛 신호가 없으며 패링할 수 없다. F를 누르면 준비 동작에 맞춰 전기 배리어가 잠깐 보인다. [연속 공격](BOSS_PATTERNS.md#연속-패링의-박자) 중에는 박자를 유지하고 [꼬리 패링](BOSS_PATTERNS.md#꼬리-패링의-빛과-소리)의 빛과 소리를 실제 접촉에 맞춘다. 피격에는 밀려남과 넘어짐을 추가했다.
- 경계에 닿으면 접촉 위치를 밝히고, 강화 효과는 호박색으로 구별한다. 거북왕은 고개로 추적하고 큰 각도는 잰걸음으로 좁힌다. [철벽 반격](BOSS_PATTERNS.md#철벽-반격)은 충전을 2초로 줄였고, 철벽을 흘려보내면 기존 박자대로 회오리로 이어진다. 반격과 패링 신호 관련 검사 12개를 통과했다. 급강하는 지상에서 3초 충전하고 상승하며 바로 선 뒤 정점에서 즉시 시작한다.
- [전역기](../src/deluge.js)는 체력 70%와 30%에 발동한다. [엄폐 연습](../index.html?pattern=deluge)은 R로 재시작한다. 시작 후 8초 안에 E로 문양 한 곳을 60~80% 채워 둔다. 거북왕이 5초간 기를 모으는 동안 누적 10초를 채우고 3초 분사가 끝날 때까지 7초짜리 벽 뒤에 머문다. [월드 셰이더](../src/sanctuary-fx.js), [입자](../src/deluge-fx.js), [판정 검사](../tools/deluge.test.mjs)를 함께 관리한다.
- SynthDive 작업에서는 [사용자가 정한 음향 방향과 검증 범위](../tools/audio/audio-context.json)를 먼저 읽는다. 로컬 `artifacts/sound-RmCGNb/run.sh`에 WAV 원본 네 개의 위치와 재현 명령이 있다. 저장소 루트에서 `bash artifacts/sound-RmCGNb/run.sh <새 폴더명> --only parry`로 개별 효과를 다시 만든다. 이전 전역기 검사 8개와 전투·깊이·시점 관련 검사 53개를 통과했다. 인앱 브라우저에서 문양 충전 68% 유지, 엄폐 시 체력 100, 직격 시 25를 확인했다.
- [포신과 허리 회전](../src/turtle-aim.js)은 런타임 스킨에서 포신 전체를 한 축으로 묶고, [상하 추적](../src/actionmesh-playback.js)은 각 동작의 목 위치와 현재 피카츄 높이를 쓴다. [곡사 연습](../index.html?pattern=barrage)에서 포신·낙탄·내려찍기, [중거리 연습](../index.html?pattern=hydro)에서 두 포신과 입의 방향을 확인한다. [물보라](../src/water-motion.js)는 바닥과 석벽을 구분한다. 모델 검사 10개와 포격·시점·패링 관련 검사 28개를 통과했다. 직접 확인한 화면은 인앱 브라우저의 기본 3D 도트 모드다.
- 파도타기 연습에서 `?pattern=surf&speed=1&profile`로 월드 이펙트 처리 시간을 측정했다. 인앱 브라우저 828×989, 첫 240프레임 제외 후 720프레임 중 25ms 초과는 14회에서 0회로 줄었다. 세 구간의 이펙트 CPU 시간 95백분위는 각각 16.3·18.9·18.5ms에서 2.2·1.6·3.3ms로 줄었다. 다른 기기와 브라우저는 미확인이다.
- 3D 월드의 화면 표현을 제한 색 도트와 역광 중심으로 바꿨다. 1024×768 화면을 도트 단위(세로 192줄)로 뽑은 색 수는 381~623개에서 대체로 51~109개로 줄었다. 파도가 치는 순간은 물 효과가 섞여 964개에서 394개다(1920×1080). 1920×1080(배율 2)에서 300프레임씩 잰 GPU 시간 중앙값은 도트 모드 3.69→4.29ms, 도트 끔 4.29→6.92ms다. M3 Pro의 인앱 브라우저 한 대에서 잰 값이며 다른 기기는 미확인이다. 기본 대결, 하이드로펌프, 파도타기, 거다이맥스, 거북왕 직접 플레이, 세로 화면과 카툰·도트 끔을 눈으로 확인했다. [팔레트 검사](../tools/souls-look.test.mjs) 3개를 추가했다.
- 피카츄 외곽선은 거리에 따라 옅어진다. [3D 월드](../src/world3d.js)의 `uLine`이 피카츄 한 단위의 도트 수(36~62)로 굵기를 정하고, 멀면 안쪽 갈색 한 겹을 빼고 바깥 한 도트를 배경과 섞으며 주름선은 황갈색으로 바꾼다. 멀리서 깊이 차이만으로 생기던 거짓 주름선도 걸러낸다. 카메라 앞에서 투명해진 거북왕은 외곽선도 그리지 않는다. 세로 192·240·320줄, 기존 3D, 도트 끔에서 가까운 거리와 최대 거리를 확인했다.
- 거북왕 직접 플레이가 검은 화면으로 멈추던 오류와 거다이맥스 포신 덮개의 셰이더 컴파일 실패를 고쳤다. 둘 다 화면 표현 변경 전 빌드에서도 재현됐다.

## 타격 판정 검수 기록

[플레이어 타격 검사](../tools/contact.test.mjs)는 기본·강공격과 직접 조작 거북왕의 공격 목록을 순회한다. 정면 명중과 사거리 밖에서 피해가 발생한 장에만 같은 대상의 타격 신호와 유효한 접촉 좌표가 한 번 나오는지 확인한다. 새 기술의 방향과 거리가 기본 배치와 다르면 해당 장면을 추가한다. 보스는 [형태별 패링 검사](BOSS_PATTERNS.md#꼬리-패링의-빛과-소리)를 따른다.

피카츄, 직접 조작 거북왕, 보스 거북왕의 기본 32장면과 껍질 근접 2장면을 비교했다. 0.25배속에서 화면 60Hz에 해당하는 게임 시간 1/240초 간격으로 수정 후 22,373프레임을 기록했다. 아래는 각 시험 배치에서 관측한 값이다. 거리와 시작 자세에 따라 적중 시각은 달라진다.

| 장면 | 수정 전 | 수정 후 |
| --- | --- | --- |
| 피카츄 1.85m 기본 연계 | 4회 적중 | 5회 적중. 시작 후 약 112 / 367 / 712 / 1,104 / 1,592ms |
| 거북왕 물대포 6.8m | 296ms | 500ms에 물줄기 도착과 함께 적중 |
| 충전 물대포 7.2m | 662ms | 862ms |
| 파도타기 5m | 첫 적중 1,042ms | 1,333 / 1,717 / 2,192ms에 세 번 적중 |
| 철벽 반격 | 접촉 높이 2.61m | 0.97m |

직선타는 주먹별 좌우 경로를, 회전 꼬리는 목표 방향을 지나는 시각을 확인한다. 발사 뒤 구르기로 후속 동작을 취소해도 이미 날아간 물줄기는 유지된다. 이 수치는 시뮬레이션 로그와 표본 이미지를 비교한 결과다. 모든 카메라 각도를 영상으로 검수한 기록은 아니다. 검수 전용 HTML과 이미지는 정리했으며 위 수치와 자동 검사는 보존했다.

## 최종 파일 구성

- [index.html](../index.html)은 오프라인에서도 실행되는 단일 번들이다. [sprite.html](../sprite.html)은 그 파일의 2D 모드를 여는 바로가기다. 배포판도 같은 주소 규칙을 쓴다.
- 피카츄와 거북왕의 ActionMesh 게임 모델 2개, [거다이맥스 경량 모델 제작 도구](../tools/prepare-gmax.py)로 준비한 모델 1개와 실제로 쓰는 도트 시트를 유지한다. 이 도구의 입력인 `models/blastoise-gmax.glb`와 다른 거북왕 원본 2개는 GitHub의 파일당 한도(100MB)를 넘어 [릴리스](https://github.com/dakrdong/PoketSoul/releases/tag/blastoise-originals)에 둔다. `models/`에 내려받아 쓴다. 예전 3D 비교 모델, AGY 시안, 중간 프레임, 테스트 페이지와 임시 빌드는 제거했다. 과거 자료를 참조하는 제작 도구는 [정리 전 소스](https://github.com/dakrdong/PoketSoul/tree/d8e3696)에서 원본과 함께 확인한다.
- [피카츄 33개 동작 영상](../raw/actionmesh/motions)과 [거북왕 16개 영상](../raw/blastoise/motions/v2), 모션 관련 추가 영상과 원본 목록을 유지했다. 검수용 영상은 로컬에 보존한다. 영상은 공개 게임 빌드에 포함하지 않는다.
- 로컬 단일 파일은 약 94.5MB다. [모델 압축](../tools/pack-model.mjs)으로 게임 모델 3개 합계가 16.80MB에서 9.76MB로 줄었다. 빌드 중 [실제 로더](../src/asset.js)로 압축을 풀어 원본과 바이트 단위로 대조한다. PNG에서 WebP로 변환한 그림은 디코딩 후 RGBA 값을 대조한다. 공개판은 분할 파일로 구성하며 전체 배포 크기와 최초 접속 때 전송되는 양은 다르다.

## 빌드와 배포

1. Git으로 저장소를 복제하고 Git LFS로 단일 HTML을 받는다. 소스 빌드에는 Python 3와 Pillow가 필요하다. 새 환경에서는 `npm.cmd ci`로 의존성을 설치한다.
2. `node tools/build.mjs`로 단일 `index.html`을 다시 만들고 `npm.cmd test`를 실행한다. 정리 당시에는 283개를 통과했다. 이번 로컬 변경은 영향받은 경로만 확인했다. [깊이·방어막·광원 검사](../tools/world-pixels.test.mjs) 9개가 통과했다. 인앱 브라우저에서 기본 대결, 기본 공격 궤적, 하이드로펌프, 파도타기와 거북왕 직접 플레이를 확인했다. 음원 54개의 디코딩과 반복 구간 7개의 이음매를 확인했다. 모든 기술과 카메라 각도의 조합은 미확인이다. 기존 걷기 비교 1개는 원격 기준 커밋 `08a6536`에 `tools/actionmesh/flow_walk.csv`가 없어 미확인이다. [모델 번들 검사](../tools/actionmesh.test.mjs) 2개는 압축 전 GLB를 `index.html`에서 찾기 때문에 모델 압축 도입 뒤로 실패한다. 구형 모델에만 있던 관절 이름과 이전 원화에 의존하는 검사를 교체했다. [세 모델의 스킨과 기존 57개 클립](../tools/current-rigs.test.mjs), [발과 지면의 접촉](../tools/paw-travel.test.mjs), [정본 시트 전 프레임](../tools/anime-gait.test.mjs), [마우스 동작](../tools/mouse-look.test.mjs)을 확인한다.
3. `npm.cmd start`로 [로컬 게임](http://127.0.0.1:4317/)을 연다. 웹과 같은 분할 파일은 `node tools/build.mjs --web <새 폴더>`로 만들 수 있다. Python과 Pillow가 필요하다.
4. 변경 파일만 선별하고 단일 HTML이 LFS로 등록됐는지 확인한 뒤 `main`을 푸시한다. `npm.cmd run publish:web`은 작업 폴더의 소스를 다시 빌드해 `gh-pages`를 생성 파일 한 커밋으로 교체한다. [배포 스크립트](../tools/publish.mjs)의 커밋 메시지에서 원본 버전을 확인한다.
5. 공개 두 주소의 HTML이 같은 최신 앱 파일을 가리키는지, 해당 파일이 배포 브랜치와 일치하는지 확인한다.

### 재검수할 때

- 두 모드에서 첫 클릭과 키보드 시작을 각각 시험한다. 마우스 버튼을 놓고 상하좌우 회전, Q 전환, 기본·강공격, Esc, 옵션 밖 클릭, 다른 창으로 이동을 확인한다. 내부 브라우저에서는 고정 요청이 거절되어 화면 내 회전과 메뉴 복귀를 확인했다. 고정 성공과 비동기 해제는 자동 테스트에서 모의 이벤트로 검증했다. 실제 커서가 화면 가장자리를 넘어 계속 회전하는 체감은 고정을 허용한 일반 브라우저에서 확인할 항목이다.
- [권투 후 구르기](https://dakrdong.github.io/PoketSoul/?pattern=boxroll&speed=0.25)와 [어깨 연계](https://dakrdong.github.io/PoketSoul/?pattern=boxspin&speed=0.25)를 비교한다. 모델이나 모션을 교체하면 [접촉](../tools/contact.test.mjs), [권투](../tools/boxing.test.mjs), [재생](../tools/actionmesh-playback.test.mjs) 테스트와 1배속 플레이를 같이 확인한다.
