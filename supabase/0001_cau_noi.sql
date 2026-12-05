-- Cầu nối cho sảnh sinh hoạt online (05/12/2026): máy chủ Python của CLB chạy trong trình duyệt laptop Ban cố vấn,
-- các máy nhà gửi yêu cầu qua đây. Schema riêng cau_noi, không đụng bảng của app thành viên.
-- Trình duyệt không đọc thẳng bảng nào; mọi việc qua hàm cn_* (security definer).
create schema if not exists cau_noi;
revoke all on schema cau_noi from public, anon, authenticated;

create table if not exists cau_noi.cai_dat (khoa text primary key, gia_tri text not null);

create table if not exists cau_noi.phong (
  ma text primary key check (ma ~ '^[a-z0-9]{6,16}$'),
  bi_mat_bam text not null,
  app text not null default '',
  tao_luc timestamptz not null default now(),
  song_luc timestamptz not null default now()
);

create table if not exists cau_noi.yeu_cau (
  id bigserial primary key,
  phong text not null references cau_noi.phong(ma) on delete cascade,
  phuong text not null check (phuong in ('GET', 'POST')),
  duong text not null check (length(duong) <= 2000),
  than text not null default '' check (length(than) <= 1000000),
  tao_luc timestamptz not null default now(),
  xong boolean not null default false,
  ma int, kieu text, tra_loi text
);
create index if not exists yeu_cau_cho on cau_noi.yeu_cau (phong, id) where not xong;
create index if not exists yeu_cau_luc on cau_noi.yeu_cau (tao_luc);

create table if not exists cau_noi.guong (
  phong text not null references cau_noi.phong(ma) on delete cascade,
  khoa text not null,
  ver bigint not null,
  ma int not null default 200,
  kieu text not null default 'application/json; charset=utf-8',
  than text not null,
  cap_nhat timestamptz not null default now(),
  primary key (phong, khoa)
);
create sequence if not exists cau_noi.guong_ver;

create table if not exists cau_noi.luu (
  phong text not null references cau_noi.phong(ma) on delete cascade,
  ten text not null,
  than text not null,
  cap_nhat timestamptz not null default now(),
  primary key (phong, ten)
);

alter table cau_noi.cai_dat enable row level security;
alter table cau_noi.phong enable row level security;
alter table cau_noi.yeu_cau enable row level security;
alter table cau_noi.guong enable row level security;
alter table cau_noi.luu enable row level security;
revoke all on all tables in schema cau_noi from public, anon, authenticated;
revoke all on all sequences in schema cau_noi from public, anon, authenticated;

create or replace function cau_noi.bam(x text) returns text language sql immutable
set search_path = '' as $$ select encode(extensions.digest(coalesce(x, ''), 'sha256'), 'hex') $$;

create or replace function cau_noi.kiem_may_chu(p_phong text, p_bi_mat text) returns void language plpgsql
set search_path = '' as $$
begin
  if not exists (select 1 from cau_noi.phong where ma = p_phong and bi_mat_bam = cau_noi.bam(p_bi_mat)) then
    raise exception 'sai_bi_mat' using errcode = '28000';
  end if;
  update cau_noi.phong set song_luc = now() where ma = p_phong and song_luc < now() - interval '2 seconds';
end $$;

-- ===== Máy chủ (laptop Ban cố vấn) =====
create or replace function public.cn_mo_phong(p_ma_tao text, p_phong text, p_bi_mat text, p_app text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v cau_noi.phong;
begin
  if length(coalesce(p_bi_mat, '')) < 16 then raise exception 'bi_mat_ngan'; end if;
  select * into v from cau_noi.phong where ma = p_phong;
  if found then
    if v.bi_mat_bam <> cau_noi.bam(p_bi_mat) then raise exception 'phong_da_co_chu'; end if;
    update cau_noi.phong set song_luc = now(), app = coalesce(p_app, '') where ma = p_phong;
    return jsonb_build_object('ok', true, 'moi', false);
  end if;
  if not exists (select 1 from cau_noi.cai_dat where khoa = 'ma_tao_phong' and gia_tri = cau_noi.bam(p_ma_tao)) then
    raise exception 'sai_ma_tao_phong' using errcode = '28000';
  end if;
  if (select count(*) from cau_noi.phong) >= 50 then raise exception 'qua_nhieu_phong'; end if;
  insert into cau_noi.phong (ma, bi_mat_bam, app) values (p_phong, cau_noi.bam(p_bi_mat), coalesce(p_app, ''));
  return jsonb_build_object('ok', true, 'moi', true);
end $$;

create or replace function public.cn_lay(p_phong text, p_bi_mat text, p_sau bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare kq jsonb;
begin
  perform cau_noi.kiem_may_chu(p_phong, p_bi_mat);
  if random() < 0.01 then
    delete from cau_noi.yeu_cau where tao_luc < now() - interval '20 minutes';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'phuong', phuong, 'duong', duong, 'than', than) order by id), '[]')
    into kq from (select * from cau_noi.yeu_cau where phong = p_phong and not xong and id > coalesce(p_sau, 0) order by id limit 300) x;
  return kq;
