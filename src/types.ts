export type Feature =
  | 'cafe'
  | 'free_space'
  | 'wifi'
  | 'charging'
  | 'study'
  | 'counseling'
  | 'meeting_room';

export type CenterType =
  | 'youth_center' // 청소년수련관·수련원
  | 'culture_house' // 청소년문화의집
  | 'counseling' // 청소년상담복지센터
  | 'youth_hub' // 청년센터
  | 'young_adult_space' // 청년공간
  | 'dream_center'; // 꿈드림센터(학교 밖 청소년)

/** 센터 안의 이용 공간 한 곳 (한국청소년활동진흥원 청소년활동공간 데이터). 빈 항목은 시설이 적지 않은 값 */
export type Space = {
  name: string;
  /** 공간유형 (예: 스터디·독서실·북카페, 청소년카페·휴게라운지) */
  kind: string;
  floor?: string;
  target?: string;
  /** 자유이용 / 사전예약·대관 / 회원제·등록제 / 프로그램 참여 시 */
  mode?: string;
  /** 무료 / 유료 / 일부유료 */
  fee?: string;
  hours?: string;
};

export type Center = {
  id: string;
  name: string;
  type: CenterType;
  address: string;
  sido: string;
  sigungu: string;
  lat: number;
  lng: number;
  phone?: string;
  homepage?: string;
  hours?: string;
  /** 공간별 이용 안내 (있는 센터만) */
  spaces?: Space[];
  /** 온라인 예약 페이지 (근거가 있는 센터만). 없으면 예약하기 버튼을 숨김 */
  reservationUrl?: string;
  /** 예약 링크 출처 (예: '공유누리', '센터 홈페이지') */
  reservationSource?: string;
  /** 시설 사진 (출처를 밝힐 수 있는 공식 경로에서 온 것만). 없으면 유형별 기본 그림 */
  imageUrl?: string;
  imageSource?: string;
  ageMin: number;
  ageMax: number;
  /** true면 연령이 유형 기본값(공공데이터에 연령 정보 없음) */
  ageIsDefault?: boolean;
  /** 확인된 보유 기능. 비어 있으면 "정보 없음" */
  features: Feature[];
  source: 'public' | 'manual';
};

export const FEATURE_LABELS: Record<Feature, string> = {
  cafe: '카페',
  free_space: '무료공간',
  wifi: '와이파이',
  charging: '충전',
  study: '스터디',
  counseling: '상담',
  meeting_room: '회의실',
};

export const TYPE_LABELS: Record<CenterType, string> = {
  youth_center: '청소년수련관',
  culture_house: '청소년문화의집',
  counseling: '청소년상담복지센터',
  youth_hub: '청년센터',
  young_adult_space: '청년공간',
  dream_center: '꿈드림센터',
};

export const TYPE_COLORS: Record<CenterType, string> = {
  youth_center: '#2f80ed',
  culture_house: '#27ae60',
  counseling: '#9b51e0',
  youth_hub: '#f2994a',
  young_adult_space: '#eb5757',
  dream_center: '#00a7a7',
};

/** 유형별 연령 기본값 (청소년기본법 9~24세, 청년기본법 19~34세) */
export const DEFAULT_AGE: Record<CenterType, [number, number]> = {
  youth_center: [9, 24],
  culture_house: [9, 24],
  counseling: [9, 24],
  youth_hub: [19, 34],
  young_adult_space: [19, 34],
  dream_center: [9, 24],
};

export const AGE_PRESETS: { label: string; age: number }[] = [
  { label: '초등 고학년', age: 11 },
  { label: '중학생', age: 14 },
  { label: '고등학생', age: 17 },
  { label: '대학생', age: 21 },
  { label: '청년', age: 27 },
];
