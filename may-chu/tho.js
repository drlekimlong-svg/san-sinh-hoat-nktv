/* Luồng nền của trang máy chủ: chạy máy chủ Python bằng Pyodide và trả lời các máy qua Supabase.
   Chạy trong Web Worker để trình duyệt không làm chậm khi tab bị che bởi màn chiếu. */
'use strict';
let py, C, CFG, APP, PHONG, BI_MAT, dung = false;
const GUONG = new Map();          // khóa (đường GET) -> dấu băm lần đẩy cuối
const TEP_DA_GHI = new Map();     // đường tệp du_lieu -> nội dung đã ghi
const DA_XU_LY = new Map();       // id yêu cầu -> trả lời (phòng khi gửi trả lời bị lỗi mạng)
let TIN_CUOI = null, lanLamMoi = 0, lanGhi = 0, lanSaoLuu = 0;
const TK = {yeu_cau: 0, post: 0, guong: 0, loi: 0, bat_dau: Date.now(), cham_nhat: 0};

const bao = (loai, d) => postMessage(Object.assign({loai}, d));
const log = chu => bao('log', {chu: new Date().toLocaleTimeString('vi-VN') + '  ' + chu});
const ngu = ms => new Promise(ok => setTimeout(ok, ms));

async function rpc(ten, than) {
  const r = await fetch(CFG.url + '/rest/v1/rpc/' + ten, {method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(20000),
    headers: {'Content-Type': 'application/json', apikey: CFG.khoa}, body: JSON.stringify(than)});
  const t = await r.text();
  let d = null; try { d = t ? JSON.parse(t) : null; } catch (e) { d = t; }
  if (!r.ok) throw new Error((d && d.message) || ('Lỗi ' + r.status));
  return d;
}

function bam(s) {   // dấu băm nhanh, đủ để biết nội dung đổi hay chưa
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36) + ':' + s.length;
}
const boNhieu = s => s.replace(/"bay_gio":\s*-?[\d.]+/g, '');   // giờ máy chủ đổi mỗi lần hỏi: không tính là thay đổi
// gzip + base64, đánh dấu "gz:"; cau_noi.js giải nén. Gương máy Ban cố vấn 60 KB còn khoảng 24 KB.
async function nen(s) {
  const b = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  let bin = '';
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return 'gz:' + btoa(bin);
}

function goi(phuong, duong, than) {
  return JSON.parse(C.goi(APP.ten, phuong, duong, than || ''));
}
// chỉ làm gương cho đúng các đường trang thật hỏi: người ngoài có mã phòng không nhồi được khóa rác làm chậm vòng máy chủ
// xem-nha: máy xem của app sinh hoạt (10/12/2026), mọi máy xem của một nhà đọc chung một gương; khóa k dài 16 ký tự là bí mật
const laGuong = d => /^\/api\/(thong-tin|(toi|trang-thai)\?token=[\w-]+|xem-nha\?nha=[\w-]+&k=[\w-]{16}|xem\?vai=(nha&nha=[\w-]+&may=[ABC]|(bcv|chieu)&pin=[^&]+))$/.test(d);

async function lamMoiGuong() {
  const ds = [], bo = [];
  for (const [khoa, cu] of GUONG) {
    let kq;
    try { kq = goi('GET', khoa); } catch (e) { continue; }
    if (kq.ma !== 200) { GUONG.delete(khoa); bo.push(khoa); continue; }
    const h = bam(boNhieu(kq.than));
    if (h !== cu) { ds.push({khoa, ma: kq.ma, kieu: kq.kieu, than: kq.than, h}); }
  }
  if (APP.ten === 'sh') {
    const tin = C.phien_ban('sh');
    if (tin !== TIN_CUOI) ds.push({khoa: '__tin__', ma: 200, kieu: 'application/json', than: tin, h: 'tin', tin: true});
  }
  lanLamMoi = Date.now();
  if (!ds.length && !bo.length) return;
  // gửi theo lô dưới khoảng 600 KB
  let lo = [], co = 0;
  const day = async () => {
    if (!lo.length && !bo.length) return;
    await rpc('cn_guong', {p_phong: PHONG, p_bi_mat: BI_MAT, p_ds: lo.map(x => ({khoa: x.khoa, ma: x.ma, kieu: x.kieu, than: x.than})), p_bo: bo.length ? bo.splice(0) : null});
    for (const x of lo) { if (x.tin) TIN_CUOI = x.than; else GUONG.set(x.khoa, x.h); }
    TK.guong += lo.length; lo = []; co = 0;
  };
  // gương trước, bản tin thay đổi sau cùng: máy nhà thấy tin mới thì gương đã mới
  ds.sort((a, b) => (a.tin ? 1 : 0) - (b.tin ? 1 : 0));
  for (const x of ds) {
    if (!x.tin && x.than.length > 3000) x.than = await nen(x.than);
    if (x.tin && lo.length) await day();
    lo.push(x); co += x.than.length;
    if (co > 600000) await day();
  }
  await day();
}

