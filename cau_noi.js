/* Cầu nối sinh hoạt online, CLB Ngoại khoa Trưng Vương (05/12/2026).
   Trang của app sinh hoạt và Đấu trường vẫn gọi /api/... như khi chạy qua router. Tệp này chặn các lời gọi đó
   và chuyển qua Supabase tới laptop Ban cố vấn, nơi máy chủ Python chạy trong trình duyệt (trang may-chu/).
   Khóa dưới đây là khóa CÔNG KHAI của Supabase, được phép nằm trong trang. */
(function () {
  'use strict';
  var CH = {
    url: 'https://znoyxldvlhxgllnpjgoy.supabase.co',
    khoa: 'sb_publishable_zW0AVYTI0p5MUeBY5kFZ7g_0NeoXDWf'
  };
  try { var thu = localStorage.getItem('cn_url_thu'); if (thu) CH.url = thu; } catch (e) { /* bỏ qua */ }

  // ---- mã phòng: ?p=... (QR), lưu lại để các trang sau dùng tiếp
  var u = new URL(location.href), doi = false;
  // QR của app sinh hoạt có dạng ...?p=X&?ma=Y (máy chủ ghép thêm "?ma="): sửa lại thành ?p=X&ma=Y
  Array.from(u.searchParams.keys()).forEach(function (k) {
    if (k.charAt(0) === '?') { var v = u.searchParams.get(k); u.searchParams.delete(k); u.searchParams.set(k.slice(1), v); doi = true; }
  });
  // ...?p=X?ma=Y (thiếu dấu &): tách ma ra khỏi mã phòng
  var pp = u.searchParams.get('p');
  if (pp && pp.indexOf('?') >= 0) {
    var tach = pp.split('?'); u.searchParams.set('p', tach[0]);
    tach.slice(1).forEach(function (x) { var kv = x.split('='); if (kv[0]) u.searchParams.set(kv[0], decodeURIComponent(kv[1] || '')); });
    doi = true;
  }
  var khuVuc = location.pathname.replace(/[^/]*$/, '');
  var KHOA_PHONG = 'cn_phong:' + khuVuc;
  var phong = u.searchParams.get('p');
  if (phong) { try { localStorage.setItem(KHOA_PHONG, phong); } catch (e) { /* bỏ qua */ } }
  else { try { phong = localStorage.getItem(KHOA_PHONG); } catch (e) { phong = null; } }
  if (doi) history.replaceState(null, '', u.pathname + u.search + u.hash);

  function rpc(ten, than) {
    // 4G chập chờn: một lời gọi treo quá 12 giây thì bỏ, để trang báo lỗi rồi thử lại thay vì đứng hình nhiều phút
    var ctl = window.AbortController ? new AbortController() : null, hen = ctl ? setTimeout(function () { ctl.abort(); }, 12000) : 0;
    return fetch_goc(CH.url + '/rest/v1/rpc/' + ten, {
      method: 'POST', cache: 'no-store', signal: ctl ? ctl.signal : undefined,
      headers: {'Content-Type': 'application/json', apikey: CH.khoa},
      body: JSON.stringify(than)
    }).then(function (r) {
      return r.text().then(function (t) {
        clearTimeout(hen);
        var d = null; try { d = t ? JSON.parse(t) : null; } catch (e) { d = t; }
        if (!r.ok) { var loi = new Error((d && d.message) || ('Lỗi ' + r.status)); loi.ma = r.status; throw loi; }
        return d;
      });
    });
  }
  var fetch_goc = window.fetch.bind(window);
  var ngu = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };

  function traLoi(ma, kieu, than) {
    return new Response(than == null ? '' : than, {status: ma || 200, headers: {'Content-Type': kieu || 'application/json; charset=utf-8'}});
  }
  function loiJson(ma, chu) { return traLoi(ma, 'application/json; charset=utf-8', JSON.stringify({loi: chu})); }
  function dichLoi(e) {
    var m = String(e && e.message || '');
    if (/may_chu_tat/.test(m)) return 'Laptop Ban cố vấn chưa mở trang máy chủ hoặc đang mất mạng. Chờ một chút rồi thử lại.';
    if (/khong_co_phong/.test(m)) return 'Mã phòng không đúng. Quét lại mã QR trên màn chiếu.';
    if (/qua_tai/.test(m)) return 'Máy chủ đang bận, thử lại sau vài giây.';
    return 'Không nối được máy chủ qua mạng. Kiểm tra wifi hoặc 4G rồi thử lại.';
  }

  // gương lớn được máy chủ nén gzip + base64, đánh dấu "gz:" (giảm 2–3 lần lưu lượng của laptop và điện thoại)
  function giaiNen(s) {
    if (typeof s !== 'string' || s.slice(0, 3) !== 'gz:') return Promise.resolve(s);
    var bin = atob(s.slice(3)), b = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }
  var GUONG = {};   // khóa -> {ver, ma, kieu, than}
  function docGuong(duong) {
    var g = GUONG[duong];
    return rpc('cn_doc', {p_phong: phong, p_khoa: duong, p_ver: g ? g.ver : null}).then(function (d) {
      if (!d) return null;                       // chưa có gương: đi đường gửi
      if (d.song > 30) return {het: true};
      if (d.than === undefined) return d;
      if (/^gz:/.test(d.than) && !window.DecompressionStream) return null;   // trình duyệt quá cũ: đi đường gửi, máy chủ trả bản không nén
      return giaiNen(d.than).then(function (t) { GUONG[duong] = {ver: d.ver, ma: d.ma, kieu: d.kieu, than: t}; return d; });
    }).then(function (d) {
      if (!d || d.het) return d;
      g = GUONG[duong];
      if (!g) return null;
      // bản gương được chụp cách đây "tuoi" giây: đẩy giờ máy chủ (bay_gio) lên cho đúng, để đồng hồ các máy không lệch
      var tuoi = +d.tuoi || 0;
      return {ver: g.ver, ma: g.ma, kieu: g.kieu, than: tuoi > 0.05 ? g.than.replace(/("bay_gio":\s*)(-?[\d.]+)/g, function (_, k, v) { return k + (parseFloat(v) + tuoi).toFixed(3); }) : g.than};
    });
  }
  function guiQuaMayChu(phuong, duong, than) {
    return rpc('cn_gui', {p_phong: phong, p_phuong: phuong, p_duong: duong, p_than: than || ''}).then(function (id) {
      var batDau = Date.now(), cho = 120;
      function hoi() {
        return rpc('cn_ket_qua', {p_phong: phong, p_id: id}).then(function (d) {
          if (d && d.xong) return traLoi(d.ma, d.kieu, d.tra_loi);
          if (Date.now() - batDau > 20000) return loiJson(504, 'Máy chủ chưa trả lời sau 20 giây. Thử lại.');
          return ngu(cho).then(function () { cho = Math.min(400, cho + 60); return hoi(); });
        });
      }
      return ngu(90).then(hoi);
    });
  }

  function laApi(url) {
    var a; try { a = new URL(url, location.href); } catch (e) { return null; }
    if (a.origin !== location.origin) return null;
    var i = a.pathname.indexOf('/api/');
    if (i < 0) return null;
    return a.pathname.slice(i) + a.search;
  }

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || String(input);
    var duong = laApi(url);
    if (!duong) return fetch_goc(input, init);
    init = init || {};
    var phuong = String(init.method || (typeof input !== 'string' && input.method) || 'GET').toUpperCase();
    if (!phong) return Promise.resolve(loiJson(503, 'Chưa có mã phòng. Quét mã QR trên màn chiếu.'));
    var than = typeof init.body === 'string' ? init.body : '';
    var p = phuong === 'GET'
      ? docGuong(duong).then(function (g) {
          if (g && g.het) return loiJson(503, dichLoi({message: 'may_chu_tat'}));
          return g ? traLoi(g.ma, g.kieu, g.than) : guiQuaMayChu('GET', duong, '');
        })
      : guiQuaMayChu(phuong, duong, than);
    return p.catch(function (e) { return loiJson(503, dichLoi(e)); });
  };

  // ---- SSE của app sinh hoạt (/api/su-kien): hỏi bản tin thay đổi mỗi giây
  var ES_goc = window.EventSource;
  function SuKien(url) {
    if (!laApi(url)) return new ES_goc(url);
    var self = this, ver = null, dung = false, mo = false;
    this.readyState = 0; this.url = url; this._nghe = {};
    function phat(loai, d) {
      var e = {type: loai, data: d};
      if (typeof self['on' + loai] === 'function') self['on' + loai](e);
      (self._nghe[loai] || []).forEach(function (f) { f(e); });
    }
    function vong() {
      if (dung) return;
      rpc('cn_doc', {p_phong: phong, p_khoa: '__tin__', p_ver: ver}).then(function (d) {
        if (!d || d.song > 30) { if (mo) { mo = false; self.readyState = 0; phat('error'); } return; }
        if (!mo) { mo = true; self.readyState = 1; phat('open'); }
        if (d.than !== undefined) { ver = d.ver; phat('message', d.than); }
      }).catch(function () { if (mo) { mo = false; self.readyState = 0; phat('error'); } })
        .then(function () { if (!dung) setTimeout(vong, 1000); });
    }
    setTimeout(vong, 0);
    this.close = function () { dung = true; self.readyState = 2; };
  }
  SuKien.prototype.addEventListener = function (loai, f) { (this._nghe[loai] = this._nghe[loai] || []).push(f); };
  SuKien.prototype.removeEventListener = function (loai, f) { this._nghe[loai] = (this._nghe[loai] || []).filter(function (x) { return x !== f; }); };
  window.EventSource = SuKien;

  // ---- liên kết tải tệp /api/xuat...: tải qua cầu nối rồi lưu
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var duong = laApi(a.getAttribute('href'));
    if (!duong) return;
    e.preventDefault();
    window.fetch(a.getAttribute('href')).then(function (r) { return r.blob().then(function (b) { return [r, b]; }); }).then(function (x) {
      var ten = 'du_lieu_' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '') + (/markdown/.test(x[0].headers.get('Content-Type') || '') ? '.md' : '.json');
      var l = document.createElement('a'); l.href = URL.createObjectURL(x[1]); l.download = ten; document.body.appendChild(l); l.click(); l.remove();
    });
  }, true);

  window.CAU_NOI = {phong: phong, rpc: rpc, CH: CH};
})();
