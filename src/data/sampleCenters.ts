import type { Center } from '../types';

/**
 * 개발용 샘플 데이터 (가상의 시설입니다). 실제 데이터는 `npm run data:build`로
 * 생성한 src/data/centers.json 이 있으면 그것을 사용합니다.
 */
export const sampleCenters: Center[] = [
  { id: 's1', name: '(샘플) 마포 청소년수련관', type: 'youth_center', address: '서울 마포구 월드컵로 100', sido: '서울특별시', sigungu: '마포구', lat: 37.5563, lng: 126.9101, ageMin: 9, ageMax: 24, ageIsDefault: true, features: ['wifi', 'free_space', 'study'], source: 'manual' },
  { id: 's2', name: '(샘플) 강남 청년센터', type: 'youth_hub', address: '서울 강남구 테헤란로 200', sido: '서울특별시', sigungu: '강남구', lat: 37.5013, lng: 127.0396, ageMin: 19, ageMax: 34, ageIsDefault: true, features: ['wifi', 'cafe', 'charging', 'meeting_room'], source: 'manual' },
  { id: 's3', name: '(샘플) 종로 청소년문화의집', type: 'culture_house', address: '서울 종로구 종로 50', sido: '서울특별시', sigungu: '종로구', lat: 37.5704, lng: 126.9922, ageMin: 9, ageMax: 18, features: ['free_space', 'wifi'], source: 'manual' },
  { id: 's4', name: '(샘플) 성동 청년공간', type: 'young_adult_space', address: '서울 성동구 왕십리로 30', sido: '서울특별시', sigungu: '성동구', lat: 37.5614, lng: 127.0378, ageMin: 19, ageMax: 39, features: ['cafe', 'wifi', 'charging', 'free_space'], source: 'manual' },
  { id: 's5', name: '(샘플) 수원 청소년상담복지센터', type: 'counseling', address: '경기 수원시 팔달구 효원로 10', sido: '경기도', sigungu: '수원시 팔달구', lat: 37.2636, lng: 127.0286, ageMin: 9, ageMax: 24, ageIsDefault: true, features: ['counseling'], source: 'manual' },
  { id: 's6', name: '(샘플) 해운대 청년센터', type: 'youth_hub', address: '부산 해운대구 해운대로 300', sido: '부산광역시', sigungu: '해운대구', lat: 35.1631, lng: 129.1636, ageMin: 19, ageMax: 34, ageIsDefault: true, features: ['wifi', 'free_space', 'cafe'], source: 'manual' },
];
