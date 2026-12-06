// Hàm dùng chung cho các trang Đấu trường
const MAU = {seiryu:'#2bb3c0', suzaku:'#e5493a', byakko:'#d9dde6', genbu:'#3c8a4e', kirin:'#f29ac2', kois:'#9b8cff'};
const TEN = {seiryu:'Seiryu', suzaku:'Suzaku', byakko:'Byakko', genbu:'Genbu', kirin:'Kirin', kois:'Yin-Yang Kois'};
const MAU_CHON = ['#ff6b6b', '#4aa8ff', '#3ccf6e', '#f5c542'];
const PHA = {cho:'Chờ bắt đầu', lat_the:'Lật thẻ, cử người lên', tra_loi:'Đang trả lời', chien_luoc:'Đáp án và 30 giây chiến lược', tran_chien:'Trận chiến', bang_hp:'Bảng HP', tong_ket:'Tổng kết'};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const q = new URLSearchParams(location.search);

async function lay(url) {
  const r = await fetch(url, {cache: 'no-store'});
  const j = await r.json();
  if (!r.ok) throw new Error(j.loi || 'Lỗi');
  return j;
}
async function gui(url, d) {
  const r = await fetch(url, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(d)});
  const j = await r.json().catch(() => ({loi: 'Lỗi mạng'}));
  if (!r.ok) { const e = new Error(j.loi || 'Lỗi'); e.ma = r.status; throw e; }
  return j;
}
// mã riêng của điện thoại này, để máy A, B mỗi nhà chỉ một điện thoại giữ (06/12/2026)
const MAY_ID = localStorage.getItem('dt_may_id') || (() => {
  const v = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  localStorage.setItem('dt_may_id', v); return v;
})();
function hpBar(hp, max = 100) {
  const p = Math.max(0, hp) / max * 100, c = p > 50 ? 'var(--hp)' : p > 25 ? 'var(--hpmid)' : 'var(--hplow)';
  return `<div class="bar"><i style="width:${p}%;background:${c}"></i><b>${hp} / ${max} HP</b></div>`;
}
function mpDots(mp, max = 10) { return `<div class="mp">${Array.from({length: max}, (_, i) => `<span class="${i < mp ? 'f' : ''}"></span>`).join('')}</div>`; }
function theTag(t) { return t === 'S' ? '<span class="tag s">Senior</span>' : t === 'J' ? '<span class="tag j">Junior</span>' : '<span class="tag">chưa lật</span>'; }
let _toastT = null;
function toast(chu, ms = 5000) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = chu; t.style.display = 'block'; clearTimeout(_toastT); _toastT = setTimeout(() => t.style.display = 'none', ms);
}
// thông báo kỹ năng ẩn: chỉ hiện cái mới
const _daBao = new Set(JSON.parse(sessionStorage.getItem('da_bao') || '[]'));
function baoMoi(ds, loc) {
  for (const b of ds || []) {
    if (_daBao.has(b.id)) continue;
    _daBao.add(b.id); sessionStorage.setItem('da_bao', JSON.stringify([..._daBao]));
    if (Date.now() / 1000 - b.luc < 60 && (!loc || loc(b))) toast('✨ ' + b.chu, 7000);
  }
}
function vongLap(fn, ms = 1000) {
  let dang = false;
  const chay = async () => { if (dang) return; dang = true; try { await fn(); } catch (e) { console.warn(e); } dang = false; };
  chay(); return setInterval(chay, ms);
}
