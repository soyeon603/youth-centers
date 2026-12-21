-- 공간별 이용 안내 (한국청소년활동진흥원 청소년활동공간 데이터): [{name,kind,floor,target,mode,fee,hours}]
alter table public.centers add column if not exists spaces jsonb;
