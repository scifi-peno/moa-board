-- 모아보드 데이터베이스 설계
-- 대상: Supabase 프로젝트 moa-board (서울)
-- anon = 로그인 안 한 손님, authenticated = 로그인한 사람

-- ---------- 1. 표 ----------

-- 보드: 한 줄이 보드 하나
create table public.boards (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 60),
  description text check (char_length(description) <= 200),
  created_at  timestamptz not null default now()
);

-- 카드: 한 줄이 카드 한 장. board_id가 어느 보드의 카드인지 가리킨다
create table public.cards (
  id          uuid primary key default gen_random_uuid(),
  board_id    uuid not null references public.boards(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 20),
  content     text not null check (char_length(content) between 1 and 1000),
  color       text not null default 'paper'
              check (color in ('butter','peach','mint','sky','lilac','paper')),
  -- 사진 파일의 주소. 이 프로젝트의 사진 저장소 주소만 허용한다
  image_url   text check (
                char_length(image_url) <= 300
                and image_url like 'https://rvzrkatqqahakpwxiwrf.supabase.co/storage/v1/object/public/card-images/%'
              ),
  created_at  timestamptz not null default now()
);

-- 빨리 찾기 위한 색인: 내 보드 목록, 보드의 카드 목록
create index boards_owner_created_at_idx on public.boards (owner, created_at desc);
create index cards_board_id_created_at_idx on public.cards (board_id, created_at desc);

-- ---------- 2. 권한 ----------

-- 행 단위 보안(RLS)을 켠다. 켜면 아래 규칙에 맞는 일만 할 수 있다
alter table public.boards enable row level security;
alter table public.cards  enable row level security;

-- 모두 닫은 뒤 필요한 것만 연다. id, owner, created_at은 직접 정할 수 없다
revoke all on public.boards, public.cards from anon, authenticated;
grant select on public.boards, public.cards to anon, authenticated;
grant insert (title, description) on public.boards to authenticated;
grant insert (board_id, author_name, content, color, image_url) on public.cards to anon, authenticated;
grant delete on public.boards, public.cards to authenticated;

-- 보드: 누구나 보기, 로그인한 사람이 자기 보드만 만들고 지우기
create policy "boards read" on public.boards
  for select to anon, authenticated using (true);
create policy "boards insert" on public.boards
  for insert to authenticated with check (owner = (select auth.uid()));
create policy "boards delete" on public.boards
  for delete to authenticated using (owner = (select auth.uid()));

-- 카드: 누구나 보고 붙이기, 지우기는 보드 주인만
create policy "cards read" on public.cards
  for select to anon, authenticated using (true);
create policy "cards insert" on public.cards
  for insert to anon, authenticated
  with check (exists (select 1 from public.boards b where b.id = board_id));
create policy "cards delete" on public.cards
  for delete to authenticated
  using (exists (
    select 1 from public.boards b
    where b.id = board_id and b.owner = (select auth.uid())
  ));

-- ---------- 3. 사진 저장소 ----------

-- JPEG만, 한 장에 1MB까지. 파일 경로는 「보드id/사진id.jpg」
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('card-images', 'card-images', true, 1048576, array['image/jpeg']);

-- 누구나 올리기. 단, 실제로 있는 보드의 폴더에만
create policy "card images upload" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'card-images'
    and exists (
      select 1 from public.boards b
      where b.id::text = (storage.foldername(objects.name))[1]
    )
  );

-- 보드 주인은 자기 보드의 사진 파일을 찾고 지울 수 있다
create policy "card images owner read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'card-images'
    and exists (
      select 1 from public.boards b
      where b.id::text = (storage.foldername(objects.name))[1]
        and b.owner = (select auth.uid())
    )
  );
create policy "card images owner delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'card-images'
    and exists (
      select 1 from public.boards b
      where b.id::text = (storage.foldername(objects.name))[1]
        and b.owner = (select auth.uid())
    )
  );

-- ---------- 4. 실시간 ----------

-- 카드가 붙거나 지워지면 열려 있는 화면에 바로 알린다
alter publication supabase_realtime add table public.cards;