function docDuLieu() {
  const ra = [];
  const goc = '/app/' + APP.ten;
  const di = (thu_muc, tuong_doi) => {
    let ds; try { ds = py.FS.readdir(thu_muc); } catch (e) { return; }
    for (const ten of ds) {
      if (ten === '.' || ten === '..') continue;
      const day = thu_muc + '/' + ten, td = tuong_doi ? tuong_doi + '/' + ten : ten;
      const st = py.FS.stat(day);
      if (py.FS.isDir(st.mode)) di(day, td);
      else if (/\.json$/i.test(ten)) ra.push([td, day]);
    }
  };
  di(goc + '/du_lieu', 'du_lieu');
  ra.push(['cau_hinh.json', goc + '/cau_hinh.json']);
  return ra;
}
async function ghiDuLieu(epBuoc) {
  const bayGio = Date.now();
  if (!epBuoc && bayGio - lanGhi < 2000) return;
  lanGhi = bayGio;
  const doi = [];
  for (const [td, day] of docDuLieu()) {
    let s; try { s = py.FS.readFile(day, {encoding: 'utf8'}); } catch (e) { continue; }
    if (epBuoc || TEP_DA_GHI.get(td) !== s) { TEP_DA_GHI.set(td, s); doi.push([td, s]); }   // Ghi ngay, Dừng: ghi lại cả khi lần trước ghi lỗi
  }
  for (const [td, s] of doi) bao('ghi_tep', {duong: td, noi_dung: s});
  if (doi.length && (epBuoc || bayGio - lanSaoLuu > 60000)) {   // sao lưu Supabase mỗi phút (tệp vẫn ghi về K: sau mỗi thay đổi): bớt lưu lượng tải lên
    lanSaoLuu = bayGio;
    for (const [td, day] of docDuLieu()) {
      if (td === 'cau_hinh.json' || td.includes('luu_tru/')) continue;
      try { await rpc('cn_luu', {p_phong: PHONG, p_bi_mat: BI_MAT, p_ten: td, p_than: py.FS.readFile(day, {encoding: 'utf8'})}); } catch (e) { log('Sao lưu lên Supabase lỗi: ' + e.message); }
    }
  }
}

async function vong() {
  let loiLienTiep = 0;
  while (!dung) {
    const t0 = Date.now();
    try {
      const ds = await rpc('cn_lay', {p_phong: PHONG, p_bi_mat: BI_MAT, p_sau: 0});
      const tra = [];
      let coPost = false, coMoi = false;
      for (const r of ds) {
        if (DA_XU_LY.has(r.id)) { tra.push(DA_XU_LY.get(r.id)); continue; }
        let kq;
        try { kq = goi(r.phuong, r.duong, r.than); }
        catch (e) { kq = {ma: 500, kieu: 'application/json; charset=utf-8', than: JSON.stringify({loi: 'Lỗi máy chủ'})}; log('Lỗi xử lý ' + r.duong + ': ' + e.message); TK.loi++; }
        if (r.phuong === 'POST') coPost = true;
        else if (kq.ma === 200 && laGuong(r.duong) && !GUONG.has(r.duong) && GUONG.size < 300) { GUONG.set(r.duong, null); coMoi = true; }
        const x = {id: r.id, ma: kq.ma, kieu: kq.kieu, tra_loi: kq.than};
        DA_XU_LY.set(r.id, x); tra.push(x);
        TK.yeu_cau++; if (r.phuong === 'POST') TK.post++;
      }
      if (coPost || coMoi || Date.now() - lanLamMoi > APP.chu_ky) await lamMoiGuong();
      if (tra.length) await rpc('cn_tra', {p_phong: PHONG, p_bi_mat: BI_MAT, p_ds: tra});
      if (DA_XU_LY.size > 2000) { const ids = [...DA_XU_LY.keys()].slice(0, 1000); ids.forEach(i => DA_XU_LY.delete(i)); }
      if (coPost) await ghiDuLieu(false); else if (Date.now() - lanGhi > 5000) await ghiDuLieu(false);
      loiLienTiep = 0;
      const dt = Date.now() - t0; TK.cham_nhat = Math.max(TK.cham_nhat * 0.98, dt);
      bao('thong_ke', {tk: Object.assign({}, TK, {guong_dang_theo: GUONG.size, vong_ms: dt})});
    } catch (e) {
      loiLienTiep++; TK.loi++;
      log('Mất kết nối Supabase (' + e.message + '), thử lại…');
      bao('mat_mang', {lan: loiLienTiep});
      await ngu(Math.min(5000, 500 * loiLienTiep));
    }
    await ngu(Math.max(60, APP.nhip - (Date.now() - t0)));
  }
}

