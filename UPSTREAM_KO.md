# 원본 Home Assistant 앱 설명

이 저장소는 [chiahsing/nest_hub](https://github.com/chiahsing/nest_hub)의 포크입니다. 원본 `__init__.py`와 Apache License 2.0을 보존했습니다. 아래는 원본 README의 한국어 설명입니다. 원본의 과거 시험 결과와 현재 관리자 앱의 검증 결과는 별개입니다.

Nest Hub는 대시보드 전용 기기는 아니지만 웹 화면을 표시하는 데 활용할 수 있습니다. 원본 스크립트는 기기 상태를 감시하고 설정한 조건에 따라 대시보드를 전송합니다. 원본 개발자는 Nest Hub 2세대에서 시험했으며, DashCast가 필요하다고 설명합니다. 대기 상태에서 약 10분 후 기본 화면으로 돌아가는 현상에는 선택적으로 ha-catt-fix를 사용했습니다.

## 설치

HACS에서 [pyscript](https://hacs-pyscript.readthedocs.io/en/latest/), [DashCast](https://github.com/AlexxIT/DashCast), 필요하면 [ha-catt-fix](https://github.com/swiergot/ha-catt-fix)를 설치합니다. `/config/pyscript/apps/nest_hub/`에 `__init__.py`를 넣고 다음처럼 설정합니다.

```yaml
apps:
  nest_hub:
    dashboard_url: !secret dashboard_url
    off_duration: 0
    entities:
      - media_player.nest_hub_study
```

## 설정 항목

| 항목 | 설명 | 기본값 |
| --- | --- | --- |
| dashboard_url | 전송할 대시보드 URL. 필수 | 없음 |
| entities | Nest Hub 엔터티 목록. 필수 | 없음 |
| enable_switch | 전송 사용 여부를 제어할 스위치 엔터티 | 없음 |
| off_duration | 꺼짐 상태가 이 시간(초) 이상 지속되면 전송. 음수면 비활성 | 10 |
| idle_duration | 대기 상태가 이 시간(초) 이상 지속되면 전송 | 180 |
| paused_duration | 일시정지 상태가 이 시간(초) 이상 지속되면 전송 | 180 |
| dark_theme | 해가 지면 적용할 전체 시스템 테마 | 없음 |
| light_theme | 해가 뜨면 적용할 전체 시스템 테마 | 없음 |
| boot_delay | 기기가 재연결된 뒤 전송까지 대기할 시간(초) | 20 |
| mute_before_recast | 다시 전송하기 전에 음소거 | true |
| restore_volume_level | 전송 뒤 음량 복원. 사전 음소거가 켜져 있어야 함 | true |
| recast_on_start | Home Assistant 시작 또는 스크립트 재로딩 시 전송 | true |

entities에는 엔터티 ID 문자열을 넣거나, entity_id를 포함한 개별 설정을 넣을 수 있습니다. 개별 설정은 공통 설정보다 우선합니다. off_duration을 0으로 설정하면 다른 용도로 쓰기 어려울 만큼 적극적으로 다시 전송할 수 있습니다.

```yaml
apps:
  nest_hub:
    dashboard_url: !secret dashboard_url
    off_duration: 0
    mute_before_recast: true
    restore_volume_level: false
    entities:
      - entity_id: media_player.nest_hub_study
        off_duration: 10
        restore_volume_level: true
      - media_player.nest_hub_living_room
```
