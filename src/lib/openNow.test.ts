import { describe, expect, it } from 'vitest';
import { openStatus } from './openNow';

// 2026-12-22(화)·12-21(월) 등 한국 시간 기준 시각을 UTC로 만들어 사용
const kst = (y: number, mo: number, d: number, h: number, mi = 0) => new Date(Date.UTC(y, mo - 1, d, h - 9, mi));
const TUE_10 = kst(2026, 12, 22, 10);
const TUE_22 = kst(2026, 12, 22, 22);
const MON_10 = kst(2026, 12, 21, 10);
const SAT_17 = kst(2026, 12, 26, 17);
const SAT_19 = kst(2026, 12, 26, 19);
const SUN_10 = kst(2026, 12, 27, 10);

describe('openStatus', () => {
  const H1 = '화~금 09:00~21:00, 토·일 09:00~18:00(월·법정공휴일 휴관)';
  it('평일 운영시간 안/밖', () => {
    expect(openStatus(H1, TUE_10)).toBe('open');
    expect(openStatus(H1, TUE_22)).toBe('closed');
  });
  it('휴관 요일은 닫힘', () => expect(openStatus(H1, MON_10)).toBe('closed'));
  it('주말 시간대가 따로 있는 경우', () => {
    expect(openStatus(H1, SAT_17)).toBe('open');
    expect(openStatus(H1, SAT_19)).toBe('closed');
    expect(openStatus(H1, SUN_10)).toBe('open');
  });
  it('평일/주말 표기와 하이픈 구분', () => {
    expect(openStatus('평일 10:00-20:00, 주말 10:00-18:00(화요일·법정공휴일 휴관)', TUE_10)).toBe('closed'); // 화요일 휴관
    expect(openStatus('평일 10:00-20:00, 주말 10:00-18:00(화요일·법정공휴일 휴관)', SAT_17)).toBe('open');
  });
  it('슬래시로 나눈 시간대와 ~시 표기', () => {
    expect(openStatus('화~금 09:00~21:00 / 토~일 09:00~18:00, 월·공휴일 휴관', SAT_17)).toBe('open');
    expect(openStatus('평일 09~20시, 토 09~18시, 일 10~18시(월·법정공휴일 휴관)', SUN_10)).toBe('open');
  });
  it('요일 표기가 없으면 매일', () => expect(openStatus('09:00~18:00', SUN_10)).toBe('open'));
  it('해석할 수 없으면 null (추측하지 않음)', () => {
    expect(openStatus('하절기 평일 09:00~20:00, 동절기 1시간 단축', TUE_10)).toBeNull();
    expect(openStatus('둘째·넷째 주 토요일 10:00~16:00', SAT_17)).toBeNull();
    expect(openStatus('프로그램 운영 시', TUE_10)).toBeNull();
    expect(openStatus('22:00~02:00', TUE_22)).toBeNull();
    expect(openStatus(undefined, TUE_10)).toBeNull();
    expect(openStatus('', TUE_10)).toBeNull();
  });
});
