-- 확인된 온라인 예약 페이지 (근거가 있는 센터만 채움)
alter table public.centers
  add column if not exists reservation_url text,
  add column if not exists reservation_source text;

-- 시설 사진 (공식 출처가 있는 것만)
alter table public.centers
  add column if not exists image_url text,
  add column if not exists image_source text;
