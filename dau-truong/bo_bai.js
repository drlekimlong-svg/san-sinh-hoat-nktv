// Bộ 20 thẻ bài ma thuật trên máy B, C: hàng trên thẻ úp (nổi lơ lửng, lấp lánh), hàng dưới thẻ đã lật.
// Lật: thẻ được chọn lật mặt rồi bay xuống hàng dưới. Hồi thẻ Senior: một thẻ Senior bay lên, úp lại, rồi xáo hàng trên.
(function () {
  const css = `
  .bobai{position:relative;user-select:none}
  .bobai .hang{display:flex;flex-wrap:wrap;gap:8px;min-height:64px;align-items:flex-end;padding:6px 2px}
  .bobai .hang.tren{padding-top:12px}
  .bobai .nhan{font-size:13px;color:var(--muted);margin:2px 0}
  .bobai .the{width:40px;height:56px;perspective:300px;flex:none;position:relative}
  .bobai .the .in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .45s steps(6)}
  .bobai .the.ngua .in{transform:rotateY(180deg)}
  .bobai .the .mat{position:absolute;inset:0;backface-visibility:hidden;background-size:100% 100%;image-rendering:pixelated}
  .bobai .the .sau{background-image:url(hinh/the_up.png)}
  .bobai .the .truoc{transform:rotateY(180deg)}
  .bobai .the .truoc.J{background-image:url(hinh/the_J.png)}.bobai .the .truoc.S{background-image:url(hinh/the_S.png)}
  .bobai .tren .the{animation:bb-noi 2.4s ease-in-out infinite;animation-delay:var(--tre,0s)}
  @keyframes bb-noi{0%,100%{translate:0 0}50%{translate:0 -6px}}
  .bobai.chon .tren .the{cursor:pointer}
  .bobai.chon .tren .the:hover{filter:brightness(1.35) drop-shadow(0 0 6px #f5c542)}
  .bobai.chon .tren .the:hover .in{transform:translateY(-6px)}
  .bobai .sao{position:absolute;width:4px;height:4px;background:#fff6c8;pointer-events:none;box-shadow:0 0 6px #ffe680;animation:bb-sao 1.1s steps(4) forwards;z-index:3}
  .bobai .sao:before,.bobai .sao:after{content:"";position:absolute;background:#fff6c8}
  .bobai .sao:before{left:1px;top:-3px;width:2px;height:10px}.bobai .sao:after{left:-3px;top:1px;width:10px;height:2px}
  @keyframes bb-sao{0%{opacity:0;transform:scale(.3)}40%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.4)}}
  .bobai .ma{position:fixed;z-index:60;pointer-events:none}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const taoThe = (loai, ngua) => {
    const e = document.createElement('div'); e.className = 'the' + (ngua ? ' ngua' : '');
    e.innerHTML = `<div class="in"><div class="mat sau"></div><div class="mat truoc ${loai || ''}"></div></div>`;
    e.style.setProperty('--tre', (-Math.random() * 2.4).toFixed(2) + 's');
    return e;
  };
  const ngu = ms => new Promise(r => setTimeout(r, ms));

  window.BoBai = class {
    constructor(goc, onChon) {
      this.goc = goc; this.onChon = onChon; this.s = null; this.dangDien = false; this.cho = null; this.choDuoc = false;
      goc.classList.add('bobai');
      goc.innerHTML = `<div class="nhan" data-n="tren"></div><div class="hang tren"></div><div class="nhan" data-n="duoi"></div><div class="hang duoi"></div>`;
      this.tren = goc.querySelector('.tren'); this.duoi = goc.querySelector('.duoi');
      this.tren.addEventListener('click', e => {
        const t = e.target.closest('.the'); if (!t || !this.choDuoc || this.dangDien || !this.onChon) return;
        this.choDuoc = false; this.goc.classList.remove('chon');
        this.onChon([...this.tren.children].indexOf(t));
      });
      setInterval(() => this.lapLanh(), 350);
    }
    lapLanh() {
      const ds = this.tren.children; if (!ds.length || document.hidden) return;
      const t = ds[Math.floor(Math.random() * ds.length)], r = t.getBoundingClientRect(), g = this.goc.getBoundingClientRect();
      const s = document.createElement('div'); s.className = 'sao';
      s.style.left = (r.left - g.left + Math.random() * 36) + 'px'; s.style.top = (r.top - g.top + Math.random() * 50) + 'px';
      this.goc.appendChild(s); setTimeout(() => s.remove(), 1200);
    }
    veTinh(s) {
      this.tren.replaceChildren(...Array.from({length: s.bo_so}, () => taoThe(null, false)));
      this.duoi.replaceChildren(...s.da_lat.map(l => taoThe(l, true)));
      this.goc.querySelector('[data-n=tren]').textContent = `Thẻ úp: ${s.bo_so}`;
      this.goc.querySelector('[data-n=duoi]').textContent = `Đã lật: ${s.da_lat.length} (${s.da_lat.filter(x => x === 'S').length} Senior, ${s.da_lat.filter(x => x === 'J').length} Junior)`;
    }
    async bay(el, den, lat) {   // bóng ma của thẻ bay từ el tới vị trí den (DOMRect)
      const r = el.getBoundingClientRect(), m = el.cloneNode(true);
      m.classList.add('ma'); m.style.left = r.left + 'px'; m.style.top = r.top + 'px'; m.style.animation = 'none';
      this.goc.appendChild(m); el.style.visibility = 'hidden';
      if (lat !== undefined) { void m.offsetWidth; m.classList.toggle('ngua', lat); await ngu(480); }
      await m.animate([{transform: 'translate(0,0) scale(1)'}, {transform: `translate(${(den.left - r.left) / 2}px,${(den.top - r.top) / 2 - 40}px) scale(1.25)`}, {transform: `translate(${den.left - r.left}px,${den.top - r.top}px) scale(1)`}],
        {duration: 650, easing: 'ease-in-out', fill: 'forwards'}).finished;
      m.remove();
    }
    oCuoi(hang) {   // ô trống ở cuối một hàng để thẻ bay tới
      const o = taoThe(null, false); o.style.visibility = 'hidden'; o.style.animation = 'none'; hang.appendChild(o);
      const r = o.getBoundingClientRect(); return [o, r];
    }
    async dienLat(s) {
      const t = this.tren.children[s.vt_lat] || this.tren.lastElementChild; if (!t) return;
      t.querySelector('.truoc').classList.add(s.da_lat[s.da_lat.length - 1]);
      t.style.animation = 'none'; t.classList.add('ngua'); await ngu(520);
      const [o, r] = this.oCuoi(this.duoi);
      await this.bay(t, r);
      o.remove();
    }
    async dienHoi(s) {
      const tCu = this.duoi.children[s.xao_vt] || [...this.duoi.children].reverse().find(e => e.querySelector('.truoc.S')); if (!tCu) return;
      const [o, r] = this.oCuoi(this.tren);
      await this.bay(tCu, r, false);
      o.style.visibility = ''; o.style.animation = ''; tCu.remove();
      // xáo: các thẻ úp đổi chỗ cho nhau hai lần
      for (let v = 0; v < 2; v++) {
        const ds = [...this.tren.children], rs = ds.map(e => e.getBoundingClientRect()), tron = ds.map((_, i) => i).sort(() => Math.random() - .5);
        await Promise.all(ds.map((e, i) => { const d = rs[tron[i]]; return e.animate([{transform: 'none'}, {transform: `translate(${d.left - rs[i].left}px,${d.top - rs[i].top - 14}px)`}, {transform: 'none'}], {duration: 700, easing: 'ease-in-out'}).finished; }));
      }
    }
    async capNhat(s, choDuoc) {
      this.cho = {s, choDuoc};
      if (this.dangDien) return;
      while (this.cho) {
        const {s, choDuoc} = this.cho; this.cho = null; const c = this.s;
        this.dangDien = true;
        try {
          if (c && s.lat_id === c.lat_id + 1 && s.da_lat.length === c.da_lat.length + 1 && s.bo_so === c.bo_so - 1) await this.dienLat(s);
          else if (c && s.xao === c.xao + 1 && s.bo_so === c.bo_so + 1) await this.dienHoi(s);
        } catch (e) { console.warn(e); }
        this.dangDien = false;
        if (!c || JSON.stringify([c.bo_so, c.da_lat, c.lat_id, c.xao]) !== JSON.stringify([s.bo_so, s.da_lat, s.lat_id, s.xao]) || this.tren.children.length !== s.bo_so) this.veTinh(s);
        this.s = s; this.choDuoc = choDuoc; this.goc.classList.toggle('chon', !!choDuoc);
      }
    }
  };
})();
