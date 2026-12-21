import type { Center } from '../types';
import { sampleCenters } from './sampleCenters';

let centers: Center[] = sampleCenters;
try {
  // data:build 로 생성된 실데이터가 있으면 사용 (없으면 샘플)
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const real = require('./centers.json') as Center[];
  if (Array.isArray(real) && real.length > 0) centers = real;
} catch {
  /* centers.json 없음 → 샘플 사용 */
}

export const allCenters: Center[] = centers;
export const usingSampleData = centers === sampleCenters;
