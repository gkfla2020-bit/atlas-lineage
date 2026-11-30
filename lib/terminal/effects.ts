/**
 * 명령 실행이 화면 밖으로 내는 효과. 엔진은 DOM을 모르므로 "무엇을 할지"만 남기고,
 * 웹 화면(components/Terminal1998.tsx)이 실제로 실행한다. SSH/telnet 어댑터는 무시해도 된다.
 * 엔진(engine.ts)이 이 타입을 다시 내보내므로 `from './engine'`으로 쓰던 곳은 그대로 둔다.
 */
import type { Lang } from '@/lib/types';

export type Effect =
  | { type: 'clear' }
  | { type: 'mode'; mode: 'modern'; year?: number; requestedAt?: number }
  | { type: 'lang'; lang: Lang }
  | { type: 'color'; theme: 'pc' | 'amber' | 'green' | 'ansi' }
  /** 방금 조회한 회사(spec 04, PR #68). TO 2026·상단 전환에서 그 회사를 선택한 채로 연다. */
  | { type: 'company-context'; companyKey: string }
  /** 원문 사이트를 새 탭으로 연다(웹 화면만; SSH/telnet은 주소만 보인다). 주소는 엔진이 확인한 것만. */
  | { type: 'open'; url: string }
  /** 서울경제 기사 전문을 터미널에 이어서 찍는다(웹 화면만, public/fulltext에 있을 때). */
  | { type: 'fulltext'; sourceId: string; withTitle?: boolean }
  | { type: 'crt'; on: boolean }
  /** 모뎀 접속음(lib/terminal/modem.ts). 웹은 소리를 내고 끝에 CONNECT 줄을 찍는다. SSH/telnet은 CONNECT 줄만 바로 찍는다. */
  | { type: 'dial' }
  | { type: 'microfilm'; eventId: string }
  /** 웹: 원문 대조 모달을 연다(spec 06 요구 5.3). 글자 화면은 엔진이 따로 찍는다. */
  | { type: 'compare' }
  | { type: 'bye' }
  /** 방문자가 STORY의 회선 끊김(1999-08-26, NO CARRIER) 화면을 봤다. 웹은 2026 Watch를 그다음 장부터 잇는다. */
  | { type: 'line-drop' }
  | { type: 'speed'; fast: boolean | null }
  /** 1998 타임머신 TUI가 켜지고 꺼진다(CRT 질감·시계 갱신용). */
  | { type: 'tui'; on: boolean }
  /** 시점 전환 잔광 0.08초. */
  | { type: 'flash' }
  /** Web Audio 레트로 소리. `cue`는 키 클릭·비프·모뎀·물줄기·GAP. */
  | { type: 'sound'; cue: 'click' | 'beep' | 'modem' | 'water' | 'gap' }
  /** 사운드 설정이 바뀌었다(상태 막대 표시용). */
  | { type: 'sound-state'; on: boolean }
  /** 텍스트 파일 내려받기(도트 프린터 보고서). */
  | { type: 'download'; name: string; text: string };
