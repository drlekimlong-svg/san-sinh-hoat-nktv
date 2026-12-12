/* Nối bản trình chiếu với máy chủ app: thay dữ liệu mô phỏng bằng dữ liệu thật của các nhà.
   Chỉ chạy khi trang được mở từ máy chủ app; mở riêng lẻ thì bản trình chiếu vẫn chạy với dữ liệu mô phỏng. */
(() => {
'use strict';
const DK = window.DECK;
if (!DK || typeof APP === 'undefined') return;
const {esc, api} = APP;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
let token = null, D = null, slideV = null, bocLuc = null, henSlide = null, phienLuc;
const nha = id => D.nha_ds.find(n => n.id === id);
const chip = n => DK.chip(n);
const lenh = (l, du = {}) => api('/api/chieu', {token, lenh: l, ...du}).catch(e => APP.bao(e.message, 'loi'));
const MAU5 = ['#1D5C42', '#16324F', '#7E8FA0', '#A8C3B6', '#B7791F'];

const css = document.createElement('style');
css.textContent = `
.song .nhan-mp,.song .nut-mp,.song .gio-mp,.song .nut-gio-that,.song .ghi-thu,.song .nut-dap-an{display:none!important}
.trinh-mang.co-phieu .tm-so{font-size:100px;grid-column:2;grid-row:3;align-self:start;margin-top:14px}
.tm-p{display:none}
.trinh-mang.co-phieu .tm-p{display:block;grid-column:1;grid-row:3;overflow:hidden;font-size:21px;line-height:1.35;background:#fff;border:1.5px solid #C2CAD2;border-radius:10px;padding:12px 16px;margin:12px 0}
.tm-p b{color:#16324F}.tm-p p{margin:0 0 6px}
#tb-song{position:fixed;left:50%;top:10px;transform:translateX(-50%);background:#F3E3C0;color:#5A3D08;border:2px solid #B7791F;font:700 20px "Segoe UI";padding:10px 22px;border-radius:12px;z-index:26;max-width:90vw;display:none}
#dn-chieu{position:fixed;inset:0;background:rgba(14,24,34,.92);display:flex;align-items:center;justify-content:center;z-index:45;font-family:"Segoe UI";color:#fff}
#dn-chieu .hop{background:#16324F;border-radius:14px;padding:24px 28px;width:min(420px,92vw)}
#dn-chieu input{width:100%;font:700 26px "Segoe UI";padding:8px 12px;margin:10px 0;border-radius:8px;border:0}
#dn-chieu button{font:700 18px "Segoe UI";padding:10px 18px;border-radius:8px;border:0;background:#1D5C42;color:#fff;cursor:pointer}
.qr-song{background:#fff;border-radius:10px;padding:6px;flex:none}
.qr-song svg{width:170px;height:170px;display:block}
.vao-chu .ma-lon{font:700 40px "Segoe UI";letter-spacing:.12em;color:#A8C3B6}
.vao-chu code{font-size:15px;word-break:break-all}
#cs-bang{position:absolute;inset:0;z-index:13;background:var(--nen,#DCE2E8);padding:30px 70px 26px;display:none;flex-direction:column;gap:14px;font-family:"Segoe UI",sans-serif;color:var(--muc,#17231E)}
#cs-bang.mo{display:flex}
#cs-bang h1{margin-top:4px}
#cs-bang table{border-collapse:separate;border-spacing:0;width:100%;background:#fff;border:1.5px solid var(--vien,#C2CAD2);border-radius:12px;overflow:hidden;font-size:25px;line-height:1.25}
#cs-bang th,#cs-bang td{padding:11px 12px;border-bottom:1px solid var(--vien,#C2CAD2);text-align:center;vertical-align:middle}
#cs-bang tr:last-child td{border-bottom:0}
#cs-bang th{background:#E9EDF1;font-size:19px}
#cs-bang th:first-child,#cs-bang td:first-child{text-align:left}
#cs-bang td.ten b{color:var(--navy,#16324F)}
#cs-bang .dv{display:block;font-size:17px;color:var(--mo,#4A524D);font-weight:600}
#cs-bang td.dung{background:#DDEBE3;color:#1D5C42;font-weight:700}
#cs-bang td.sai{background:#F4DADA;color:#A33A3A;font-weight:700}
#cs-bang td.trong{color:#9AA5AE}
#cs-bang td.da{font-weight:700;color:var(--navy,#16324F);white-space:nowrap}
#cs-bang td.an{color:#9AA5AE;font-size:30px}
#cs-bang .cs-ct{flex:1;min-height:0;overflow:auto;font-size:19px;line-height:1.4;color:var(--mo,#4A524D)}
#cs-bang .cs-ct p{margin:0 0 7px}
#cs-bang .cs-ct b{color:var(--navy,#16324F)}
#ta-bang{position:absolute;inset:0;z-index:13;background:var(--nen,#DCE2E8);padding:30px 70px 26px;display:none;flex-direction:column;gap:14px;font-family:"Segoe UI",sans-serif;color:var(--muc,#17231E)}
#ta-bang.mo{display:flex}
#ta-bang .ta-boc{display:flex;flex-wrap:wrap;gap:14px 26px;align-items:center;font:700 30px "Segoe UI";color:var(--navy,#16324F)}
#ta-bang .ta-boc .nha{font-size:30px;padding:8px 22px 8px 16px}
#ta-bang .ta-bm{flex:1;min-height:0;overflow:auto;font-size:22px;line-height:1.45}
#ta-bang .ta-bm .p{background:#fff;border:1.5px solid var(--vien,#C2CAD2);border-radius:10px;padding:8px 16px;margin:0 0 8px}
#ta-bang .ta-bm .p b{color:var(--navy,#16324F)}
#ta-bang .ta-bm .the-mau{font-size:17px;color:var(--mo,#4A524D)}
#cs-bang h1,#ta-bang h1{color:var(--navy,#16324F);border-bottom:4px solid var(--xanh,#1D5C42)}
#cs-bang .kicker,#ta-bang .kicker{color:var(--xanh,#1D5C42)}
#cs-bang .ghi,#ta-bang .ghi{color:var(--mo,#4A524D)}
#cs-bang .nut,#ta-bang .nut{background:#fff;color:var(--navy,#16324F);border-color:var(--navy,#16324F)}
#cs-bang .nut.chinh,#ta-bang .nut.chinh{background:var(--xanh,#1D5C42);border-color:var(--xanh,#1D5C42);color:#fff}
#cs-bang .nut.dang,#ta-bang .nut.dang{background:var(--navy,#16324F);color:#fff}
#th-bang{position:absolute;inset:0;z-index:14;background:var(--nen,#DCE2E8);padding:26px 60px 22px;display:none;flex-direction:column;gap:12px;font-family:"Segoe UI",sans-serif;color:var(--muc,#17231E)}
#th-bang.mo{display:flex}
#th-bang .dau{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
#th-bang .kicker{color:var(--xanh,#1D5C42);font:700 20px "Segoe UI"}
#th-bang h1{color:var(--navy,#16324F);border-bottom:4px solid var(--xanh,#1D5C42);margin:2px 0 0;font-size:40px;line-height:1.15;padding-bottom:6px}
#th-bang .dk{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:760px}
#th-bang .nut{background:#fff;color:var(--navy,#16324F);border:1.5px solid var(--navy,#16324F)}
#th-bang .nut.dang{background:var(--navy,#16324F);color:#fff}
#th-bang .th-dh{font:700 54px "Segoe UI";font-variant-numeric:tabular-nums;color:var(--navy,#16324F);line-height:1}
#th-bang .th-dh.sap{color:#B7791F}#th-bang .th-dh.het{color:#A33A3A}
#th-bang .than{flex:1;min-height:0;overflow:auto}
#th-bang .th-de{display:grid;grid-template-columns:1.15fr 1fr;gap:22px;align-items:start}
#th-bang .th-de.mot{grid-template-columns:1fr}
#th-bang .th-chu{font-size:29px;line-height:1.42;margin:0 0 12px}
#th-bang table{border-collapse:separate;border-spacing:0;width:100%;background:#fff;border:1.5px solid var(--vien,#C2CAD2);border-radius:10px;overflow:hidden;font-size:23px;line-height:1.3}
#th-bang th,#th-bang td{padding:7px 12px;border-bottom:1px solid var(--vien,#C2CAD2);text-align:left;vertical-align:top}
#th-bang tr:last-child th,#th-bang tr:last-child td{border-bottom:0}
#th-bang th{background:#E9EDF1;width:40%}
#th-bang ol.th-cau{font-size:27px;line-height:1.38;margin:6px 0 0;padding-left:34px}
#th-bang ol.th-cau li{margin-bottom:8px}
#th-bang .th-q{font:700 26px/1.35 "Segoe UI";color:var(--navy,#16324F);background:#fff;border-left:6px solid var(--xanh,#1D5C42);border-radius:8px;padding:10px 16px;margin-bottom:12px}
#th-bang .th-bai{display:flex;flex-direction:column;height:100%}
#th-bang .th-6{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:minmax(0,1fr);gap:12px}
#th-bang .th-o{background:#fff;border:1.5px solid var(--vien,#C2CAD2);border-top:6px solid var(--m,#16324F);border-radius:10px;padding:8px 14px;font-size:24px;line-height:1.36;overflow:auto;white-space:pre-wrap}
#th-bang .th-o .nha{margin-bottom:4px}
#th-bang .trong{color:#9AA5AE}
#th-bang .th-da{font-size:22px;line-height:1.38}
#th-bang .th-da ol{columns:2;column-gap:34px}#th-bang .th-da li{break-inside:avoid}
#th-bang .th-da h3{margin:0 0 6px;color:var(--xanh,#1D5C42);font-size:22px}
#th-bang .th-da ol{margin:0;padding-left:26px}#th-bang .th-da li{margin-bottom:7px}
#th-bang .th-da .ng{display:block;font-size:15px;color:var(--mo,#4A524D)}
#th-bang .th-tv{background:#fff;border-left:6px solid #B7791F;border-radius:8px;padding:8px 14px;margin-top:10px}
#th-bang .th-diem{font-size:30px}#th-bang .th-diem th,#th-bang .th-diem td{text-align:center;vertical-align:middle;width:auto;padding:12px}
#th-bang .th-diem td:first-child,#th-bang .th-diem th:first-child{text-align:left}
#th-bang .th-diem .cot-dang{background:#DDEBE3;font-weight:700}
#th-bang .th-diem .nha{font-size:26px;padding:4px 16px 4px 12px}
#th-bang .ghi{color:var(--mo,#4A524D);font-size:18px}
#mc-bang{position:absolute;inset:0;z-index:15;background:var(--nen,#DCE2E8);padding:26px 60px 22px;display:none;flex-direction:column;gap:14px;font-family:"Segoe UI",sans-serif;color:var(--muc,#17231E)}
#mc-bang.mo{display:flex}
#mc-bang .dau{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
#mc-bang .kicker{color:var(--xanh,#1D5C42);font:700 20px "Segoe UI"}
#mc-bang h1{color:var(--navy,#16324F);border-bottom:4px solid var(--xanh,#1D5C42);margin:2px 0 0;font-size:40px;line-height:1.15;padding-bottom:6px}
#mc-bang h1 .nha{font-size:28px;padding:4px 16px 4px 12px;vertical-align:middle}
#mc-bang .nut{background:#fff;color:var(--navy,#16324F);border:1.5px solid var(--navy,#16324F)}
#mc-bang .mc-dh{font:700 64px "Segoe UI";font-variant-numeric:tabular-nums;color:var(--navy,#16324F);line-height:1}
#mc-bang .mc-dh.sap{color:#B7791F}#mc-bang .mc-dh.het{color:#A33A3A}
#mc-bang .than{flex:1;min-height:0;overflow:auto}
#mc-bang .mc-luot{display:grid;grid-template-columns:330px 1fr 1fr;gap:20px;align-items:center;background:#fff;border:1.5px solid var(--vien,#C2CAD2);border-left:10px solid var(--vien,#C2CAD2);border-radius:12px;padding:20px 26px;margin-bottom:16px;font-size:30px;line-height:1.3}
#mc-bang .mc-luot.dang{border-color:var(--xanh,#1D5C42);box-shadow:0 0 0 3px var(--xanh,#1D5C42)}
#mc-bang .mc-luot b{color:var(--navy,#16324F)}
#mc-bang .mc-luot small{display:block;font-size:19px;color:var(--mo,#4A524D);font-weight:600}
#mc-bang .mc-luot .nha{font-size:26px;padding:4px 16px 4px 12px}
#mc-bang .mc-ss{display:grid;grid-template-columns:1.35fr 1fr;gap:22px;height:100%}
#mc-bang .mc-trai{display:flex;flex-direction:column;gap:10px;min-height:0}
#mc-bang table{border-collapse:separate;border-spacing:0;width:100%;background:#fff;border:1.5px solid var(--vien,#C2CAD2);border-radius:10px;overflow:hidden;font-size:23px;line-height:1.25;table-layout:fixed}
#mc-bang th,#mc-bang td{padding:5px 12px;border-bottom:1px solid var(--vien,#C2CAD2);text-align:center;vertical-align:middle}
#mc-bang th:first-child,#mc-bang td:first-child{text-align:left}
#mc-bang th{background:#E9EDF1;font-size:19px}
#mc-bang th .nha{font-size:16px;padding:3px 10px 3px 8px}
#mc-bang tr:last-child td{border-bottom:0}
#mc-bang td.m0{background:#F4DADA;color:#A33A3A;font-weight:700}#mc-bang td.m1{background:#F6EBD3;color:#7A5410;font-weight:700}#mc-bang td.m2{background:#DDEBE3;color:#1D5C42;font-weight:700}
#mc-bang tr.tong td{font-weight:700;font-size:26px;background:#F4F6F8}
#mc-bang .mc-fb{display:flex;flex-direction:column;gap:12px;min-height:0}
#mc-bang .mc-o{background:#fff;border:1.5px solid var(--vien,#C2CAD2);border-left:6px solid var(--xanh,#1D5C42);border-radius:10px;padding:10px 16px;font-size:23px;line-height:1.38;overflow:auto;flex:1;min-height:0}
#mc-bang .mc-o b{display:block;font-size:18px;color:var(--xanh,#1D5C42)}
#mc-bang .loi{color:#A33A3A;font-size:22px;line-height:1.3;margin:0;padding-left:28px}
#mc-bang .ghi{color:var(--mo,#4A524D);font-size:19px}
#tc-bang{position:absolute;inset:0;z-index:15;background:var(--nen,#DCE2E8);padding:26px 60px 22px;display:none;flex-direction:column;gap:16px;font-family:"Segoe UI",sans-serif;color:var(--muc,#17231E)}
#tc-bang.mo{display:flex}
#tc-bang .dau{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
#tc-bang .kicker{color:var(--xanh,#1D5C42);font:700 20px "Segoe UI"}
#tc-bang h1{color:var(--navy,#16324F);border-bottom:4px solid var(--xanh,#1D5C42);margin:2px 0 0;font-size:40px;line-height:1.15;padding-bottom:6px}
#tc-bang .nut{background:#fff;color:var(--navy,#16324F);border:1.5px solid var(--navy,#16324F)}
#tc-bang .than{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:22px;font-size:54px}
#tc-bang .tc-viet{background:#fff;border:1.5px solid var(--vien,#C2CAD2);border-left:12px solid var(--navy,#16324F);border-radius:14px;padding:28px 40px;font-size:1em;line-height:1.35;font-weight:600}
#tc-bang .tc-mau{background:#fff;border:1.5px solid var(--vien,#C2CAD2);border-left:12px solid var(--xanh,#1D5C42);border-radius:14px;padding:22px 40px;font-size:.8em;line-height:1.35}
#tc-bang .tc-viet b,#tc-bang .tc-mau b{display:block;font-size:20px;color:var(--xanh,#1D5C42);margin-bottom:6px}
#tc-bang table{border-collapse:separate;border-spacing:0;width:100%;background:#fff;border:1.5px solid var(--vien,#C2CAD2);border-radius:10px;overflow:hidden;line-height:1.3}
#tc-bang td{padding:8px 16px;border-bottom:1px solid var(--vien,#C2CAD2);vertical-align:top}
#tc-bang tr:last-child td{border-bottom:0}
#tc-bang td:first-child{width:1%;white-space:nowrap;font-size:21px;font-weight:700;color:var(--navy,#16324F)}
#tc-bang .en{font-size:27px}
#tc-bang .vi{font-size:19px;color:var(--mo,#4A524D)}
#tc-bang .ghi{color:var(--mo,#4A524D);font-size:21px}
#tl-bang{position:absolute;inset:0;z-index:16;background:var(--nen,#DCE2E8);padding:26px 60px 22px;display:none;flex-direction:column;gap:18px;font-family:"Segoe UI",sans-serif;color:var(--muc,#17231E)}
#tl-bang.mo{display:flex}
#tl-bang .dau{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
#tl-bang .kicker{color:var(--xanh,#1D5C42);font:700 20px "Segoe UI"}
#tl-bang h1{color:var(--navy,#16324F);border-bottom:4px solid var(--xanh,#1D5C42);margin:2px 0 0;font-size:40px;line-height:1.15;padding-bottom:6px}
#tl-bang .nut{background:#fff;color:var(--navy,#16324F);border:1.5px solid var(--navy,#16324F)}
#tl-bang .kn{background:#fff;border:1.5px solid var(--vien,#C2CAD2);border-left:12px solid var(--navy,#16324F);border-radius:14px;padding:26px 36px;font-size:46px;line-height:1.35;font-weight:600}
#tl-bang .kn.nho{font-size:26px;padding:14px 24px}
#tl-bang .dem{font-size:30px;color:var(--navy,#16324F)}
#tl-bang .dem b{font-size:44px}
#tl-bang .vong{display:grid;grid-template-columns:200px 1fr;gap:14px 20px;align-items:center;font-size:24px}
#tl-bang .vong > b{color:var(--navy,#16324F);font-size:26px}
#tl-bang .thanh{display:flex;height:84px;border-radius:12px;overflow:hidden;background:#fff;border:1.5px solid var(--vien,#C2CAD2)}
#tl-bang .thanh span{display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:26px;white-space:nowrap;overflow:hidden}
#tl-bang .thanh .dy{background:var(--xanh,#1D5C42)}
#tl-bang .thanh .kd{background:var(--navy,#16324F)}
#tl-bang .ket{font-size:34px;font-weight:700;color:var(--navy,#16324F)}
#tl-bang .ghi{color:var(--mo,#4A524D);font-size:21px}
`;
document.head.append(css);
const tb = document.createElement('div'); tb.id = 'tb-song'; document.body.append(tb);

/* ---------------- vào với vai màn chiếu ---------------- */
function hoiPin(loi = '') {
  let o = $('#dn-chieu');
  if (!o) { o = document.createElement('div'); o.id = 'dn-chieu'; document.body.append(o); }
  o.innerHTML = `<div class="hop"><b style="font-size:22px">Màn chiếu · nhập mã PIN</b><p style="color:#C9D6E0">Mã PIN in trên cửa sổ máy chủ, cùng mã của Ban cố vấn.</p>
    <input id="pin-chieu" type="password" inputmode="numeric" autofocus><div style="color:#F3B0B0;min-height:22px">${esc(loi)}</div><button id="vao-chieu">Mở màn chiếu</button></div>`;
  const vao = async () => {
    try { const d = await api('/api/vao', {vai: 'chieu', pin: $('#pin-chieu').value.trim()}); APP.datToken('chieu', d.token); token = d.token; o.remove(); batDau(); }
    catch (e) { hoiPin(e.message); }
  };
  $('#vao-chieu').onclick = vao;
  $('#pin-chieu').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') vao(); };
}

/* ---------------- vẽ từng slide bằng dữ liệu thật ---------------- */
const slideCo = sel => $$(sel).map(x => x.closest('.slide') || x);
function veBia() {
  const url = (D.dia_chi[0] || location.origin + '/') + '?ma=' + D.phien.ma_vao;
  let svg = '';
  try { const q = qrcode(0, 'M'); q.addData(url); q.make(); svg = q.createSvgTag({cellSize: 4, margin: 1, scalable: true}); } catch (e) { svg = ''; }
  $$('.vao-app').forEach(v => {
    const qr = $('.qr-gia, .qr-song', v);
    if (qr && svg) { const m = document.createElement('div'); m.className = 'qr-song'; m.innerHTML = svg; qr.replaceWith(m); }
    else if (qr && qr.classList.contains('qr-song') && svg) qr.innerHTML = svg;
    $('.vao-chu', v).innerHTML = `<b>Vào app nhóm</b><span><code>${esc(D.dia_chi[0] || '')}</code></span><span>Mã vào</span><span class="ma-lon">${esc(D.phien.ma_vao)}</span><span>Mỗi nhà tối đa 3 máy</span>`;
  });
}
function veKetNoi() {
  slideCo('[data-mp="ket-noi"]').forEach(s => {
    let dem = 0;
    $('.luoi-may', s).innerHTML = D.nha_ds.map(n => `<div class="hang-may">${chip(n)}${[1, 2, 3].map(k => { const on = (D.may[n.id] || []).includes(k); dem += on; return `<span class="o-may${on ? ' on' : ''}" style="--m:${n.mau}">Máy ${k}</span>`; }).join('')}</div>`).join('');
    $('.dem-ket-noi', s).textContent = `${dem}/18 máy đang kết nối`;
    DK.giuCay(s);
  });
}
function ve2a() {
  slideCo('[data-mp="buoc2a"]').forEach(s => {
    $('.trang-thai-nha', s).innerHTML = D.nha_ds.map(n => {
      const v = D.van_de[n.id], tt = v.gui ? 2 : v.so_dong ? 1 : 0;
      const nhan = tt === 2 ? `Đã gửi · ${v.so_dong} vấn đề` : tt === 1 ? `Đang soạn · ${v.so_dong} dòng` : 'Chưa có dòng nào';
      return `<div class="the tt-nha tt${tt}" style="--m:${n.mau}">${chip(n)}<div class="tt-nhan">${nhan}</div>${tt === 2 ? `<div class="tt-gio">gửi lúc ${APP.hhmm(v.gui)}</div>` : ''}</div>`;
    }).join('');
    DK.giuCay(s);
  });
}
function veNhiet() {
  slideCo('[data-mp="so-sanh"]').forEach(s => {
    const t = $('.nhiet', s), x = s._hien;
    // mỗi lần bấm hiện một vấn đề, nhiều nhà thấy hiện trước (23/11/2026): thứ tự và dòng ẩn do bản trình chiếu tính
    x.n = () => D.van_de_chuan.length; x.ve = veNhiet;
    const dem = D.van_de_chuan.map((_, k) => D.nha_ds.filter(n => D.ban_do[n.id][k]).length);
    t.classList.toggle('chot', !!D.chot);
    t.innerHTML = `<thead><tr><th>Vấn đề</th>${D.nha_ds.map(n => `<th data-nha="${n.id}">${chip(n)}</th>`).join('')}<th>Số nhà</th><th class="cot-chung">Chung</th></tr></thead><tbody>` +
      DK.thuTuSS(x, dem).map((k, j) => `<tr class="${DK.lopSS(x, j, dem[k])}"><td>${esc(D.van_de_chuan[k])}</td>${D.nha_ds.map(n => { const c = D.ban_do[n.id][k]; return `<td class="o${c ? ' co' : ''}" style="--m:${n.mau}">${c ? '✓' : ''}</td>`; }).join('')}<td class="dem">${dem[k]}</td><td class="cot-chung">✓</td></tr>`).join('') + '</tbody>';
    DK.nutHien(s);
    const nc = $('.nut-chot', s); if (nc) nc.textContent = D.chot ? 'Bỏ chốt' : 'Chốt danh sách chung';
    $('.chu-nhiet', s).textContent = DK.giu(D.chot ? 'Danh sách chung đã chốt. Dòng có vạch vàng: ít nhà thấy, Ban cố vấn nhấn lại.' : 'Vấn đề nhiều nhà thấy hiện trước, mỗi lần bấm một vấn đề. Ô có dấu ✓ khi bảng vấn đề của nhà có từ khóa của vấn đề. Dòng có vạch vàng: ít nhà thấy.');
    const bt = D.boc_tham;
    const th = $$('th[data-nha]', t);
    if (bt && bt.luc !== bocLuc) {
      const lan = bocLuc !== null; bocLuc = bt.luc;
      const xong = () => { th.forEach(x => { x.classList.remove('boc'); x.classList.toggle('chon', bt.ds.includes(x.dataset.nha)); }); $('.ket-boc', s).textContent = DK.giu(`Báo cáo: ${nha(bt.ds[0]).ten} và ${nha(bt.ds[1]).ten}. Bốn nhà còn lại bổ sung.`); };
      if (lan) { let k = 0; const iv = setInterval(() => { th.forEach(x => x.classList.remove('boc')); th[k++ % th.length].classList.add('boc'); if (k > 16) { clearInterval(iv); xong(); } }, 90); }
      else xong();
    } else if (bt) { th.forEach(x => x.classList.toggle('chon', bt.ds.includes(x.dataset.nha))); }
    DK.giuCay(t);
  });
}
function veThe() {
  slideCo('[data-mp="the"]').forEach(s => {
    $('.bang-the', s).innerHTML = `<div class="hang-the dau-bang"><span>Nhà</span><span>Câu hỏi đã gửi</span><span>Đạt</span><span>Thẻ đã mở</span></div>` +
      D.nha_ds.map(n => { const x = D.the[n.id]; return `<div class="hang-the">${chip(n)}<span class="so-lon">${x.gui}</span><span class="so-lon">${x.dat}</span><span class="o-the">${`<i style="background:${n.mau}"></i>`.repeat(x.the)}<b>${x.the}</b></span></div>`; }).join('');
    $('.ds-su', s).innerHTML = D.dien_bien.slice().reverse().slice(0, 8).map(e => `<li class="${/: câu hỏi đạt/.test(e.nd) ? 'dat' : /chưa đạt/.test(e.nd) ? 'chua' : ''}">${APP.hhmm(e.luc)} · ${esc(e.nd)}</li>`).join('') || '<li>Chưa có câu hỏi nào.</li>';
    DK.giuCay(s);
  });
}
function veBQ() {
  slideCo('[data-mp="bieu-quyet"]').forEach(s => {
    const bq = D.bieu_quyet, nd = bq.cau; if (!nd) return;
    $('.tinh-huong', s).textContent = DK.giu(nd.cau);
    $$('.bq-nut', s).forEach(b => b.classList.toggle('dang', (b.dataset.v === bq.vong && bq.mo) || (b.dataset.v === 'ss' && bq.hien === 'ss')));
    const cot = $('.bq-cot', s), hien = bq.hien || (bq.vong || null);
    if (hien === 'ss') {
      const dem = v => Object.fromEntries(nd.lua_chon.map(([c]) => [c, Object.values(bq.phieu[v]).filter(x => x === c).length]));
      const a = dem('v1'), b = dem('v2');
      cot.innerHTML = nd.lua_chon.map(([c, ten]) => `<div class="bq-o"><h3><span>${c}</span>${esc(ten)}</h3><div class="bq-ss"><div class="cot v1"><b>${a[c]}</b><i style="height:${a[c] / 6 * 100}%"></i><small>Vòng 1</small></div><div class="cot v2"><b>${b[c]}</b><i style="height:${b[c] / 6 * 100}%"></i><small>Vòng 2</small></div></div></div>`).join('');
    } else {
      const ph = hien ? bq.phieu[hien] : {};
      cot.innerHTML = nd.lua_chon.map(([c, ten]) => { const ds = Object.entries(ph).filter(([, x]) => x === c); return `<div class="bq-o"><h3><span>${c}</span>${esc(ten)}</h3><div class="bq-chips">${ds.length ? ds.map(([id]) => chip(nha(id))).join('') : `<span class="bq-trong">${hien ? (bq.mo ? 'Đang chờ các nhà bấm' : 'Không có nhà nào') : 'Chưa mở biểu quyết'}</span>`}</div></div>`; }).join('');
    }
    DK.giuCay(cot);
  });
}
function veHD() {
  slideCo('[data-mp="hang-doi"]').forEach(s => {
    const tt = x => x.tt === 'xong' ? 2 : x.tt === 'dang' ? 0 : 1;
    const ds = D.hang_doi.slice().sort((a, b) => tt(a) - tt(b) || b.phieu - a.phieu).slice(0, 6);
    $('.hang-doi', s).innerHTML = ds.map(x => `<div class="the hd ${x.tt}"><span class="bau" style="cursor:default">▲<b>${x.phieu}</b></span><div><div class="hd-cau">${esc(x.cau)}</div><div class="hd-nguon">${chip(nha(x.nha))}</div></div><div class="hd-nut"><button class="nut nho" data-id="${x.id}" data-tt="dang">Đang hỏi</button><button class="nut nho" data-id="${x.id}" data-tt="xong">Đã trả lời</button></div></div>`).join('') || '<p class="ghi">Chưa có câu hỏi nào. Các nhà gửi câu hỏi từ máy của nhà.</p>';
    DK.giuCay(s);
  });
}
function veTN() {
  slideCo('.tn-ket').forEach(s => {
    const tl = D.trac_nghiem.ti_le, coTl = tl.some(x => x !== null && x !== '');
    const thap = coTl ? Math.min(...tl.filter(x => x !== null && x !== '')) : null;
    const tb = D.nha_ds.map(n => [n, D.tn_tb[n.id]]);
    $('.tn-ket', s).innerHTML = `<div class="the tl-dung"><div class="tieu-the">Điểm trung bình theo nhà (thang 10)</div>
        ${tb.map(([n, v]) => `<div class="dong" style="grid-template-columns:200px 1fr 64px">${chip(n)}<span class="thanh"><i style="width:${v === null ? 0 : v * 10}%;background:${n.mau}"></i></span><b>${v === null ? '—' : DK.fmt(v, 1)}</b></div>`).join('')}</div>
      <div class="the tl-dung"><div class="tieu-the">Tỷ lệ đúng của 5 câu</div>
        ${tl.map((p, k) => `<div class="dong${p !== null && p === thap ? ' thap' : ''}"><span>Câu ${k + 1}</span><span class="thanh"><i style="width:${p === null ? 0 : p}%"></i></span><b>${p === null ? '—' : Math.round(p) + '%'}</b></div>`).join('')}
        <p class="ghi">${coTl ? 'Câu màu vàng đúng ít nhất: chữa câu này trước.' : 'Ban cố vấn nhập tỷ lệ đúng từ app Thành viên sau khi cả CLB làm xong.'}</p></div>`;
    DK.giuCay(s);
  });
}
function veMotPhut() {
  ['hoc', 'chua'].forEach(k => $$(`.may-tu[data-tu="${k}"]`).forEach(el => {   // slide phiếu một phút có ở cả buổi 2 và buổi 3
    const dem = new Map();
    D.phieu_1p.forEach(x => { const t = (x[k] || '').trim(); if (!t) return; const kh = APP.khongDau(t).replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' '); const c = dem.get(kh) || {t, n: 0}; c.n++; dem.set(kh, c); });
    const ds = [...dem.values()].sort((a, b) => b.n - a.n).slice(0, 14);
    el.innerHTML = ds.length ? ds.map(x => `<span style="font-size:${Math.min(42, 18 + x.n * 4)}px">${esc(x.t.length > 70 ? x.t.slice(0, 68) + '…' : x.t)}</span>`).join('') : '<span style="font-size:20px;color:#7E8FA0">Chưa có phiếu nào.</span>';
    DK.giuCay(el);
  }));
}
function veDiem() {
  const el = $('.diem-nha'); if (!el) return;
  const ds = D.nha_ds.map(n => ({n, d: D.diem[n.id]})).sort((a, b) => b.d.tong - a.d.tong);
  const max = Math.max(10, ...ds.map(x => x.d.tong));
  // có tình huống chung (buổi 3) thì thêm một phần màu giữa trắc nghiệm và điểm thưởng
  const coTH = !!D.tinh_huong, mau = coTH ? [...MAU5.slice(0, 4), '#5E7083', MAU5[4]] : MAU5;
  const phan = d => coTH ? [d.cau_hoi, d.doi, d.phan_bien, d.trac_nghiem, d.tinh_huong, Math.max(0, d.thuong)] : [d.cau_hoi, d.doi, d.phan_bien, d.trac_nghiem, Math.max(0, d.thuong)];
  el.innerHTML = ds.map(({n, d}) => `<div class="dn-dong">${chip(n)}<div class="dn-thanh">${phan(d).map((v, j) => `<i style="width:${v / max * 100}%;background:${mau[j]}" title="${v}"></i>`).join('')}</div><span class="dn-tong">${DK.fmt(d.tong, 1).replace(/,0$/, '')}</span></div>`).join('');
  const ten = coTH ? ['Câu hỏi đạt', 'DOI mở được', 'Phản biện có căn cứ', 'Trắc nghiệm (thang 10)', 'Tình huống (thang 10)', 'Điểm thưởng'] : ['Câu hỏi đạt', 'DOI mở được', 'Phản biện có căn cứ', 'Trắc nghiệm (thang 10)', 'Điểm thưởng'];
  const cg = $('.chu-giai-dn'); if (cg) cg.innerHTML = ten.map((t, j) => `<span><i style="background:${mau[j]}"></i>${t}</span>`).join('');
  const gh = el.closest('.slide').querySelector('.than .ghi');
  if (gh) gh.textContent = DK.giu('Câu hỏi đạt, DOI mở được, câu phản biện có căn cứ mỗi thứ 1 điểm; trắc nghiệm lấy điểm trung bình của nhà quy về thang 10; ' +
    (coTH ? 'tình huống chung lấy tổng điểm các tình huống chia số tình huống (thang 10); ' : '') + 'điểm thưởng do Ban cố vấn cho khi nhà trả lời tốt câu hỏi đột xuất. Không tính điểm cho tốc độ.');
  DK.giuCay(el.closest('.slide'));
}
function veLich() {
  const p = D.phien, bc = (D.buoc_ds[p.buoi] || []).find(x => x.id === p.buoc);
  if (!bc) return;
  const dh = p.dong_ho, c = APP.conLai(dh);
  let rel = bc.bd + 0.5;
  if (c !== null && dh.nhan === bc.ten && dh.giay) rel = bc.bd + Math.min(bc.kt - bc.bd - 0.05, Math.max(0, (dh.giay - c) / 60));
  DK.datGio(900 + rel);
}
function vePhieuNha() {
  const tm = $('.trinh-mang'); if (!tm || !tm.classList.contains('co-phieu') || !D) return;
  const id = DK.tm() && DK.tm().nha ? DK.tm().nha() : D.nha_ds[0].id, v = D.nhan_dinh[id] || {};
  const dong = [['nhan_dinh', 'Nhận định'], ['du_kien', 'Dữ kiện'], ['huong_dan', 'Hướng dẫn'], ['xu_tri', 'Xử trí'], ['tu_van', 'Tư vấn'], ['moc', 'Mốc theo dõi']];
  const p = $('.tm-p', tm);
  const html = dong.map(([k, t]) => v[k] ? `<p><b>${t}:</b> ${esc(v[k])}</p>` : '').join('') || '<p>Nhà chưa gửi phiếu nhận định.</p>';
  if (p._html !== html) { p.innerHTML = html; p._html = html; DK.giuCay(p); }
}
/* ---------------- bảng chỉ số tự tính của 6 nhà (phím C; trong bảng phím D hiện đáp án) ----------------
   Đọc khối chi_so của tệp nội dung. Ô cần thẻ dữ kiện chỉ hiện khi đã hiện đáp án, để không gợi thẻ cho cả CLB. */
let csMo = false, csDa = false;
const csEl = document.createElement('div'); csEl.id = 'cs-bang'; csEl.setAttribute('aria-label', 'Chỉ số tự tính của 6 nhà');
(document.getElementById('san') || document.body).append(csEl);
function veCS() {
  if (!D || !csMo) return;
  const ds = D.chi_so || [], hang = ds.filter(c => c.nha_nhap && (csDa || !c.can_the.length));
  const giaTri = (nid, c) => String((D.chi_so_nha[nid] || {})[c.ma] ?? '').trim();
  const dv = c => c.don_vi ? ' ' + esc(c.don_vi) : '';
  const o = (n, c) => {
    const g = giaTri(n.id, c), k = csDa ? APP.kiemCS(g, c) : null;
    const chu = g ? esc(g.length > 14 ? g.slice(0, 13) + '…' : g) : '—';
    return `<td class="${!g ? 'trong' : k === true ? 'dung' : k === false ? 'sai' : ''}">${chu}${k === true ? ' ✓' : k === false ? ' ✗' : ''}</td>`;
  };
  const bang = hang.length ? `<table><thead><tr><th>Chỉ số</th>${D.nha_ds.map(n => `<th>${chip(n)}</th>`).join('')}<th>Đáp án</th>${csDa ? '<th>Nhà đúng</th>' : ''}</tr></thead><tbody>` +
    hang.map(c => `<tr><td class="ten"><b>${esc(c.nhan)}</b>${c.don_vi ? `<span class="dv">${esc(c.don_vi)}</span>` : ''}</td>${D.nha_ds.map(n => o(n, c)).join('')}` +
      (csDa ? `<td class="da">${APP.soCS(c.dap_an, c)}${dv(c)}</td><td>${D.nha_ds.filter(n => APP.kiemCS(giaTri(n.id, c), c) === true).length}/${D.nha_ds.length}</td>` : '<td class="an">?</td>') + '</tr>').join('') +
    '</tbody></table>' : '<p class="ghi">Combo này không có ô chỉ số cho các nhà tự nhập.</p>';
  const ct = csDa ? ds.filter(c => c.cach_tinh || !c.nha_nhap).map(c => `<p><b>${esc(c.nhan)} = ${APP.soCS(c.dap_an, c)}${dv(c)}.</b> ${esc(c.cach_tinh)}</p>`).join('') : '';
  csEl.innerHTML = `<div class="dau"><div class="kicker">Chỉ số tự tính · Ban cố vấn mở khi chốt</div>
      <div class="dk"><button class="nut nho cs-da-nut ${csDa ? 'dang' : ''}">${csDa ? 'Ẩn đáp án' : 'Hiện đáp án'} · D</button><button class="nut nho cs-dong">Đóng · Esc</button></div></div>
    <h1>Câu trả lời của 6 nhà${csDa ? ' so với đáp án' : ''}</h1>${bang}
    <div class="cs-ct">${ct || (csDa ? '' : '<p>Nhấn D để hiện đáp án và cách tính.</p>')}</div>`;
  DK.giuCay(csEl);
}
const moCS = () => { dongTA(); csMo = true; csDa = false; csEl.classList.add('mo'); veCS(); };
const dongCS = () => { csMo = false; csEl.classList.remove('mo'); };
const doiDaCS = () => { csDa = !csDa; veCS(); };
csEl.addEventListener('click', e => { if (e.target.closest('.cs-da-nut')) doiDaCS(); else if (e.target.closest('.cs-dong')) dongCS(); });

/* ---------------- tiếng Anh mức 2, 3 (phím T): thứ tự bốc thăm và bài mẫu ----------------
   Bốc thăm mới thì bảng tự mở. Bài mẫu chỉ có khi Ban cố vấn đã mở phần bai-mau. Combo 01 không dùng bảng này. */
let taMo = false, taBocLuc;
const taEl = document.createElement('div'); taEl.id = 'ta-bang'; taEl.setAttribute('aria-label', 'Tiếng Anh: bốc thăm và bài mẫu');
(document.getElementById('san') || document.body).append(taEl);
const coTA = () => D && D.ta && (D.ta.boc_tham || D.ta.co_bai_mau);
function veTA() {
  if (!coTA()) return;
  const ta = D.ta, boc = ta.boc;
  if (boc && taBocLuc !== undefined && boc.luc !== taBocLuc) { taBocLuc = boc.luc; moTA(); return; }
  taBocLuc = boc ? boc.luc : null;
  if (!taMo) return;
  const bm = ta.bai_mau;
  taEl.innerHTML = `<div class="dau"><div class="kicker">Tiếng Anh · trình ca</div>
      <div class="dk">${ta.boc_tham ? `<button class="nut nho ${boc ? '' : 'chinh'} ta-boc-nut">${boc ? 'Bốc thăm lại' : `Bốc thăm ${ta.boc_tham} nhà`}</button>` : ''}<button class="nut nho ta-dong">Đóng · Esc</button></div></div>
    <h1>${bm ? 'Bài mẫu' : 'Thứ tự trình'}</h1>
    ${ta.boc_tham ? (boc ? `<div class="ta-boc">${boc.ds.map((id, k) => `<span>${k + 1}. ${chip(nha(id))}</span>`).join('')}</div>` : '<p class="ghi">Chưa bốc thăm. Bấm nút ở góc phải hoặc ở mục Tiếng Anh của Ban cố vấn.</p>') : ''}
    ${bm ? `<div class="ta-bm">${bm.part.map(p => `<div class="p">${p.nha ? chip(nha(p.nha)) + ' ' : ''}<b>${esc(p.tieu)}</b><div lang="en">${esc(p.doan)}</div>${p.the_mau ? `<div class="the-mau" lang="en">Thẻ mẫu: ${esc(p.the_mau)}</div>` : ''}</div>`).join('')}</div>`
      : (ta.co_bai_mau ? '<p class="ghi">Bài mẫu chưa mở. Ban cố vấn mở ở mục Tiếng Anh khi các nhà đã trình xong.</p>' : '')}`;
  DK.giuCay(taEl);
}
function moTA() { if (!coTA()) return; dongCS(); taMo = true; taEl.classList.add('mo'); veTA(); }
function dongTA() { taMo = false; taEl.classList.remove('mo'); }
taEl.addEventListener('click', e => {
  if (e.target.closest('.ta-dong')) dongTA();
  else if (e.target.closest('.ta-boc-nut') && (!D.ta.boc || confirm('Bốc thăm lại? Thứ tự cũ sẽ bị thay.'))) lenh('boc_tham_ta');
});

/* ---------------- tình huống chung buổi 3 (30/11/2026) ----------------
   Bảng do Ban cố vấn chọn trên máy của mình (đề, bài các nhà theo từng câu, đáp án, điểm); Esc ẩn tạm trên laptop tới lần Ban cố vấn đổi bảng.
   Máy chủ chỉ gửi bài các nhà khi bài đã khóa, đáp án khi đang chiếu đáp án. */
let thAn = false, thKy = null;
const thEl = document.createElement('div'); thEl.id = 'th-bang'; thEl.setAttribute('aria-label', 'Tình huống chung');
(document.getElementById('san') || document.body).append(thEl);
const thMo = () => !!(D && D.tinh_huong && D.tinh_huong.trang.xem && !thAn);
const thCauDs = t => t.de.flatMap((p, h) => p.cau.map((c, j) => ({pha: 'ab'[h], j, c, n: p.cau.length})));
function veTH() {
  const T = D && D.tinh_huong;
  if (!T) return;
  const s = T.trang, ky = [s.dang, s.pha, s.khoa, s.xem, s.cau].join('|');
  if (ky !== thKy) { thKy = ky; thAn = false; }
  thEl.classList.toggle('mo', thMo());
  if (!thMo()) return;
  const t = T.dang, xem = s.xem;
  const bang = b => b.length ? `<table>${b.map(r => `<tr>${r.map((c, j) => j ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table>` : '';
  const XEM = [['de', 'Đề'], ['bai', 'Bài các nhà'], ['dap_an', 'Đáp án'], ['diem', 'Điểm']];
  const nut = XEM.map(([x, ten]) => `<button class="nut nho th-xem ${xem === x ? 'dang' : ''}" data-x="${x}">${ten}</button>`).join('') + '<button class="nut nho th-an">Ẩn · Esc</button>';
  let kicker = 'Tình huống chung', tieu = 'Điểm tình huống của 6 nhà', than = '';
  if (t && xem !== 'diem') { kicker = `Tình huống ${t.so}/${t.tong} · ${esc(t.nhan)} · pha ${t.pha.toUpperCase()}${t.khoa ? ' · đã khóa bài' : ''}`; tieu = esc(t.ten); }
  if (xem === 'de' && t) {
    const p = t.de[t.de.length - 1];
    than = `<div class="th-de ${p.bang.length ? '' : 'mot'}"><div><p class="th-chu">${esc(p.chu)}</p><ol class="th-cau">${p.cau.map(c => `<li>${esc(c)}</li>`).join('')}</ol>
      ${t.de.length > 1 ? '<p class="ghi">Đề và bài pha A vẫn xem được trên máy nhà (đã khóa).</p>' : ''}</div>${p.bang.length ? `<div>${bang(p.bang)}</div>` : ''}</div>`;
  } else if (xem === 'bai' && t) {
    const ds = thCauDs(t), q = ds[Math.min(s.cau, ds.length - 1)];
    than = `<div class="th-bai"><div class="th-q">Pha ${q.pha.toUpperCase()} · câu ${q.j + 1}/${q.n}: ${esc(q.c)} <span class="ghi">(${Math.min(s.cau, ds.length - 1) + 1}/${ds.length} · ← →)</span></div>
      <div class="th-6">${D.nha_ds.map(n => { const v = ((T.bai || {})[n.id] || {})[`${t.dang}_${q.pha}${q.j + 1}`]; return `<div class="th-o" style="--m:${n.mau}">${chip(n)}<div>${v ? esc(v) : '<span class="trong">Chưa có bài</span>'}</div></div>`; }).join('')}</div></div>`;
  } else if (xem === 'dap_an' && t && T.dap_an) {
    const da = T.dap_an, li = ds => ds.map(x => `<li>${esc(x.y)}${x.nguon ? `<span class="ng">${esc(x.nguon)}</span>` : ''}</li>`).join('');
    // mỗi lần một pha (← → đổi pha), chữ đủ lớn cho màn chiếu; lời tư vấn ở cuối pha cuối
    const h = Math.min(s.cau, t.de.length - 1);
    than = `<div class="th-da"><h3>Đáp án pha ${'AB'[h]}${t.de.length > 1 ? ` <span class="ghi">(${h + 1}/${t.de.length} · ← →)</span>` : ''}</h3><ol>${li(da.dap_an[h])}</ol>
      ${h === t.de.length - 1 && da.tu_van ? `<div class="th-tv"><b>Nói với người bệnh:</b> “${esc(da.tu_van)}”</div>` : ''}</div>`;
  } else {
    const ds = T.ds;
    than = `<table class="th-diem"><tr><th>Nhà</th>${ds.map((x, j) => `<th class="${x.id === s.dang ? 'cot-dang' : ''}">${j + 1}. ${esc(x.nhan)}</th>`).join('')}<th>Vào điểm nhà</th></tr>
      ${D.nha_ds.slice().sort((a, b) => D.diem[b.id].tinh_huong - D.diem[a.id].tinh_huong).map(n => `<tr><td>${chip(n)}</td>${ds.map(x => { const v = (T.diem[n.id] || {})[x.id]; return `<td class="${x.id === s.dang ? 'cot-dang' : ''}">${v === undefined ? '—' : DK.fmt(v, 1).replace(/,0$/, '')}</td>`; }).join('')}<td><b>${DK.fmt(D.diem[n.id].tinh_huong, 1)}</b></td></tr>`).join('')}</table>
      <p class="ghi">Mỗi tình huống chấm thang 10. Vào điểm nhà: tổng các tình huống chia ${ds.length}.</p>`;
  }
  thEl.innerHTML = `<div class="dau"><div><div class="kicker">${kicker}</div><h1>${tieu}</h1></div><div style="text-align:right"><div class="th-dh"></div><div class="dk">${nut}</div></div></div><div class="than">${than}</div>`;
  veDhTH();
  DK.giuCay(thEl);
}
function veDhTH() {
  const el = $('.th-dh', thEl); if (!el || !D) return;
  const s = D.tinh_huong && D.tinh_huong.trang;
  if (!s || s.xem !== 'de' || s.khoa) { el.textContent = ''; return; }
  APP.veDongHo(el, D.phien.dong_ho);
}
const thCau = h => { const t = D.tinh_huong.dang; if (!t) return; const n = D.tinh_huong.trang.xem === 'dap_an' ? t.de.length : thCauDs(t).length; lenh('tinh_huong', {cau: Math.max(0, Math.min(n - 1, D.tinh_huong.trang.cau + h))}); };
thEl.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('th-an')) { thAn = true; thEl.classList.remove('mo'); }
  else if (b.classList.contains('th-xem')) lenh('tinh_huong', {xem: b.dataset.x});
});

/* ---------------- Mini-CEX buổi 3 (07/12/2026) ----------------
   Ban cố vấn chọn bảng trên máy của mình: phân công 3 lượt (kèm đồng hồ chung), hoặc so sánh phiếu nhà nhận xét với phiếu Ban cố vấn
   của lượt đang chấm (máy chủ chỉ gửi phiếu khi lượt đã khóa). Esc ẩn tạm trên laptop tới lần Ban cố vấn đổi bảng. */
let mcAn = false, mcKy = null;
const mcEl = document.createElement('div'); mcEl.id = 'mc-bang'; mcEl.setAttribute('aria-label', 'Mini-CEX');
(document.getElementById('san') || document.body).append(mcEl);
const mcMo = () => !!(D && D.mini_cex && D.mini_cex.xem && !mcAn);
function veMC() {
  const M = D && D.mini_cex;
  if (!M) return;
  const ky = [M.xem, M.dang, JSON.stringify(M.khoa)].join('|');
  if (ky !== mcKy) { mcKy = ky; mcAn = false; }
  mcEl.classList.toggle('mo', mcMo());
  if (!mcMo()) return;
  const luot = M.ds.find(x => x.id === M.dang), ss = M.so_sanh, cn = id => id ? chip(nha(id)) : '<span class="ghi">chưa phân</span>';
  let kicker = 'Mini-CEX · giải thích cho người bệnh', tieu = 'Ba bác sĩ, ba nhà nhận xét', than;
  if (M.xem === 'so_sanh' && luot && ss) {
    const T = ss.nx.tong, B = ss.bcv.tong, PN = ss.nx.phieu, PB = ss.bcv.phieu, toiDa = ss.thang.reduce((a, l) => a + l.toi_da, 0);
    const o = (p, i) => { const d = p.lv[i]; return d === null || d === undefined ? '<td>—</td>' : `<td class="m${APP.mcMuc(ss.thang[i], d)}">${d}</td>`; };
    /* ô bảng chỉ ghi số lỗi; nguyên văn lỗi xuống dưới bảng, để cột lĩnh vực không bị bóp và bảng vừa khung (07/12/2026) */
    const soLoi = p => p.loi.filter(Boolean).length, oLoi = p => soLoi(p) ? `<td class="m0">có (${soLoi(p)})</td>` : '<td>không</td>';
    const dsLoi = ss.loi.map((c, k) => [c, [PN.loi[k] && 'nhà nhận xét', PB.loi[k] && 'Ban cố vấn'].filter(Boolean)]).filter(([, ai]) => ai.length);
    kicker = `Mini-CEX · lượt ${luot.so} · ${esc(luot.nhan)} · đã khóa phiếu`;
    tieu = `Bác sĩ ${esc(luot.bs_ten || '')} ${cn(luot.bs_nha)}`;
    than = `<div class="mc-ss"><div class="mc-trai"><table><colgroup><col style="width:48%"><col style="width:10%"><col style="width:21%"><col style="width:21%"></colgroup><tr><th>Lĩnh vực</th><th>Tối đa</th><th>${cn(luot.nx_nha)}</th><th>Ban cố vấn</th></tr>
        ${ss.thang.map((lv, i) => `<tr><td>${i + 1}. ${esc(lv.ten)}</td><td>${lv.toi_da}</td>${o(PN, i)}${o(PB, i)}</tr>`).join('')}
        <tr><td>Điểm then chốt</td><td>${ss.then_chot.length}</td><td>${DK.fmt(T.tc, 1).replace(/,0$/, '')}</td><td>${DK.fmt(B.tc, 1).replace(/,0$/, '')}</td></tr>
        ${T.loi || B.loi ? `<tr><td>Lỗi nghiêm trọng</td><td></td>${oLoi(PN)}${oLoi(PB)}</tr>` : ''}
        <tr class="tong"><td>Tổng</td><td>${toiDa}</td><td>${T.tong}</td><td>${B.tong}</td></tr>
        <tr class="tong"><td>Nhận định chung</td><td></td><td>${T.nd ? APP.MC_ND[T.nd] : '—'}</td><td>${B.nd ? APP.MC_ND[B.nd] : '—'}</td></tr></table>
        ${dsLoi.length ? `<ul class="loi">${dsLoi.map(([c, ai]) => `<li>${esc(c)} <span class="ghi">(${ai.join(', ')})</span></li>`).join('')}</ul>` : ''}</div>
      <div class="mc-fb">${[['tot', 'Điều bạn làm tốt nhất'], ['sua', 'Một điều nên sửa'], ['thay', 'Câu nhà nhận xét sẽ nói thay']].map(([k, t]) => `<div class="mc-o"><b>${t}</b>${esc(PN[k]) || '<span class="ghi">Nhà chưa ghi.</span>'}</div>`).join('')}</div></div>`;
  } else if (M.xem === 'so_sanh') {
    than = `<p class="ghi" style="font-size:26px">${luot ? 'Phiếu lượt này chưa khóa.' : 'Ban cố vấn chưa chọn lượt đang chấm.'}</p>`;
  } else {
    than = M.ds.map(x => `<div class="mc-luot ${x.id === M.dang ? 'dang' : ''}"><div><b>Lượt ${x.so}</b><small>${esc(x.nhan)}</small></div>
        <div><small>Bác sĩ</small>${esc(x.bs_ten || '')} ${cn(x.bs_nha)}</div><div><small>Nhà nhận xét</small>${cn(x.nx_nha)}</div></div>`).join('') +
      `<p class="ghi">Mỗi lượt: ${DK.fmt(M.phut_gap, 0)} phút gặp người bệnh · 30 giây bác sĩ tự nhận xét · 30 giây người đóng vai nói cảm nhận · 1,5 phút nhà nhận xét · 30 giây Ban cố vấn.</p>`;
  }
  mcEl.innerHTML = `<div class="dau"><div><div class="kicker">${kicker}</div><h1>${tieu}</h1></div><div style="text-align:right"><div class="mc-dh"></div><button class="nut nho mc-an">Ẩn · Esc</button></div></div><div class="than">${than}</div>`;
  veDhMC();
  DK.giuCay(mcEl);
  /* phản hồi dài (máy chủ nhận tới 600 ký tự): thu cỡ chữ từng ô tới khi vừa, nhỏ nhất 16 px */
  $$('.mc-o', mcEl).forEach(o => { for (let c = 23; c > 16 && o.scrollHeight > o.clientHeight + 1; c--) o.style.fontSize = c - 1 + 'px'; });
}
function veDhMC() {
  const el = $('.mc-dh', mcEl); if (!el || !D || !D.mini_cex) return;
  if (D.mini_cex.xem !== 'phan_cong') { el.textContent = ''; return; }
  APP.veDongHo(el, D.phien.dong_ho);
}
mcEl.addEventListener('click', e => { if (e.target.closest('.mc-an')) { mcAn = true; mcEl.classList.remove('mo'); } });

/* ---------------- tiếng Anh buổi 3, nói một câu (10/12/2026) ----------------
   Thay hộp thăm giấy: Ban cố vấn bấm “Bốc câu” trên máy của mình, máy chủ chọn câu của lượt, màn chiếu hiện câu tiếng Việt;
   câu mẫu chỉ hiện khi Ban cố vấn bấm. Esc ẩn tạm trên laptop tới lần Ban cố vấn đổi câu hay bảng. */
let tcAn = false, tcKy = null;
const tcEl = document.createElement('div'); tcEl.id = 'tc-bang'; tcEl.setAttribute('aria-label', 'Tiếng Anh nói một câu');
(document.getElementById('san') || document.body).append(tcEl);
const tcMo = () => !!(D && D.ta_cau && D.ta_cau.xem && !tcAn);
function veTC() {
  const T = D && D.ta_cau;
  if (!T) return;
  const g = T.ds.find(x => String(x.so) === T.dang), ky = [T.xem, T.dang, g && g.ma, !!(g && g.mau), T.lan].join('|');
  if (ky !== tcKy) { tcKy = ky; tcAn = false; }
  tcEl.classList.toggle('mo', tcMo());
  if (!tcMo()) return;
  let kicker = 'Tiếng Anh · nói một câu', tieu, than;
  if (T.xem === 'bang') {
    const ds = T.ds.filter(x => x.viet);
    tieu = 'Các câu đã ra · cả CLB đọc lại';
    than = ds.length ? `<table>${ds.map(x => `<tr><td>Lượt ${x.so} · ${esc(x.ten)}</td><td><div class="en" lang="en">${x.mau ? esc(x.mau) : '<span class="ghi">chưa hiện câu mẫu</span>'}</div><div class="vi">${esc(x.viet)}</div></td></tr>`).join('')}</table>`
      : '<p class="ghi">Chưa bốc câu nào.</p>';
  } else if (g && g.viet) {
    kicker += ` · lượt ${g.so} · ${esc(g.ten)}`;
    tieu = 'Nói câu này bằng tiếng Anh';
    than = `<div class="tc-viet"><b>Tiếng Việt</b>${esc(g.viet)}</div>` +
      (g.mau ? `<div class="tc-mau" lang="en"><b>Câu mẫu</b>${esc(g.mau)}</div>` : (T.nhac ? `<p class="ghi">${esc(T.nhac)}</p>` : ''));
  } else { tieu = 'Nói câu này bằng tiếng Anh'; than = '<p class="ghi">Ban cố vấn chưa bốc câu.</p>'; }
  tcEl.innerHTML = `<div class="dau"><div><div class="kicker">${kicker}</div><h1>${tieu}</h1></div><button class="nut nho tc-an">Ẩn · Esc</button></div><div class="than">${than}</div>`;
  /* câu dài: thu cỡ chữ tới khi vừa khung, nhỏ nhất 30 px */
  const th = $('.than', tcEl);
  if (T.xem !== 'bang') for (let c = 54; c > 30 && th.scrollHeight > th.clientHeight + 1; c -= 2) th.style.fontSize = c - 2 + 'px';
}
tcEl.addEventListener('click', e => { if (e.target.closest('.tc-an')) { tcAn = true; tcEl.classList.remove('mo'); } });

/* ---------------- biểu quyết kiến nghị tranh luận (12/12/2026) ----------------
   Thay tờ kiến nghị A3 và việc giơ tay: màn chiếu hiện kiến nghị, số phiếu đang về, kết quả từng vòng và so sánh hai vòng.
   Esc ẩn tạm trên laptop tới lần Ban cố vấn đổi bảng. */
let tlAn = false, tlKy = null;
const tlEl = document.createElement('div'); tlEl.id = 'tl-bang'; tlEl.setAttribute('aria-label', 'Biểu quyết kiến nghị tranh luận');
(document.getElementById('san') || document.body).append(tlEl);
const tlMo = () => !!(D && D.tranh_luan && D.tranh_luan.dang && D.tranh_luan.hien && !tlAn);
const tlPT = x => x && x.tong ? Math.round(100 * x.dy / x.tong) : null;
function tlThanh(x) {
  if (!x || !x.tong) return '<div class="ghi">Chưa có phiếu.</div>';
  const a = tlPT(x), nhan = p => p >= 6 ? `${p}%` : '';   // trong thanh chỉ ghi phần trăm (ô hẹp bỏ trống), số phiếu ghi ở dòng dưới
  return `<div><div class="thanh"><span class="dy" style="width:${a}%">${nhan(a)}</span><span class="kd" style="width:${100 - a}%">${nhan(100 - a)}</span></div>` +
    `<div class="ghi"><b style="color:var(--xanh,#1D5C42)">Đồng ý ${a}% (${x.dy})</b> · <b style="color:var(--navy,#16324F)">Không đồng ý ${100 - a}% (${x.kd})</b> · ${x.tong} phiếu</div></div>`;
}
function veTL() {
  const T = D && D.tranh_luan;
  if (!T) return;
  const ky = [T.dang, T.hien, T.vong].join('|');
  if (ky !== tlKy) { tlKy = ky; tlAn = false; }
  tlEl.classList.toggle('mo', tlMo());
  if (!tlMo()) return;
  const kq = T.ket_qua || {}, vtxt = T.vong === 'v2' ? 'vòng 2' : 'vòng 1';
  let tieu, than;
  if (T.hien === 'cau') {
    tieu = 'Kiến nghị';
    than = `<div class="kn">${esc(T.kien_nghi)}</div>` + (T.vong
      ? `<div class="dem">${T.mo ? `Đang bỏ phiếu ${vtxt}: <b>${T.da_bau[T.vong] || 0}</b> phiếu. Bấm Đồng ý hoặc Không đồng ý trên máy của nhà.` : `Đã khóa ${vtxt}: <b>${T.da_bau[T.vong] || 0}</b> phiếu.`}</div>`
      : '<div class="ghi">Ban cố vấn sắp mở vòng 1. Mỗi máy của nhà một phiếu.</div>');
  } else if (T.hien === 'ss') {
    const a = tlPT(kq.v1), b = tlPT(kq.v2);
    tieu = 'So sánh hai vòng';
    than = `<div class="kn nho">${esc(T.kien_nghi)}</div><div class="vong"><b>Vòng 1</b>${tlThanh(kq.v1)}<b>Vòng 2</b>${tlThanh(kq.v2)}</div>` +
      (a === null || b === null ? '<div class="ghi">Cần đủ phiếu hai vòng để so sánh.</div>'
        : (s => `<div class="ket">${s > 0 ? `Đồng ý tăng từ ${a}% lên ${b}%: bên Ủng hộ kéo thêm được người.` : s < 0 ? `Đồng ý giảm từ ${a}% xuống ${b}%: bên Phản đối kéo thêm được người.` : `Tỷ lệ đồng ý không đổi (${a}%): hòa.`}</div>`)(kq.v2.dy * kq.v1.tong - kq.v1.dy * kq.v2.tong));
  } else {
    const x = kq[T.hien];
    tieu = `Kết quả ${T.hien === 'v2' ? 'vòng 2' : 'vòng 1'}`;
    than = `<div class="kn nho">${esc(T.kien_nghi)}</div><div class="vong"><b>${x ? x.tong : 0} phiếu</b>${tlThanh(x)}</div>`;
  }
  tlEl.innerHTML = `<div class="dau"><div><div class="kicker">Tình huống ${T.so} · tranh luận</div><h1>${tieu}</h1></div><button class="nut nho tl-an">Ẩn · Esc</button></div>${than}`;
  DK.giuCay(tlEl);   // giữ từ ghép trong kiến nghị không bị ngắt dòng, như các bảng khác
  const k = $('.kn', tlEl);   // kiến nghị dài: thu cỡ chữ tới khi khung không tràn
  if (k && T.hien === 'cau') for (let c = 46; c > 28 && tlEl.scrollHeight > tlEl.clientHeight + 1; c -= 2) k.style.fontSize = c - 2 + 'px';
}
tlEl.addEventListener('click', e => { if (e.target.closest('.tl-an')) { tlAn = true; tlEl.classList.remove('mo'); } });

/* bắt phím trước bản trình chiếu: khi một bảng đang mở, chặn phím chuyển slide (trừ F toàn màn hình) */
addEventListener('keydown', e => {
  if (!token || !D || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof Element && e.target.closest('input,textarea,select')) return;
  const k = e.key;
  if (tlMo()) {   // bảng biểu quyết tranh luận nằm trên cùng: Esc ẩn tạm, các phím khác không chuyển slide
    if (k === 'f' || k === 'F') return;
    if (k === 'Escape') { tlAn = true; tlEl.classList.remove('mo'); }
    e.preventDefault(); e.stopImmediatePropagation();
    return;
  }
  if (tcMo()) {   // bảng câu tiếng Anh nằm trên cùng (gắn sau bảng Mini-CEX): Esc ẩn tạm, các phím khác không chuyển slide
    if (k === 'f' || k === 'F') return;
    if (k === 'Escape') { tcAn = true; tcEl.classList.remove('mo'); }
    e.preventDefault(); e.stopImmediatePropagation();
    return;
  }
  if (mcMo()) {   // bảng Mini-CEX: Esc ẩn tạm, các phím khác không chuyển slide
    if (k === 'f' || k === 'F') return;
    if (k === 'Escape') { mcAn = true; mcEl.classList.remove('mo'); }
    e.preventDefault(); e.stopImmediatePropagation();
    return;
  }
  if (thMo()) {   // bảng tình huống nằm trên cùng: ← → đổi câu ở bảng bài các nhà, Esc ẩn tạm
    if (k === 'f' || k === 'F') return;
    if (k === 'Escape') { thAn = true; thEl.classList.remove('mo'); }
    else if (/^(bai|dap_an)$/.test(D.tinh_huong.trang.xem) && /^(ArrowRight|ArrowDown|PageDown| )$/.test(k)) thCau(1);
    else if (/^(bai|dap_an)$/.test(D.tinh_huong.trang.xem) && /^(ArrowLeft|ArrowUp|PageUp)$/.test(k)) thCau(-1);
    e.preventDefault(); e.stopImmediatePropagation();
    return;
  }
  if (!csMo && !taMo) {
    if (document.querySelector('#kc.mo, #tong-quan.mo, #tro-giup.mo, #man-den.mo')) return;
    if (k === 'c' || k === 'C') moCS();
    else if ((k === 't' || k === 'T') && coTA()) moTA();
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
    return;
  }
  if (k === 'f' || k === 'F') return;
  if (csMo) {
    if (k === 'Escape' || k === 'c' || k === 'C') dongCS();
    else if (k === 'd' || k === 'D') doiDaCS();
  } else if (k === 'Escape' || k === 't' || k === 'T') dongTA();
  e.preventDefault(); e.stopImmediatePropagation();
}, true);

function veTatCa() {
  // Ban cố vấn bấm “Bắt đầu phiên mới”: tải lại màn chiếu để bỏ trạng thái của phiên cũ (số vấn đề đã hiện ở slide so sánh, bốc thăm).
  // Kèm token vì máy vào bằng đường dẫn có ?t= thì không có cookie, tải lại trơn sẽ bị chặn.
  if (phienLuc !== undefined && D.phien.tao_luc !== phienLuc) { location.replace('chieu.html?t=' + encodeURIComponent(token) + '#1'); return; }
  phienLuc = D.phien.tao_luc;
  document.body.classList.add('song');
  veBia(); veKetNoi(); ve2a(); veNhiet(); veThe(); veBQ(); veHD(); veTN(); veMotPhut(); veDiem(); veLich(); vePhieuNha(); veCS(); veTA(); veTH(); veMC(); veTC(); veTL();
  const tg = $('#tro-giup table');
  if (coTA() && tg && tg.rows.length && !$('.ta-phim', tg)) tg.rows[tg.rows.length - 1].insertAdjacentHTML('beforebegin', '<tr class="ta-phim"><td><kbd>T</kbd></td><td>Tiếng Anh: thứ tự bốc thăm nhà trình và bài mẫu (khi Ban cố vấn đã mở). Bốc thăm mới thì bảng tự mở. <kbd>Esc</kbd> đóng</td></tr>');
  const t = D.phien.thong_bao;
  tb.style.display = t ? 'block' : 'none'; if (t) tb.textContent = '📣 ' + t.noi_dung;
  const sl = D.phien.slide;
  if (slideV === null) {
    slideV = sl.v;
    // màn chiếu vừa mở lại đúng slide máy chủ ghi: lấy lại số vấn đề đã hiện
    if (sl.so - 1 === DK.hien() && sl.hien != null) DK.datHien(sl.hien);
  } else if (sl.v !== slideV) {
    slideV = sl.v;
    if (sl.so - 1 !== DK.hien()) DK.den(sl.so - 1);
    // Ban cố vấn bấm “Hiện vấn đề tiếp” hay “Ẩn vấn đề vừa hiện” trên máy của mình
    const h = DK.hienDong();
    if (sl.hien != null && h && h.k !== sl.hien) { DK.datHien(sl.hien); window.DECK_VAO(DK.hien()); }
  }
  DK.capNhatChan();
}

/* ---------------- nút trên slide: chuyển thành lệnh gửi máy chủ ---------------- */
function noiDay(el, fn) { const m = el.cloneNode(true); el.replaceWith(m); m.addEventListener('click', fn); return m; }
function ganNut() {
  Object.keys(DK.MP).forEach(k => { DK.MP[k] = () => {}; });
  $$('.nut-boc').forEach(b => noiDay(b, () => lenh('boc_tham')));
  $$('.nut-chot').forEach(b => noiDay(b, () => lenh('chot', {bat: !D.chot})));
  $$('.bq-nut').forEach(b => noiDay(b, () => {
    const v = b.dataset.v;
    lenh('bieu_quyet', v === 'ss' ? {mo: false, hien: 'ss'} : {vong: v, mo: true, hien: v});
  }));
  $$('.hang-doi').forEach(c => {
    const m = c.cloneNode(false); c.replaceWith(m);
    m.addEventListener('click', e => { const b = e.target.closest('button[data-tt]'); if (b) lenh('hang_doi', {id: +b.dataset.id, tt: b.dataset.tt}); });
  });
  /* nút mở bảng chỉ số: gắn vào slide có máy tính chỉ số (Combo 01), và mọi nút .cs-nut có sẵn trong bản trình chiếu */
  $$('.slide').forEach(s => { if ($('.may-tinh', s) && !$('.cs-nut', s)) { const dk = $('.dau .dk', s); if (dk) dk.insertAdjacentHTML('afterbegin', '<button class="nut nho cs-nut">Chỉ số 6 nhà · C</button>'); } });
  $$('.cs-nut').forEach(b => noiDay(b, moCS));
  const tg = $('#tro-giup table');
  if (tg && tg.rows.length && !$('.cs-phim', tg)) tg.rows[tg.rows.length - 1].insertAdjacentHTML('beforebegin', '<tr class="cs-phim"><td><kbd>C</kbd></td><td>Bảng chỉ số tự tính của 6 nhà (khi màn chiếu nối máy chủ). Trong bảng: <kbd>D</kbd> hiện hoặc ẩn đáp án, <kbd>Esc</kbd> đóng</td></tr>');
  const tm = $('.trinh-mang');
  if (tm) {
    tm.querySelector('.tm-chinh').insertAdjacentHTML('beforeend', '<div class="tm-p"></div>');
    const dk = tm.closest('.slide').querySelector('.dk');
    dk.insertAdjacentHTML('afterbegin', '<button class="nut nho tm-phieu">Phiếu của nhà</button>');
    dk.querySelector('.tm-phieu').addEventListener('click', e => { tm.classList.toggle('co-phieu'); e.currentTarget.classList.toggle('dang'); vePhieuNha(); });
  }
  /* đồng hồ trên slide = đồng hồ chung của máy chủ */
  $$('.slide .dong-ho').forEach(el => {
    const giay = +el.dataset.giay, nhan = el.dataset.ten || '';
    noiDay($('[data-l=chay]', el), async () => {
      const dh = D.phien.dong_ho, c = APP.conLai(dh);
      if (!dh.giay || c === null || (c <= 0 && !dh.bd)) { await lenh('dong_ho', {hd: 'dat', giay, nhan}); await lenh('dong_ho', {hd: 'chay'}); }
      else await lenh('dong_ho', {hd: dh.bd ? 'dung' : 'chay'});
    });
    noiDay($('[data-l=lai]', el), () => lenh('dong_ho', {hd: 'dat', giay, nhan}));
    el._bat = () => $('[data-l=chay]', el).click();
    el._lai = () => $('[data-l=lai]', el).click();
  });
}
function veDongHoSlide() {
  const dh = D.phien.dong_ho, c = APP.conLai(dh);
  $$('.slide .dong-ho').forEach(el => {
    const so = $('.dh-so', el), nb = $('[data-l=chay]', el), nh = $('.dh-nhan', el);
    if (c === null) { so.textContent = APP.dinh(+el.dataset.giay); nb.textContent = 'Bắt đầu'; nh.textContent = el.dataset.ten || 'Đồng hồ'; el.classList.remove('sap', 'het'); return; }
    so.textContent = APP.dinh(c); nh.textContent = dh.nhan || 'Đồng hồ chung';
    nb.textContent = dh.bd ? 'Tạm dừng' : (c > 0 && c < dh.giay ? 'Tiếp tục' : 'Bắt đầu');
    el.classList.toggle('sap', c > 0 && c <= dh.giay * 0.2); el.classList.toggle('het', c <= 0);
  });
}

/* ---------------- khởi động ---------------- */
function batDau() {
  ganNut();
  window.DECK_CHAN = b => {
    if (!D) return null;
    const p = D.phien, c = APP.conLai(p.dong_ho);
    const ten = p.buoi === String(b) ? p.ten_buoc : `Đang ở buổi ${p.buoi}: ${p.ten_buoc}`;
    return `<span class="cham"></span>${DK.giu(esc(ten))}${c === null ? '' : ' · <b>' + APP.dinh(c) + '</b>'} · mã vào ${esc(p.ma_vao)}`;
  };
  // báo máy chủ slide đang chiếu; slide so sánh báo thêm số vấn đề đã hiện trên tổng, để máy Ban cố vấn bấm tiếp đúng chỗ
  window.DECK_VAO = i => { clearTimeout(henSlide); henSlide = setTimeout(() => { const h = DK.hienDong(); lenh('slide', {so: i + 1, hien: h && h.k, so_dong: h && h.n}); }, 250); };
  APP.lang(token, {
    khiCo: d => { D = d; veTatCa(); },
    khiHet: () => { APP.boToken('chieu'); token = null; hoiPin('Phiên màn chiếu đã hết, nhập lại mã PIN.'); }
  });
  setInterval(() => { if (D) { DK.capNhatChan(); vePhieuNha(); veDongHoSlide(); veDhTH(); veDhMC(); } }, 500);
}
fetch('/api/thong-tin', {cache: 'no-store'}).then(r => r.ok ? r.json() : null).then(tin => {
  if (!tin) return;
  token = APP.layToken('chieu');
  if (!token) { hoiPin(); return; }
  api('/api/toi?token=' + encodeURIComponent(token)).then(() => batDau()).catch(() => { APP.boToken('chieu'); hoiPin(); });
}).catch(() => { /* không có máy chủ: giữ bản mô phỏng */ });
})();
