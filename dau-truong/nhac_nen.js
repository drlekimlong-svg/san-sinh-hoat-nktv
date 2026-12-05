// Nhạc nền chiptune tự soạn, phát bằng Web Audio (không cần tệp nhạc).
// Ba bài: 'sanh' (lật thẻ, câu hỏi, chiến lược), 'tran' (trận chiến), 'thang' (tổng kết).
// Phím M: tắt/bật nhạc. Phím [ ]: giảm/tăng âm lượng nhạc. Hiệu ứng âm thanh không bị ảnh hưởng.
(function () {
  const BAI = {
    sanh: {bpm: 108, hop: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]],
      giai: [[69, 0, 72, 76, 74, 0, 72, 0], [72, 0, 69, 65, 67, 0, 69, 0], [67, 0, 72, 76, 79, 0, 76, 74], [74, 0, 71, 67, 71, 0, 74, 0],
             [76, 0, 74, 72, 69, 0, 72, 76], [77, 0, 76, 72, 69, 0, 72, 0], [76, 0, 79, 76, 74, 72, 71, 72], [74, 0, 0, 0, 71, 0, 67, 0]],
      trong: {kick: [0, 8], snare: [], hat: [4, 12]}, bass: 'nhe', arp: .5, lead: .35},
    tran: {bpm: 148, hop: [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64], [62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64]],
      giai: [[74, 74, 77, 74, 81, 0, 79, 77], [77, 0, 74, 70, 74, 0, 77, 0], [76, 76, 79, 76, 84, 0, 82, 79], [81, 0, 80, 0, 76, 0, 73, 0],
             [74, 77, 81, 77, 86, 0, 84, 81], [82, 0, 81, 77, 74, 0, 70, 74], [79, 0, 76, 72, 76, 79, 84, 0], [81, 0, 0, 0, 73, 76, 80, 81]],
      trong: {kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14]}, bass: 'dap', arp: .7, lead: .4},
    thang: {bpm: 124, hop: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67], [60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]],
      giai: [[72, 76, 79, 84, 79, 0, 76, 0], [77, 81, 84, 0, 81, 0, 77, 0], [79, 83, 86, 0, 83, 79, 74, 0], [84, 0, 79, 0, 72, 0, 0, 0],
             [72, 0, 76, 79, 81, 79, 76, 0], [77, 0, 81, 84, 86, 84, 81, 0], [83, 0, 86, 83, 79, 0, 74, 79], [84, 0, 0, 0, 84, 0, 0, 0]],
      trong: {kick: [0, 8], snare: [4, 12], hat: [2, 6, 10, 14]}, bass: 'nhe', arp: .5, lead: .4}
  };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  let AC = null, chu = null, nhieu = null, xung = null, bai = 'sanh', baiMoi = null, buoc = 0, tGio = 0, hen = null, bat = true;
  let amLuong = .065;
  try { const v = parseFloat(localStorage.getItem('dt_nhac2')); if (v >= 0 && v <= .2) amLuong = v; if (localStorage.getItem('dt_nhac2_tat') === '1') bat = false; } catch (e) {}

  function not(t, f, d, kieu, v) {
    const o = AC.createOscillator(), g = AC.createGain();
    if (kieu === 'xung') o.setPeriodicWave(xung); else o.type = kieu;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005);
    g.gain.setValueAtTime(v, t + d * .6); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(g); g.connect(chu); o.start(t); o.stop(t + d + .02);
  }
  function trong(t, loai) {
    if (loai === 'kick') {
      const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .12);
      g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(g); g.connect(chu); o.start(t); o.stop(t + .16);
      return;
    }
    const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
    s.buffer = nhieu; f.type = 'highpass'; f.frequency.value = loai === 'hat' ? 7000 : 1500;
    const d = loai === 'hat' ? .04 : .12, v = loai === 'hat' ? .25 : .45;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(f); f.connect(g); g.connect(chu); s.start(t, Math.random() * .5); s.stop(t + d + .01);
  }
  function choiBuoc(t) {   // một bước = nốt móc kép; 16 bước một ô nhịp, 8 ô một vòng
    const B = BAI[bai], o = Math.floor(buoc / 16) % 8, b = buoc % 16, k = 60 / B.bpm / 4, hop = B.hop[o];
    if (b % 2 === 0) { const m = B.giai[o][b / 2]; if (m) not(t, hz(m), k * 1.8, 'xung', B.lead); }
    not(t, hz(hop[[0, 1, 2, 1][b % 4]] + 12), k * .8, 'square', .12 * B.arp);
    const goc = hop[0] - 24;
    if (B.bass === 'dap') { if (b % 2 === 0) not(t, hz(b % 4 === 0 ? goc : goc + 12), k * 1.6, 'triangle', .9); }
    else if (b % 4 === 0) not(t, hz(b % 8 === 0 ? goc : goc + 7), k * 3.5, 'triangle', .9);
    if (B.trong.kick.includes(b)) trong(t, 'kick');
    if (B.trong.snare.includes(b)) trong(t, 'snare');
    if (B.trong.hat.includes(b)) trong(t, 'hat');
  }
  function lich() {
    if (!AC) return;
    while (tGio < AC.currentTime + .15) {
      if (baiMoi && buoc % 16 === 0) { bai = baiMoi; baiMoi = null; buoc = 0; }
      choiBuoc(tGio); tGio += 60 / BAI[bai].bpm / 4; buoc = (buoc + 1) % 128;
    }
  }
  function datAm(v, s = .4) { if (!chu) return; const t = AC.currentTime; chu.gain.cancelScheduledValues(t); chu.gain.setValueAtTime(chu.gain.value, t); chu.gain.linearRampToValueAtTime(v, t + s); }
  function nut() {
    let n = document.getElementById('nutNhac');
    if (!n) {
      n = document.createElement('div'); n.id = 'nutNhac'; n.title = 'Nhạc nền (phím M; [ ] chỉnh âm lượng)';
      n.style.cssText = 'position:fixed;left:14px;bottom:12px;z-index:99;font:700 15px system-ui;padding:6px 10px;border:2px solid #f5c542;background:#1a1330cc;color:#f5c542;cursor:pointer;opacity:.55';
      n.onclick = () => NhacNen.batTat(); document.body.appendChild(n);
    }
    n.textContent = bat ? `♪ ${Math.round(amLuong * 1000)}` : '♪ tắt';
  }
  const luu = () => { try { localStorage.setItem('dt_nhac2', amLuong); localStorage.setItem('dt_nhac2_tat', bat ? '0' : '1'); } catch (e) {} };

  window.NhacNen = {
    khoiDong(ac) {
      if (!ac || AC) return; AC = ac;
      chu = AC.createGain(); chu.gain.value = 0; chu.connect(AC.destination);
      const n = AC.sampleRate; nhieu = AC.createBuffer(1, n, n); const x = nhieu.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
      const re = new Float32Array(32), im = new Float32Array(32); for (let i = 1; i < 32; i++) im[i] = 2 / (i * Math.PI) * Math.sin(i * Math.PI * .25);
      xung = AC.createPeriodicWave(re, im);   // sóng xung 25% kiểu máy game cũ
      tGio = AC.currentTime + .1; hen = setInterval(lich, 25); datAm(bat ? amLuong : 0, 1.5); nut();
    },
    async xuatThu(ten, giay) {   // dựng sẵn một đoạn nhạc trên OfflineAudioContext (để nghe thử / kiểm tra)
      const cu = [AC, chu, bai, buoc, tGio]; AC = new OfflineAudioContext(1, 44100 * giay, 44100);
      chu = AC.createGain(); chu.gain.value = amLuong * 8; chu.connect(AC.destination);
      const n = 44100; nhieu = AC.createBuffer(1, n, n); const x = nhieu.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
      const re = new Float32Array(32), im = new Float32Array(32); for (let i = 1; i < 32; i++) im[i] = 2 / (i * Math.PI) * Math.sin(i * Math.PI * .25);
      xung = AC.createPeriodicWave(re, im); bai = ten; buoc = 0; tGio = 0;
      while (tGio < giay) { choiBuoc(tGio); tGio += 60 / BAI[bai].bpm / 4; buoc = (buoc + 1) % 128; }
      const kq = await AC.startRendering(); [AC, chu, bai, buoc, tGio] = cu; return kq.getChannelData(0);
    },
    chon(ten) { if (!BAI[ten] || ten === (baiMoi || bai)) return; if (!AC) { bai = ten; return; } baiMoi = ten; },
    nen(s = 2.2) { if (!AC || !bat) return; datAm(amLuong * .35, .15); setTimeout(() => bat && datAm(amLuong, .8), s * 1000); },   // nhỏ bớt khi tuyệt kỹ nổ
    batTat() { bat = !bat; datAm(bat ? amLuong : 0); luu(); nut(); },
    chinh(d) { amLuong = Math.min(.2, Math.max(0, +(amLuong + d).toFixed(3))); if (bat) datAm(amLuong, .15); luu(); nut(); }
  };
  document.addEventListener('keydown', e => {
    if (e.target.matches && e.target.matches('input,textarea')) return;
    if (e.key === 'm' || e.key === 'M') NhacNen.batTat();
    if (e.key === '[') NhacNen.chinh(-.01);
    if (e.key === ']') NhacNen.chinh(.01);
  });
})();
