/* Trang máy chủ: chọn thư mục app trên laptop, giao cho luồng nền (tho.js) chạy, ghi dữ liệu về thư mục,
   phát bản màn chiếu sinh hoạt cho tab màn chiếu trên cùng laptop. */
'use strict';
const $ = s => document.querySelector(s);
const CFG = {url: 'https://znoyxldvlhxgllnpjgoy.supabase.co', khoa: 'sb_publishable_zW0AVYTI0p5MUeBY5kFZ7g_0NeoXDWf'};
try { const thu = localStorage.getItem('cn_url_thu'); if (thu) CFG.url = thu; } catch (e) { /* bỏ qua */ }
const Q = new URLSearchParams(location.search);
// ?pyodide= chỉ nhận bản cục bộ để chạy thử; không cho link lạ nạp script vào luồng đang giữ bí mật phòng và đáp án
const PYODIDE = /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(Q.get('pyodide') || '') ? Q.get('pyodide') : 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
const GOC_TRANG = new URL('../', location.href).href;
const APPS = {
  sh: {ten: 'sh', tep: 'may_chu.py', nhan: 'App sinh hoạt', thu_muc: 'sinh-hoat', chu_ky: 3000, nhip: 250},
  dt: {ten: 'dt', tep: 'dau_truong.py', nhan: 'Đấu trường 6 nhà', thu_muc: 'dau-truong', chu_ky: 1000, nhip: 250}
};
let thuMuc = null, tho = null, appChon = 'sh', CHIEU_HTML = {}, comboDangChay = 'combo01';

const log = chu => { const l = $('#log'); l.textContent += chu + '\n'; l.scrollTop = l.scrollHeight; };
const ngauNhien = (n, bo = 'abcdefghijkmnpqrstuvwxyz23456789') => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => bo[b % bo.length]).join('');

// ---- nhớ thư mục giữa các lần mở (IndexedDB)
function idb(fn) {
  return new Promise((ok, loi) => {
    const r = indexedDB.open('may_chu_nktv', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); const q = fn(st); tx.oncomplete = () => ok(q && q.result); tx.onerror = () => loi(tx.error); };
    r.onerror = () => loi(r.error);
  });
}
const luuTM = (app, h) => idb(st => st.put(h, 'tm_' + app));
const layTM = app => idb(st => st.get('tm_' + app));

function capNhatNut() {
  appChon = document.querySelector('input[name=app]:checked').value;
  $('#batDau').disabled = !thuMuc;
  $('#oMaTao').classList.toggle('an', !!localStorage.getItem('cn_ma_tao'));
  layTM(appChon).then(h => { $('#tmCu').classList.toggle('an', !h || !!thuMuc); $('#tmCu').dataset.ten = h ? h.name : ''; $('#tmCu').textContent = h ? `Dùng lại thư mục lần trước (${h.name})` : ''; }).catch(() => {});
}
document.querySelectorAll('input[name=app]').forEach(r => r.onchange = () => { thuMuc = null; $('#tmTen').textContent = ''; capNhatNut(); });

async function kiemThuMuc(h) {
  const tep = APPS[appChon].tep;
  try { await h.getFileHandle(tep); } catch (e) { throw new Error(`Thư mục "${h.name}" không có ${tep}. Chọn đúng thư mục ${appChon === 'sh' ? 'APP_SINH_HOAT' : 'APP_DAU_TRUONG'}.`); }
  if ((await h.queryPermission({mode: 'readwrite'})) !== 'granted' && (await h.requestPermission({mode: 'readwrite'})) !== 'granted') throw new Error('Cần cho phép sửa thư mục để ghi dữ liệu buổi.');
  thuMuc = h; $('#tmTen').textContent = 'Đã chọn: ' + h.name; await luuTM(appChon, h); capNhatNut();
}
$('#chonTM').onclick = async () => {
  if (!window.showDirectoryPicker) return alert('Trình duyệt này không chọn được thư mục. Dùng Microsoft Edge hoặc Chrome trên laptop.');
  try { await kiemThuMuc(await showDirectoryPicker({id: 'app_' + appChon, mode: 'readwrite'})); } catch (e) { if (e.name !== 'AbortError') alert(e.message); }
};
$('#tmCu').onclick = async () => { try { await kiemThuMuc(await layTM(appChon)); } catch (e) { alert(e.message); } };