end $$;

create or replace function public.cn_tra(p_phong text, p_bi_mat text, p_ds jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform cau_noi.kiem_may_chu(p_phong, p_bi_mat);
  update cau_noi.yeu_cau y set xong = true, ma = (e->>'ma')::int, kieu = e->>'kieu', tra_loi = e->>'tra_loi'
    from jsonb_array_elements(p_ds) e where y.phong = p_phong and y.id = (e->>'id')::bigint;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.cn_guong(p_phong text, p_bi_mat text, p_ds jsonb, p_bo text[])
returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform cau_noi.kiem_may_chu(p_phong, p_bi_mat);
  if p_bo is not null then delete from cau_noi.guong where phong = p_phong and khoa = any(p_bo); end if;
  insert into cau_noi.guong (phong, khoa, ver, ma, kieu, than, cap_nhat)
    select p_phong, e->>'khoa', nextval('cau_noi.guong_ver'), coalesce((e->>'ma')::int, 200),
           coalesce(e->>'kieu', 'application/json; charset=utf-8'), e->>'than', now()
    from jsonb_array_elements(coalesce(p_ds, '[]')) e
  on conflict (phong, khoa) do update set ver = excluded.ver, ma = excluded.ma, kieu = excluded.kieu, than = excluded.than, cap_nhat = now();
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.cn_luu(p_phong text, p_bi_mat text, p_ten text, p_than text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform cau_noi.kiem_may_chu(p_phong, p_bi_mat);
  insert into cau_noi.luu (phong, ten, than) values (p_phong, p_ten, p_than)
  on conflict (phong, ten) do update set than = excluded.than, cap_nhat = now();
end $$;

create or replace function public.cn_nap(p_phong text, p_bi_mat text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform cau_noi.kiem_may_chu(p_phong, p_bi_mat);
  return (select coalesce(jsonb_agg(jsonb_build_object('ten', ten, 'than', than, 'cap_nhat', cap_nhat)), '[]') from cau_noi.luu where phong = p_phong);
end $$;

-- ===== Máy nhà, Ban cố vấn, màn chiếu =====
create or replace function public.cn_gui(p_phong text, p_phuong text, p_duong text, p_than text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_id bigint; v_song timestamptz;
begin
  select song_luc into v_song from cau_noi.phong where ma = p_phong;
  if not found then raise exception 'khong_co_phong'; end if;
  if v_song < now() - interval '30 seconds' then raise exception 'may_chu_tat'; end if;
  if (select count(*) from cau_noi.yeu_cau where phong = p_phong and not xong) > 400 then raise exception 'qua_tai'; end if;
  insert into cau_noi.yeu_cau (phong, phuong, duong, than) values (p_phong, p_phuong, p_duong, coalesce(p_than, '')) returning id into v_id;
  return v_id;
end $$;

create or replace function public.cn_ket_qua(p_phong text, p_id bigint)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('xong', xong, 'ma', ma, 'kieu', kieu, 'tra_loi', tra_loi)
  from cau_noi.yeu_cau where phong = p_phong and id = p_id and xong
$$;

create or replace function public.cn_doc(p_phong text, p_khoa text, p_ver bigint)
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when g.ver > coalesce(p_ver, -1)
              then jsonb_build_object('ver', g.ver, 'ma', g.ma, 'kieu', g.kieu, 'than', g.than)
              else jsonb_build_object('ver', g.ver) end
           || jsonb_build_object('song', extract(epoch from now() - p.song_luc)::int,
                                 'tuoi', round(extract(epoch from now() - g.cap_nhat)::numeric, 2))
  from cau_noi.guong g join cau_noi.phong p on p.ma = g.phong
  where g.phong = p_phong and g.khoa = p_khoa
$$;

revoke all on function public.cn_mo_phong(text, text, text, text), public.cn_lay(text, text, bigint), public.cn_tra(text, text, jsonb),
  public.cn_guong(text, text, jsonb, text[]), public.cn_luu(text, text, text, text), public.cn_nap(text, text),
  public.cn_gui(text, text, text, text), public.cn_ket_qua(text, bigint), public.cn_doc(text, text, bigint) from public;
revoke all on function cau_noi.bam(text), cau_noi.kiem_may_chu(text, text) from public, anon, authenticated;
grant execute on function public.cn_mo_phong(text, text, text, text), public.cn_lay(text, text, bigint), public.cn_tra(text, text, jsonb),
  public.cn_guong(text, text, jsonb, text[]), public.cn_luu(text, text, text, text), public.cn_nap(text, text),
  public.cn_gui(text, text, text, text), public.cn_ket_qua(text, bigint), public.cn_doc(text, text, bigint) to anon, authenticated;
