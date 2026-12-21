create table public.centers (
  id text primary key,
  name text not null,
  type text not null check (type in ('youth_center','culture_house','counseling','youth_hub','young_adult_space','dream_center')),
  address text not null,
  sido text not null,
  sigungu text not null,
  lat double precision not null,
  lng double precision not null,
  phone text,
  homepage text,
  hours text,
  age_min smallint not null,
  age_max smallint not null check (age_max >= age_min),
  age_is_default boolean not null default false,
  features text[] not null default '{}',
  source text not null check (source in ('public','manual')),
  updated_at timestamptz not null default now()
);

comment on table public.centers is '청소년·청년 센터 (공공데이터 + 수동 보강). 쓰기는 서비스 키/SQL로만.';

create index centers_region_idx on public.centers (sido, sigungu);

alter table public.centers enable row level security;

-- 누구나 읽기만 가능 (쓰기 정책 없음 → anon/authenticated 쓰기 불가)
create policy "centers are readable by everyone"
  on public.centers for select
  to anon, authenticated
  using (true);