// ---- đọc tệp cần cho máy chủ Python
async function docTep() {
  const ds = [];
  const them = async (fh, duong) => ds.push({duong, byte: await (await fh.getFile()).arrayBuffer()});
  for await (const [ten, h] of thuMuc.entries()) {
    if (h.kind === 'file' && (/\.py$/.test(ten) || ten === 'cau_hinh.json')) await them(h, ten);
    if (h.kind === 'directory' && ten === 'noi_dung') for await (const [t2, h2] of h.entries()) { if (h2.kind === 'file') await them(h2, 'noi_dung/' + t2); }
    if (h.kind === 'directory' && ten === 'du_lieu') for await (const [t2, h2] of h.entries()) { if (h2.kind === 'file' && /\.json$/.test(t2)) await them(h2, 'du_lieu/' + t2); }
    if (appChon === 'sh' && h.kind === 'directory' && ten === 'web') for await (const [t2, h2] of h.entries()) {
      if (h2.kind === 'file' && /^chieu.*\.html$/.test(t2)) CHIEU_HTML[t2] = await (await h2.getFile()).text();
    }
  }
  return ds;
}

async function ghiTep(duong, noiDung) {
  const phan = duong.split('/');
  let d = thuMuc;
  for (const p of phan.slice(0, -1)) d = await d.getDirectoryHandle(p, {create: true});
  const f = await d.getFileHandle(phan[phan.length - 1], {create: true});
  const w = await f.createWritable();
  await w.write(noiDung); await w.close();
}
let hangGhi = Promise.resolve();

function qr(el, url) {
  try { const q = qrcode(0, 'M'); q.addData(url); q.make(); el.innerHTML = q.createSvgTag({cellSize: 4, margin: 2, scalable: true}); } catch (e) { el.textContent = ''; }
}

// Mỗi app chỉ một máy chủ trong trình duyệt này: hai cửa sổ cùng chạy App sinh hoạt sẽ xử lý mỗi lệnh hai lần.
const GIU = {};
const giuKhoa = ten => GIU[ten] || !navigator.locks ? Promise.resolve(true) : new Promise(ok =>
  navigator.locks.request('may_chu_nktv_' + ten, {ifAvailable: true}, l => { ok(!!l); if (l) { GIU[ten] = true; return new Promise(() => {}); } }));

