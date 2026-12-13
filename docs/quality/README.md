# 생성 품질 진단과 Space 비교

**문제**: 상의만 골랐는데 바지와 신발까지 줄무늬로 바뀌고 손이 사라졌다.
2026-12-13, 시연 준비 중 발견.

쓴 입력은 demo 계정의 마지막 생성과 같다 (읽기만 했다).

| | 파일 | 크기 |
| --- | --- | --- |
| 내 사진 | `input-person.jpg` | 506 × 1438 (약 1:2.84) |
| 내 사진(3:4로 맞춘 것) | `input-person-3x4.jpg` | 768 × 1024 |
| 상의 | `input-garment.jpg` | 1030 × 1352 |

사진 속 사람은 **검은 긴팔 + 남색 와이드 데님 + 검은 신발**을 입고 있고,
입히려는 옷은 **회색·검정 줄무늬 긴팔**이다.

## 1. 파라미터는 문제가 아니었다

`@gradio/client`는 이름을 붙인 객체를 받으면 Space가 알려준 파라미터 이름으로
순서를 맞추고, 이름이 틀리면 **에러를 낸다**(`map_data_to_params`). 실제로 큐에
올라가는 본문을 찍어 확인했다 (`scripts/diag-leffa.mjs`):

```
보낸 이름 인자: {"ref_acceleration":false,"step":30,"scale":2.5,"seed":42,
                "vt_model_type":"viton_hd","vt_garment_type":"upper_body","vt_repaint":false}
전송된 data(순서대로):
  [0] {url: …사람 사진…}   [1] {url: …옷 사진…}   [2] false
  [3] 30   [4] 2.5   [5] 42
  [6] "viton_hd"   [7] "upper_body"   [8] false
```

Space가 알려준 순서(`view_api`)와 정확히 같다. **`viton_hd` / `upper_body`가
그대로 들어간다.**

## 2. 진짜 원인: 마스크가 전신으로 잡힌다

`01-leffa/mask.png`를 보면 바꿀 영역이 **상체 + 양다리 + 신발**까지 하나로
잡혀 있다. Leffa는 사람 파싱 결과로 마스크를 만드는데(`get_agnostic_mask_hd`),
검은 상의와 남색 바지, 검은 신발이 이어져 있어 **한 덩어리로 본 것**이다.
그 영역을 전부 다시 그리니 바지도 줄무늬가 되고 손도 지워졌다.

파라미터로 고칠 수 있는 문제가 아니다.

## 3. 그리고 원본 비율에서는 아예 실패한다

Space들은 사람 사진을 768 × 1024에 맞춰 쓴다(`resize_and_center`). 우리 사진은
1:2.84라 가로 768 중 **360px만 사람이고 나머지 408px이 흰 여백**이 된다.

원본 비율 그대로 보내면 **Leffa와 FitDiT 둘 다 에러**가 났다(포즈·사람 영역을
잡는 단계에서 깨진다). 표준 768 × 1024 샘플로는 Leffa가 14.2초에 잘 돌았으므로
Space 문제가 아니라 **입력 비율 문제**다.

→ 올릴 때 3:4로 맞추도록 고쳤다 (`src/lib/fit-photo.ts`).

## 4. Space 비교 (같은 입력, 같은 옷)

| Space | 결과 | 마스크 | 시간 | 라이선스 | 상의/하의 |
| --- | --- | --- | --- | --- | --- |
| **franciszzj/Leffa** | `01-leffa/result.png` — 바지·신발까지 줄무늬, 손 사라짐 | `01-leffa/mask.png` — **전신** | 15.5초 | **MIT** | 상의·하의 |
| **BoyuanJiang/FitDiT** ← 채택 | `02-fitdit/result.png` — 상의만 바뀌고 바지·신발·손 그대로 | `02-fitdit/masked.png` — **상체만** | 11.6초 (마스크 4.2 + 생성 7.3) | **CC BY-NC-SA 4.0 (비상업)** | 상의·하의 |
| zhengchong/CatVTON | 못 돌림 | - | - | CC BY-NC-SA 4.0 (비상업) | - |

`00-control/`은 표준 VITON-HD 샘플로 돌린 Leffa 결과다. Space가 정상이라는 것을
보이려고 남겨 둔다.

**CatVTON은 비교하지 못했다.** 2026-12-13 기준 Space가 `RUNTIME_ERROR` 상태라
호출 자체가 되지 않았다. 마스크를 upper/lower/overall로 고를 수 있어 후보로는
적절했지만 확인할 방법이 없었다.

## 5. 고른 것과 그 대가

기본 제공자를 **FitDiT**로 바꿨다. 바꿀 영역을 따로 만들고 상체에만 적용해서,
이 사진에서 유일하게 쓸 만한 결과를 냈다. 시간도 더 짧다.

대신 **라이선스가 MIT(Leffa)에서 CC BY-NC-SA 4.0(FitDiT)으로 내려간다.**
비상업 전용이라 수업 과제·시연에는 쓸 수 있지만 그대로 서비스할 수는 없다.
Leffa는 `VTON_SPACE=leffa`로 되돌릴 수 있게 남겨 뒀다.

FitDiT 결과에도 한계는 있다: 손 모양이 조금 뭉개지고 허리선에 자국이 남는다.
사람이 가로 768 중 360px만 차지하는 사진이라 더 좋아지기 어렵다. 더 나은 결과를
원하면 **사람이 화면을 더 채우는(3:4에 가까운) 사진**을 쓰는 게 가장 크게 작용한다.

## 다시 해보려면

```
node scripts/diag-leffa.mjs <사람 URL> <옷 URL> <저장 폴더> [upper_body] [viton_hd]
```

GPU를 쓴다. HF_TOKEN이 필요하다.
