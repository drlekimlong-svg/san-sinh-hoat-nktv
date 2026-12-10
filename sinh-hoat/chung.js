/* Hàm dùng chung cho các màn hình của app sinh hoạt. */
'use strict';
const APP = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const chip = (n, lop = '') => n ? `<span class="nha ${lop}" style="--m:${n.mau}">${esc(n.ten)}</span>` : '';
  const hhmm = t => t ? new Date(t * 1000).toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit'}) : '';
  const fmt = (x, d = 1) => (x === null || x === undefined || x === '' || !Number.isFinite(+x)) ? '—' : (+x).toFixed(d).replace('.', ',');
  const so = s => { const x = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(x) ? x : null; };
  const khongDau = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const coTu = (van, tuKhoa) => tuKhoa.some(t => new RegExp('(?<![a-z0-9])' + khongDau(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![a-z0-9])').test(van));
  /* chỉ số tự tính (khối chi_so của tệp nội dung): true trong sai số (tính cả mép, bỏ sai số làm tròn của số thực), false ngoài sai số, null khi ô trống hay không phải số */
  const kiemCS = (v, c) => { const x = so(v); return x === null ? null : Math.abs(x - c.dap_an) <= c.sai_so + 1e-9; };
  const soCS = (x, c) => { const s = String(x), i = s.indexOf('.'); return fmt(x, c && c.so_le !== null && c.so_le !== undefined ? c.so_le : (i < 0 ? 0 : Math.min(4, s.length - i - 1))); };

  const khoa = v => 'nktv_tk_' + v;
  function layToken(vai) {
    const u = new URL(location.href), t = u.searchParams.get('t');
    if (t) {
      try { localStorage.setItem(khoa(vai), t); } catch (e) { /* trình duyệt chặn bộ nhớ */ }
      u.searchParams.delete('t'); history.replaceState(null, '', u.pathname + u.search + u.hash);
      return t;
    }
    try { return localStorage.getItem(khoa(vai)); } catch (e) { return null; }
  }
  function datToken(vai, t) { try { localStorage.setItem(khoa(vai), t); } catch (e) { /* bỏ qua */ } }
  function boToken(vai) { try { localStorage.removeItem(khoa(vai)); } catch (e) { /* bỏ qua */ } }

  /* Gửi lên máy chủ. Từ 22/11/2026 (góp ý sau buổi chạy thử): gửi quá 3 giây chưa xong thì báo đang chờ mạng;
     quá 20 giây thì thôi chờ; mất kết nối thì báo bằng tiếng Việt để người bấm biết là chưa gửi được. */
  const CHAM = 'Mạng chậm, máy chủ chưa trả lời. App vẫn đang chờ, đừng bấm lại.';
  async function api(duong, than) {
    const gui = than !== undefined;
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const het = ctl && setTimeout(() => ctl.abort(), 20000);
    let daBaoCham = false;
    const cham = gui && setTimeout(() => { daBaoCham = true; bao(CHAM, 'cho', true); }, 3000);
    let r;
    try {
      r = await fetch(duong, Object.assign(gui ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(than)} : {cache: 'no-store'},
        ctl ? {signal: ctl.signal} : {}));
    } catch (e) {
      const loi = new Error(e && e.name === 'AbortError'
        ? 'Máy chủ chưa trả lời sau 20 giây. Kiểm tra wifi của router rồi bấm gửi lại.'
        : gui ? 'Chưa gửi được: máy không nối được máy chủ. Kiểm tra wifi của router rồi bấm gửi lại.' : 'Không nối được máy chủ. Kiểm tra wifi của router.');
      loi.ma = 0; throw loi;
    } finally {
      clearTimeout(het); clearTimeout(cham);
      if (daBaoCham) tatBao(CHAM);
    }
    let d = {};
    try { d = await r.json(); } catch (e) { /* không phải JSON */ }
    if (!r.ok) { const loi = new Error(d.loi || ('Lỗi ' + r.status)); loi.ma = r.status; throw loi; }
    return d;
  }

  let lech = 0;
  const bayGio = () => Date.now() / 1000 + lech;
  const conLai = dh => (!dh || !dh.giay) ? null : (dh.bd ? dh.con - (bayGio() - dh.bd) : dh.con);
  const dinh = c => { const am = c < 0; c = Math.abs(Math.round(c)); return (am ? '+' : '') + Math.floor(c / 60) + ':' + String(c % 60).padStart(2, '0'); };
  function veDongHo(el, dh) {
    if (!el) return;
    const c = conLai(dh);
    if (c === null) { el.textContent = ''; el.className = el.className.replace(/\b(sap|het)\b/g, ''); return; }
    el.textContent = dinh(c);
    el.title = dh.nhan || '';
    el.classList.toggle('sap', c > 0 && c <= dh.giay * 0.2);
    el.classList.toggle('het', c <= 0);
  }

  /* giu = true: báo đứng yên tới khi có báo khác (dùng khi đang gửi); báo lỗi để lâu hơn cho kịp đọc */
  function bao(chu, loai = '', giu = false) {
    let t = $('#bao-nhanh');
    if (!t) { t = document.createElement('div'); t.id = 'bao-nhanh'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = chu; t.className = 'hien ' + loai;
    clearTimeout(t._h);
    if (!giu) t._h = setTimeout(() => { t.className = loai; }, loai === 'loi' ? 6000 : 4000);
  }
  function tatBao(chu) {
    const t = $('#bao-nhanh');
    if (t && t.textContent === chu) { clearTimeout(t._h); t.className = ''; }
  }

  /* ---------------- Mini-CEX buổi 3 (07/12/2026) ----------------
     Phiếu chấm theo format Mini-CEX tư vấn Y3 của anh Long, dùng chung cho máy nhà (nhà nhận xét), máy Ban cố vấn và màn chiếu.
     mc: khối mini_cex (thang, lv_then_chot, then_chot_tot, then_chot_dat, nhan_dinh, giam_sat); x: lượt (then_chot, loi, loi_lv);
     p: phiếu {tc, lv, loi, nd, tot, sua, thay; Ban cố vấn thêm gs, lan_toi}. mcTong khớp mc_tong của may_chu.py. */
  const MC_ND = {chua_dat: 'Chưa đạt', dat: 'Đạt', tot: 'Tốt'}, MUC = Object.keys(MC_ND);
  const laSo = v => typeof v === 'number' && Number.isFinite(v);
  function mcTong(mc, p) {
    const lv = (p.lv || []).filter(laSo), tong = lv.reduce((a, v) => a + v, 0);
    const tc = (p.tc || []).filter(laSo).reduce((a, v) => a + v, 0), loi = (p.loi || []).some(Boolean), nd = mc.nhan_dinh;
    const goiY = lv.length === mc.thang.length ? (loi || tong < nd.chua_dat_duoi ? 'chua_dat' : tong >= nd.tot_tu ? 'tot' : 'dat') : null;
    return {tong, so_lv: lv.length, tc, loi, goi_y: goiY, nd: loi ? 'chua_dat' : (p.nd || goiY),
      muc_tc: tc >= mc.then_chot_tot ? 'tot' : tc >= mc.then_chot_dat ? 'dat' : 'chua_dat'};
  }
  const mcToiDa = mc => mc.thang.reduce((a, l) => a + l.toi_da, 0);
  const mcMuc = (lv, d) => laSo(d) ? lv.muc.findIndex(m => d >= m.tu && d <= m.den) : null;
  const mcTrong = (mc, x, bcv) => ({tc: x.then_chot.map(() => null), lv: mc.thang.map(() => null), loi: (x.loi || []).map(() => false),
    nd: null, tot: '', sua: '', thay: '', gui: null, sua_luc: null, ...(bcv ? {gs: null, lan_toi: ''} : {})});
  const mcLoiLv = (x, p, i) => (x.loi_lv || []).some((so, k) => so - 1 === i && p.loi[k]);
  /* ghép các khóa đã đổi (doi: {khóa: giá trị}) vào phiếu như máy chủ: ghép hết rồi mới hạ lĩnh vực có lỗi nghiêm trọng về đỉnh mức Chưa đạt */
  function mcGhep(mc, x, p, doi) {
    for (const k in doi) { const [a, i] = k.split('.'); if (i === undefined) p[a] = doi[k]; else p[a][+i] = doi[k]; }
    (x.loi_lv || []).forEach((so, j) => { const tran = mc.thang[so - 1].muc[0].den; if (p.loi[j] && laSo(p.lv[so - 1]) && p.lv[so - 1] > tran) p.lv[so - 1] = tran; });
    return p;
  }
  /* bấm một nút của phiếu: data-mc (giá trị ở data-v; bấm lại nút đang chọn thì về data-tat) hoặc data-mc-muc (mở một mức của lĩnh vực:
     điểm đang chấm nằm ngoài mức đó thì xóa, mức chỉ có một điểm thì chọn luôn). Trả [khóa, giá trị] cần lưu hoặc null; mo: mức đang mở */
  function mcBam(mc, p, b, mo) {
    if (b.dataset.mcMuc !== undefined) {
      const i = +b.dataset.mcMuc, k = +b.dataset.m, m = mc.thang[i].muc[k];
      mo[i] = k;
      if (m.tu === m.den) return p.lv[i] === m.tu ? null : ['lv.' + i, m.tu];
      return laSo(p.lv[i]) && mcMuc(mc.thang[i], p.lv[i]) !== k ? ['lv.' + i, null] : null;
    }
    return [b.dataset.mc, JSON.parse(b.getAttribute('aria-pressed') === 'true' ? (b.dataset.tat || 'null') : b.dataset.v)];
  }
  const soVN = x => String(x).replace('.', ',');
  const mcTomTat = (mc, t) => `${t.tong}/${mcToiDa(mc)} · ${fmt(t.tong / mcToiDa(mc) * 10, 1)}/10 · ${t.nd ? MC_ND[t.nd] : 'chưa có nhận định'}`;
  /* các khối A–E của phiếu; tuy: {khoa (chỉ đọc), bcv (thêm mức giám sát, việc lần tới), mo (mức đang mở của từng lĩnh vực)} */
  function mcPhieu(mc, x, p, tuy = {}) {
    const t = mcTong(mc, p), tat = tuy.khoa ? ' disabled' : '', mo = tuy.mo || {}, nd = mc.nhan_dinh;
    const nut = (k, v, nhan, chon, lop = '', tatV = 'null', khoa = false) => `<button type="button" class="mc-nut ${lop}" data-mc="${k}" data-v="${esc(JSON.stringify(v))}" data-tat="${tatV}" aria-pressed="${!!chon}"${tat || (khoa ? ' disabled' : '')}>${nhan}</button>`;
    const khoang = m => m.tu === m.den ? m.tu : `${m.tu}–${m.den}`;
    const a = `<div class="khung trang mc-khoi"><div class="mc-dau"><h3>A. Điểm then chốt</h3><b class="mc-dem">${soVN(t.tc)}/${x.then_chot.length}</b></div>
      <p class="goi-y">Đánh dấu trong lúc nghe. Đủ = 1, một phần = 0,5. Từ ${mc.then_chot_tot}: lĩnh vực ${mc.lv_then_chot} mức Tốt; ${mc.then_chot_dat} đến dưới ${mc.then_chot_tot}: Đạt; dưới ${mc.then_chot_dat}: Chưa đạt.</p>
      <ol class="mc-tc">${x.then_chot.map((c, k) => `<li><p>${esc(c)}</p><div class="mc-ba">${[[1, 'Đủ'], [0.5, 'Một phần'], [0, 'Không']].map(([v, nhan]) => nut('tc.' + k, v, nhan, p.tc[k] === v, 'tc' + v * 2)).join('')}</div></li>`).join('')}</ol></div>`;
    const b = `<div class="khung trang mc-khoi"><h3>B. ${mc.thang.length} lĩnh vực</h3><p class="goi-y">Chấm khi hết giờ: chọn mức theo điều nghe, thấy được, rồi chọn điểm trong khoảng của mức.</p>
      ${mc.thang.map((lv, i) => {
        const d = p.lv[i], md = mcMuc(lv, d), loi = mcLoiLv(x, p, i), hien = loi ? 0 : (mo[i] ?? md), m = hien === null || hien === undefined ? null : lv.muc[hien];
        return `<div class="mc-lv"><div class="mc-dau"><b>${i + 1}. ${esc(lv.ten)}</b><span class="mc-diem">${laSo(d) ? d : '–'}<small>/${lv.toi_da}</small></span></div>
          ${i === mc.lv_then_chot - 1 && !loi && p.tc.some(laSo) ? `<p class="mc-ghi">${soVN(t.tc)}/${x.then_chot.length} điểm then chốt: gợi ý mức <b>${MC_ND[t.muc_tc]}</b>.</p>
            ${p.tc.every(laSo) && laSo(d) && MUC[md] !== t.muc_tc ? '<p class="mc-canh">Mức khác gợi ý theo điểm then chốt: ghi lý do ở phần phản hồi.</p>' : ''}` : ''}
          ${loi ? '<p class="mc-canh">Có lỗi nghiêm trọng thuộc lĩnh vực này: chỉ chấm mức Chưa đạt.</p>' : ''}
          <div class="mc-ba">${lv.muc.map((mm, k) => `<button type="button" class="mc-nut mc-m m${k}${hien === k ? ' mo' : ''}" data-mc-muc="${i}" data-m="${k}" aria-pressed="${md === k}"${tat || (loi && k ? ' disabled' : '')}><b>${esc(mm.ten)}</b><small>${khoang(mm)}</small></button>`).join('')}</div>
          ${m ? `<p class="mc-mt">${esc(m.mo_ta)}</p>${m.tu < m.den ? `<div class="mc-so">${Array.from({length: m.den - m.tu + 1}, (_, j) => m.tu + j).map(v => nut('lv.' + i, v, v, d === v)).join('')}</div>` : ''}` : ''}</div>`;
      }).join('')}</div>`;
    const c = (x.loi || []).length ? `<div class="khung trang mc-khoi"><h3>C. Lỗi nghiêm trọng</h3><p class="goi-y">Có lỗi: lĩnh vực chứa lỗi chỉ chấm mức Chưa đạt, nhận định chung Chưa đạt.</p>
      ${x.loi.map((l, k) => `<button type="button" class="mc-loi" data-mc="loi.${k}" data-v="true" data-tat="false" aria-pressed="${!!p.loi[k]}"${tat}><span class="mc-hop"></span><span>${esc(l)}<small>Khóa lĩnh vực ${x.loi_lv[k]} (${esc(mc.thang[x.loi_lv[k] - 1].ten)}) ở mức Chưa đạt</small></span></button>`).join('')}</div>` : '';
    const d = `<div class="khung trang mc-khoi"><h3>D. Nhận định chung</h3>
      <p class="goi-y">${t.loi ? 'Có lỗi nghiêm trọng: nhận định chung là Chưa đạt.' : t.goi_y ? `Gợi ý theo tổng ${t.tong}/${mcToiDa(mc)}: <b>${MC_ND[t.goi_y]}</b> (dưới ${nd.chua_dat_duoi}: Chưa đạt; ${nd.chua_dat_duoi}–${nd.tot_tu - 1}: Đạt; từ ${nd.tot_tu}: Tốt).` : `Chấm đủ ${mc.thang.length} lĩnh vực để có gợi ý (đã chấm ${t.so_lv}).`}</p>
      <div class="mc-ba">${Object.keys(MC_ND).map(k => nut('nd', k, MC_ND[k], t.nd === k, 'nd-' + k, 'null', t.loi ? k !== 'chua_dat' : !!t.goi_y && Math.abs(MUC.indexOf(k) - MUC.indexOf(t.goi_y)) > 1)).join('')}</div>
      ${!t.loi && p.nd && t.goi_y && p.nd !== t.goi_y ? '<p class="mc-canh">Chọn khác gợi ý: ghi lý do ở phần phản hồi.</p>' : ''}
      ${tuy.bcv ? `<h3>Mức giám sát đề nghị</h3><div class="mc-gs">${(mc.giam_sat || []).map((g, k) => nut('gs', k, esc(g), p.gs === k)).join('')}</div>` : ''}</div>`;
    const o = [['tot', 'Điều bạn làm tốt nhất (ghi lại câu bạn đã nói)'], ['sua', 'Một điều nên sửa'], ['thay', tuy.bcv ? 'Câu nên nói thay' : 'Câu nhà em sẽ nói thay']]
      .concat(tuy.bcv ? [['lan_toi', 'Việc bạn sẽ làm lần tới']] : []);
    const e = `<div class="khung trang mc-khoi"><h3>E. Phản hồi</h3>${o.map(([k, nhan]) => `<label>${nhan}<textarea data-mc="${k}" rows="2" maxlength="600"${tuy.khoa ? ' readonly' : ''}>${esc(p[k])}</textarea></label>`).join('')}</div>`;
    return a + b + c + d + e;
  }

  /* Nghe máy chủ: SSE báo có thay đổi, máy khách tải lại góc nhìn của mình.
     duong: máy xem (10/12/2026) đọc góc nhìn chung của nhà ở đường này, hỏi lại mỗi 3 giây, không SSE, không token. */
  function lang(token, {quanTam, khiCo, khiHet, duong}) {
    let dang = false, lai = false, ver = null, iv = null, het = false;
    const hoi = !!duong || new URLSearchParams(location.search).has('tinh');
    async function tai() {
      if (dang) { lai = true; return; }
      dang = true;
      try {
        const d = await api(duong || '/api/trang-thai?token=' + encodeURIComponent(token));
        if (d.phien && d.phien.bay_gio) lech = d.phien.bay_gio - Date.now() / 1000;
        if (duong) noi(true);
        khiCo(d);
      } catch (e) {
        if (e.ma === 401 && khiHet) { if (iv) clearInterval(iv); if (!het) { het = true; khiHet(); } }
        else if (duong) noi(false);
      } finally {
        dang = false;
        if (lai && !het) { lai = false; setTimeout(tai, 200); }
      }
    }
    const noi = ok => document.body.classList.toggle('mat-ket-noi', !ok);
    /* ?tinh: không dùng SSE, hỏi lại mỗi 3 giây (dự phòng cho máy chặn SSE, và để chụp ảnh màn hình) */
    if (hoi) {
      tai(); iv = setInterval(tai, 3000);
      return {tai, dong: () => clearInterval(iv)};
    }
    const es = new EventSource('/api/su-kien?token=' + encodeURIComponent(token));
    es.onmessage = e => {
      const d = JSON.parse(e.data);
      const dau = ver === null;
      const doi = dau ? [] : Object.keys(d.s).filter(k => d.s[k] !== ver[k]);
      ver = d.s;
      if (dau || doi.some(k => !quanTam || quanTam(k))) tai();
      noi(true);
    };
    es.addEventListener('het', () => { es.close(); if (khiHet) khiHet(); });
    es.onerror = () => noi(false);
    es.onopen = () => { noi(true); tai(); };
    tai();
    return {tai, dong: () => es.close()};
  }

  return {$, $$, esc, chip, hhmm, fmt, so, khongDau, coTu, kiemCS, soCS, layToken, datToken, boToken, api, lang, bayGio, conLai, dinh, veDongHo, bao, tatBao,
    MC_ND, mcTong, mcToiDa, mcMuc, mcTrong, mcGhep, mcBam, mcPhieu, mcTomTat};
})();
