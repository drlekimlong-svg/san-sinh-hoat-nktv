-- Sửa trước buổi 2 (05/12/2026 tối), sau buổi chạy thử thật đầu tiên.
-- 1. id yêu cầu ngẫu nhiên 48 bit: ai có mã phòng không dò được phản hồi của máy khác qua cn_ket_qua (token Ban cố vấn, đáp án).
-- 2. Mở lại phòng (tab Máy chủ mở lại, hoặc chạy thử hôm trước rồi chạy thật hôm sau): xóa gương cũ và yêu cầu còn treo,
--    nếu không các máy đọc mãi bản gương cũ vì máy chủ mới không biết để làm mới.
-- 3. Yêu cầu chờ quá 15 giây (máy gửi đã báo lỗi sau 20 giây) không chạy muộn nữa: tránh lệnh chạy hai lần khi người dùng bấm lại.
-- 4. Dọn yêu cầu đã xong sau 1 phút; chặn thân yêu cầu quá 200 KB (cơ sở dữ liệu dùng chung với app thành viên).

alter table cau_noi.yeu_cau alter column id set default ('x' || encode(extensions.gen_random_bytes(6), 'hex'))::bit(48)::bigint;
delete from cau_noi.yeu_cau;

create or replace function public.cn_mo_phong(p_ma_tao text, p_phong text, p_bi_mat text, p_app text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v cau_noi.phong;
begin
  if length(coalesce(p_bi_mat, '')) < 16 then raise exception 'bi_mat_ngan'; end if;
  select * into v from cau_noi.phong where ma = p_phong;
  if found then
    if v.bi_mat_bam <> cau_noi.bam(p_bi_mat) then raise exception 'phong_da_co_chu'; end if;
    update cau_noi.phong set song_luc = now(), app = coalesce(p_app, '') where ma = p_phong;
    delete from cau_noi.guong where phong = p_phong;
    delete from cau_noi.yeu_cau where phong = p_phong;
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
  delete from cau_noi.yeu_cau where phong = p_phong and xong and tao_luc < now() - interval '1 minute';
  update cau_noi.yeu_cau set xong = true, ma = 504, kieu = 'application/json; charset=utf-8',
         tra_loi = '{"loi": "Máy chủ chưa kịp trả lời. Thử lại."}'
    where phong = p_phong and not xong and tao_luc < now() - interval '15 seconds';
  if random() < 0.01 then
    delete from cau_noi.yeu_cau where tao_luc < now() - interval '20 minutes';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'phuong', phuong, 'duong', duong, 'than', than) order by tao_luc, id), '[]')
    into kq from (select * from cau_noi.yeu_cau where phong = p_phong and not xong order by tao_luc, id limit 300) x;
  return kq;
end $$;

create or replace function public.cn_gui(p_phong text, p_phuong text, p_duong text, p_than text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_id bigint; v_song timestamptz;
begin
  if length(coalesce(p_than, '')) > 200000 then raise exception 'qua_lon'; end if;
  select song_luc into v_song from cau_noi.phong where ma = p_phong;
  if not found then raise exception 'khong_co_phong'; end if;
  if v_song < now() - interval '30 seconds' then raise exception 'may_chu_tat'; end if;
  if (select count(*) from cau_noi.yeu_cau where phong = p_phong and not xong) > 400 then raise exception 'qua_tai'; end if;
  insert into cau_noi.yeu_cau (phong, phuong, duong, than) values (p_phong, p_phuong, p_duong, coalesce(p_than, '')) returning id into v_id;
  return v_id;
end $$;