onmessage = async e => {
  const m = e.data;
  if (m.lenh === 'dung') { dung = true; try { await ghiDuLieu(true); } catch (x) { /* bỏ qua */ } bao('da_dung', {}); return; }
  if (m.lenh === 'ghi_ngay') { try { await ghiDuLieu(true); bao('log', {chu: 'Đã ghi dữ liệu về thư mục.'}); } catch (x) { log(x.message); } return; }
  if (m.lenh !== 'bat_dau') return;
  try {
    CFG = m.cfg; APP = m.app; PHONG = m.phong; BI_MAT = m.bi_mat;
    log('Đang nạp Python (Pyodide)… lần đầu mất khoảng 10–30 giây.');
    importScripts(m.pyodide + 'pyodide.js');
    py = await loadPyodide({indexURL: m.pyodide});
    const goc = '/app/' + APP.ten;
    py.FS.mkdirTree(goc);
    for (const t of m.tep) {
      const d = goc + '/' + t.duong;
      py.FS.mkdirTree(d.replace(/\/[^/]*$/, ''));
      py.FS.writeFile(d, new Uint8Array(t.byte));
      if (/^du_lieu\/.*\.json$|^cau_hinh\.json$/.test(t.duong)) TEP_DA_GHI.set(t.duong, new TextDecoder().decode(new Uint8Array(t.byte)));
    }
    py.FS.writeFile('/app/cau_noi_py.py', m.cau_noi_py);
    log('Đang chạy ' + APP.tep + '…');
    py.globals.set('DIA_CHI_TRANG', m.dia_chi || '');
    await py.runPythonAsync(`
import sys
sys.path.insert(0, '/app')
sys.argv = ['${APP.tep}']
import cau_noi_py as C
m = C.nap('${APP.ten}', '${goc}/${APP.tep}')
if DIA_CHI_TRANG and hasattr(m, 'dia_chi'):
    m.dia_chi = lambda: [DIA_CHI_TRANG]
# Chạy online thì không còn giới hạn của router wifi: nới tổng số máy (giữ giới hạn từng nhà, Ban cố vấn, màn chiếu).
_gh = getattr(m, 'CH', {}).get('gioi_han') if isinstance(getattr(m, 'CH', None), dict) else None
if isinstance(_gh, dict) and _gh.get('tong', 0) < 60:
    _gh['tong'] = 60
# Máy xem (chỉ xem, không gửi) của app sinh hoạt mở khi chạy online, trừ khi cau_hinh.json ghi rõ "xem": 0;
# may_chu.py cũ (chưa có máy xem) thì không bật, để trang vào app không hiện ô Máy xem bấm vào chỉ báo lỗi.
if isinstance(_gh, dict) and hasattr(m, 'xem_may_xem'):
    _gh.setdefault('xem', 1)
# Máy vào từ buổi trước (hơn 6 giờ) không còn token trên trang online nhưng vẫn chiếm chỗ (máy chiếu tối đa 1, Ban cố vấn 5): bỏ khi bật máy chủ.
import time as _t
_may = getattr(m, 'TT', {}).get('may') if isinstance(getattr(m, 'TT', None), dict) else None
SO_MAY_CU = 0
if isinstance(_may, dict):
    _cu = [k for k, x in _may.items() if _t.time() - float(x.get('luc') or 0) > 6 * 3600]
    for k in _cu:
        _may.pop(k, None)
    SO_MAY_CU = len(_cu)
    _dk = m.TT.get('phien', {}).get('dk')
    if _cu and _dk and _dk.get('mid') not in [x.get('mid') for x in _may.values()]:
        m.TT['phien']['dk'] = None
    if _cu:
        m.luu()
`);
    const soCu = py.globals.get('SO_MAY_CU');
    if (soCu) log(`Đã bỏ ${soCu} máy vào từ buổi trước (giữ chỗ cho máy mới).`);
    C = py.pyimport('cau_noi_py');
    await ghiDuLieu(true);   // cau_hinh.json mới tạo (PIN) được ghi về thư mục
    const pin = (() => { try { return JSON.parse(py.FS.readFile(goc + '/cau_hinh.json', {encoding: 'utf8'})).pin_bcv; } catch (x) { return ''; } })();
    const mo = await rpc('cn_mo_phong', {p_ma_tao: m.ma_tao || '', p_phong: PHONG, p_bi_mat: BI_MAT, p_app: APP.ten});
    log((mo.moi ? 'Đã tạo phòng ' : 'Đã mở lại phòng ') + PHONG + '.');
    bao('san_sang', {pin: String(pin || '')});
    vong();
  } catch (x) {
    bao('loi', {chu: String(x && x.message || x)});
  }
};
