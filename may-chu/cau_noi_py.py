"""Chạy máy chủ Python của CLB (may_chu.py, dau_truong.py) trong trình duyệt: gọi thẳng lớp XuLy, không mở cổng."""
import importlib.util
import io
import json
import sys
from http.client import HTTPMessage

APP = {}


def nap(ten, duong):
    spec = importlib.util.spec_from_file_location(ten, duong)
    m = importlib.util.module_from_spec(spec)
    sys.modules[ten] = m
    spec.loader.exec_module(m)
    APP[ten] = m
    return m


def goi(ten, phuong, duong, than_chu="", cookie=""):
    m = APP[ten]
    H = m.XuLy
    h = H.__new__(H)
    h.command = phuong
    h.path = duong
    h.request_version = "HTTP/1.1"
    h.requestline = f"{phuong} {duong} HTTP/1.1"
    h.client_address = ("127.0.0.1", 0)
    h.server = None
    h.close_connection = True
    b = (than_chu or "").encode("utf-8")
    hd = HTTPMessage()
    hd["Content-Length"] = str(len(b))
    hd["Content-Type"] = "application/json"
    if cookie:
        hd["Cookie"] = cookie
    h.headers = hd
    h.rfile = io.BytesIO(b)
    h.wfile = io.BytesIO()
    (h.do_POST if phuong == "POST" else h.do_GET)()
    raw = h.wfile.getvalue()
    dau, _, than = raw.partition(b"\r\n\r\n")
    dong = dau.decode("latin-1").split("\r\n")
    ma = int(dong[0].split()[1]) if dong and dong[0] else 500
    hdrs = {}
    for d in dong[1:]:
        k, _, v = d.partition(":")
        hdrs[k.strip().lower()] = v.strip()
    return json.dumps({"ma": ma, "kieu": hdrs.get("content-type", ""), "than": than.decode("utf-8", "replace"),
                       "cookie": hdrs.get("set-cookie", "")}, ensure_ascii=False)


def phien_ban(ten):
    """Phiên bản thay đổi của app sinh hoạt (VER) để giả lập SSE; app khác trả None."""
    m = APP[ten]
    ver = getattr(m, "VER", None)
    if ver is None:
        return "null"
    with m.KHOA:
        return json.dumps({"v": ver["v"], "s": dict(ver["s"])})
