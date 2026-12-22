const SHORT_SIDO = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)$/;

/**
 * 원본 데이터에서 같은 말이 두 번 들어간 주소를 한 번만 남깁니다.
 * - "청군로 1270 청군로 1270" → "청군로 1270"
 * - "경상북도 안동시 경북 안동시 축제장길 20" → "경상북도 안동시 축제장길 20"
 */
export function cleanAddress(address: string): string {
  const t = address.replace(/\s+/g, ' ').trim().split(' ');
  if (t.length > 4 && SHORT_SIDO.test(t[2]) && t[3] === t[1]) t.splice(2, 2);
  return t.join(' ').replace(/(\S+(?:로|길) ?\d+(?:-\d+)?)(?: \1)+(?![\d-])/g, '$1');
}
