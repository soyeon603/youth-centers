/**
 * 운영시간 문구(예: '화~금 09:00~21:00, 토·일 09:00~18:00(월·법정공휴일 휴관)')로 지금 운영 중인지 판단합니다.
 * 해석할 수 없는 문구(하절기/동절기, 격주, 예약제 등)는 추측하지 않고 null(알 수 없음)을 돌려줍니다.
 * 공휴일·임시휴관은 반영하지 못합니다.
 */
export type OpenState = 'open' | 'closed' | null;

const DAY_CHARS = '일월화수목금토';
const UNKNOWN = /하절기|동절기|방학|학기|째|격주|매월|예약|문의|협의|프로그램|계절|시즌|변동/;
const NOT_DAY_WORDS = /법정공휴일|공휴일|근로자의\s*날|요일/g;

const dayIndex = (ch: string) => DAY_CHARS.indexOf(ch);

/** '화~금', '토·일', '평일', '주말', '매일' … → 요일 번호(0=일). 해석 못하면 null */
function expandDays(spec: string): number[] | null {
  const tokens = spec.split(/[·,/\s]+|및/).filter(Boolean);
  const days = new Set<number>();
  for (const raw of tokens) {
    const t = raw.replace(/요일/g, '');
    if (t === '공휴일' || t === '법정공휴일') continue; // 공휴일은 반영하지 않음
    if (t === '평일') [1, 2, 3, 4, 5].forEach((d) => days.add(d));
    else if (t === '주말') [0, 6].forEach((d) => days.add(d));
    else if (t === '매일' || t === '연중무휴' || t === '상시') [0, 1, 2, 3, 4, 5, 6].forEach((d) => days.add(d));
    else {
      const range = t.match(/^([월화수목금토일])~([월화수목금토일])$/);
      if (range) {
        let d = dayIndex(range[1]);
        const end = dayIndex(range[2]);
        for (let i = 0; i < 7; i++) {
          days.add(d);
          if (d === end) break;
          d = (d + 1) % 7;
        }
      } else if (/^[월화수목금토일]$/.test(t)) days.add(dayIndex(t));
      else return null;
    }
  }
  return days.size ? [...days] : null;
}

type Range = { days: number[]; start: number; end: number };

export function parseHours(hours: string): { ranges: Range[]; closed: Set<number> } | null {
  if (!hours || UNKNOWN.test(hours)) return null;

  // 1) 휴관 요일 뽑고, 그 문구는 이후 해석에서 제거
  const closed = new Set<number>();
  const text = hours.replace(/([^,/()]*?)휴[관무]/g, (_m, before: string) => {
    const cleaned = before.replace(NOT_DAY_WORDS, ' ');
    for (const ch of cleaned.match(/[월화수목금토일]/g) ?? []) closed.add(dayIndex(ch));
    return ' ';
  });

  // 2) 시간 범위를 앞에서부터 찾고, 각 범위 앞의 글자를 요일 지정으로 해석
  const re = /(\d{1,2})(?::(\d{2}))?\s*[~\-–]\s*(\d{1,2})(?::(\d{2}))?\s*시?/g;
  const ranges: Range[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const spec = text.slice(last, m.index).replace(/[()]/g, ' ').trim();
    const days = spec ? expandDays(spec) : [0, 1, 2, 3, 4, 5, 6];
    if (!days) return null;
    const start = Number(m[1]) * 60 + Number(m[2] ?? 0);
    const end = Number(m[3]) * 60 + Number(m[4] ?? 0);
    if (!(end > start) || start >= 24 * 60 || end > 24 * 60) return null; // 자정을 넘기는 등은 해석하지 않음
    ranges.push({ days, start, end });
    last = m.index + m[0].length;
  }
  return ranges.length ? { ranges, closed } : null;
}

/** 한국 시간(KST) 기준으로 지금 운영 중인지 */
export function openStatus(hours: string | undefined, now: Date = new Date()): OpenState {
  if (!hours) return null;
  const parsed = parseHours(hours);
  if (!parsed) return null;
  const kst = new Date(now.getTime() + 9 * 3600 * 1000);
  const dow = kst.getUTCDay();
  const minutes = kst.getUTCHours() * 60 + kst.getUTCMinutes();
  if (parsed.closed.has(dow)) return 'closed';
  return parsed.ranges.some((r) => r.days.includes(dow) && r.start <= minutes && minutes < r.end) ? 'open' : 'closed';
}
