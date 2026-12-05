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

  /* Nghe máy chủ: SSE báo có thay đổi, máy khách tải lại góc nhìn của mình. */
  function lang(token, {quanTam, khiCo, khiHet}) {
    let dang = false, lai = false, ver = null;
    async function tai() {
      if (dang) { lai = true; return; }
      dang = true;
      try {
        const d = await api('/api/trang-thai?token=' + encodeURIComponent(token));
        if (d.phien && d.phien.bay_gio) lech = d.phien.bay_gio - Date.now() / 1000;
        khiCo(d);
      } catch (e) {
        if (e.ma === 401 && khiHet) khiHet();
      } finally {
        dang = false;
        if (lai) { lai = false; setTimeout(tai, 200); }
      }
    }
    const noi = ok => document.body.classList.toggle('mat-ket-noi', !ok);
    /* ?tinh: không dùng SSE, hỏi lại mỗi 3 giây (dự phòng cho máy chặn SSE, và để chụp ảnh màn hình) */
    if (new URLSearchParams(location.search).has('tinh')) {
      tai(); const iv = setInterval(tai, 3000);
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

  return {$, $$, esc, chip, hhmm, fmt, so, khongDau, coTu, kiemCS, soCS, layToken, datToken, boToken, api, lang, bayGio, conLai, dinh, veDongHo, bao, tatBao};
})();