$('#batDau').onclick = async () => {
  const app = APPS[appChon];
  if (!(await giuKhoa(app.ten))) return alert(`${app.nhan} đang chạy ở một cửa sổ khác của trình duyệt này. Cửa sổ này hãy chọn app còn lại.`);
  let maTao = localStorage.getItem('cn_ma_tao') || $('#maTao').value.trim();
  $('#batDau').disabled = true; $('#tt1').textContent = 'Đang đọc thư mục…';
  let tep;
  try { tep = await docTep(); } catch (e) { $('#tt1').textContent = ''; $('#batDau').disabled = false; return alert('Không đọc được thư mục: ' + e.message); }
  // mã phòng cố định theo app trên laptop này, để mã QR in sẵn vẫn dùng được
  let phong = localStorage.getItem('cn_phong_' + app.ten), biMat = localStorage.getItem('cn_bm_' + app.ten);
  if (!phong || !biMat) { phong = (app.ten === 'sh' ? 'sh' : 'dt') + ngauNhien(8); biMat = ngauNhien(32); localStorage.setItem('cn_phong_' + app.ten, phong); localStorage.setItem('cn_bm_' + app.ten, biMat); }
  try { const ch = JSON.parse(new TextDecoder().decode(tep.find(t => t.duong === 'cau_hinh.json').byte)); comboDangChay = ch.combo || 'combo01'; } catch (e) { /* chưa có cau_hinh.json */ }
  const linkNha = `${GOC_TRANG}${app.thu_muc}/index.html?p=${phong}`;
  tho = new Worker('tho.js');
  tho.onmessage = async e => {
    const m = e.data;
    if (m.loai === 'log') log(m.chu);
    else if (m.loai === 'loi') { log('LỖI: ' + m.chu); $('#tt1').textContent = 'Lỗi: ' + m.chu; if (/sai_ma_tao/.test(m.chu)) { localStorage.removeItem('cn_ma_tao'); alert('Mã máy chủ chưa đúng.'); } $('#batDau').disabled = false; }
    else if (m.loai === 'san_sang') {
      if (maTao) localStorage.setItem('cn_ma_tao', maTao);
      $('#b1').classList.add('an'); $('#b2').classList.remove('an');
      $('#tenApp').textContent = app.nhan + ' · thư mục ' + thuMuc.name; $('#maPhong').textContent = phong; $('#pin').textContent = m.pin || '(xem cau_hinh.json)';
      $('#linkNha').href = linkNha; $('#linkNha').textContent = linkNha; qr($('#qrNha'), linkNha);
      $('#ghiChieu').textContent = app.ten === 'sh' ? 'Màn chiếu sinh hoạt lấy bản trình chiếu từ thư mục trên laptop này, nên phải mở ở đây. Slide 1 tự hiện mã QR mới.' : 'Màn chiếu Đấu trường hỏi PIN như cũ.';
      document.title = '● ' + app.nhan + ' · máy chủ';
      try { await navigator.wakeLock.request('screen'); } catch (x) { /* bỏ qua */ }
    }
    else if (m.loai === 'thong_ke') {
      const t = m.tk; $('#sYc').textContent = t.yeu_cau; $('#sPost').textContent = t.post; $('#sGuong').textContent = t.guong_dang_theo; $('#sVong').textContent = t.vong_ms; $('#sLoi').textContent = t.loi; $('#canh').textContent = '';
    }
    else if (m.loai === 'mat_mang') $('#canh').textContent = `Mất kết nối Supabase (lần ${m.lan}). Kiểm tra Internet của laptop. Nếu mất lâu: Dừng máy chủ, chạy chay_may_chu.bat như cũ.`;
    else if (m.loai === 'ghi_tep') {
      hangGhi = hangGhi.then(() => ghiTep(m.duong, m.noi_dung)).then(() => { $('#sGhi').textContent = new Date().toLocaleTimeString('vi-VN'); })
        .catch(x => log('Chưa ghi được ' + m.duong + ': ' + x.message));
    }
    else if (m.loai === 'da_dung') { log('Đã dừng máy chủ.'); tho.terminate(); tho = null; document.title = 'Máy chủ đã dừng'; }
  };
  const cauNoiPy = await (await fetch('cau_noi_py.py', {cache: 'no-store'})).text();
  tho.postMessage({lenh: 'bat_dau', cfg: CFG, app, phong, bi_mat: biMat, ma_tao: maTao, pyodide: PYODIDE, cau_noi_py: cauNoiPy,
    dia_chi: app.ten === 'sh' ? `${GOC_TRANG}sinh-hoat/index.html?p=${phong}` : '', tep}, tep.map(t => t.byte));
};

$('#moChieu').onclick = () => {
  const app = APPS[appChon];
  // cửa sổ riêng (không phải tab): tab Máy chủ vẫn là tab đang mở của cửa sổ mình, trình duyệt không cho ngủ
  window.open(`${GOC_TRANG}${app.thu_muc}/chieu.html?p=${localStorage.getItem('cn_phong_' + app.ten)}`, 'chieu_' + app.ten, 'popup,width=1280,height=720');
};
// tab màn chiếu sinh hoạt xin bản trình chiếu (có slide chốt, không để trên mạng)
const kenh = new BroadcastChannel('cn_chieu');
kenh.onmessage = e => {
  if (!e.data || e.data.xin !== 'chieu' || !tho || !Object.keys(CHIEU_HTML).length) return;   // tab Đấu trường không trả lời
  const html = CHIEU_HTML[`chieu_${comboDangChay}.html`] || CHIEU_HTML['chieu.html'];
  kenh.postMessage({html: html || null, loi: html ? null : `Thư mục web\\ không có chieu_${comboDangChay}.html`});
};
$('#ghiNgay').onclick = () => tho && tho.postMessage({lenh: 'ghi_ngay'});
$('#dung').onclick = () => { if (tho && confirm('Dừng máy chủ? Các máy nhà sẽ mất kết nối.')) tho.postMessage({lenh: 'dung'}); };
window.addEventListener('beforeunload', e => { if (tho) { e.preventDefault(); e.returnValue = ''; } });
capNhatNut();
