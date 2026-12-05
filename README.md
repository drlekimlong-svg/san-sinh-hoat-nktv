# Sân sinh hoạt online · CLB Ngoại khoa Trưng Vương

Chạy app sinh hoạt combo (`may_chu.py`) và Đấu trường 6 nhà (`dau_truong.py`) **không cần router wifi**:
máy các nhà vào bằng 4G/wifi bất kỳ qua GitHub Pages, lệnh đi qua Supabase (dự án app thành viên NKTV, lược đồ `cau_noi`)
tới laptop Ban cố vấn. Máy chủ Python chạy nguyên bản trong trình duyệt của laptop đó (Pyodide, luồng nền).

## Cái gì nằm ở đâu
| Phần | Nơi |
|---|---|
| Trang nhà, Ban cố vấn, màn chiếu Đấu trường, hình pixel | kho này (GitHub Pages) |
| `may_chu.py`, `dau_truong.py`, `noi_dung/*.json` (có đáp án), `web/chieu_combo*.html` (slide chốt) | **chỉ trên ổ K:** của laptop Ban cố vấn; trang Máy chủ đọc trực tiếp, không tải lên đâu cả |
| Dữ liệu buổi `du_lieu/*.json` | ghi về thư mục trên K: (để chạy tiếp bằng router nếu cần) + bản sao trong `cau_noi.luu` |
| Hàng đợi lệnh, bản sao trang (gương) | Supabase `cau_noi.*`, chỉ truy cập qua hàm `cn_*` |

## Chạy một buổi
1. Laptop Ban cố vấn, Edge hoặc Chrome: mở `may-chu/`, chọn app, chọn thư mục `APP_SINH_HOAT` hoặc `APP_DAU_TRUONG` trên K:, nhập mã máy chủ (lần đầu), bấm **Bắt đầu**.
2. Chiếu mã QR (sinh hoạt: slide 1 tự hiện; Đấu trường: QR trên trang Máy chủ). Các máy quét, chọn nhà, chọn máy.
3. Màn chiếu sinh hoạt: bấm **Mở màn chiếu** ngay trên laptop đó (bản trình chiếu lấy từ K:).
4. Giữ tab Máy chủ mở, laptop cắm sạc, không cho ngủ. Mất mạng lâu: **Dừng máy chủ**, chạy `chay_may_chu.bat` như cũ (dữ liệu đã ghi về K:).

## Bảo mật
- Khóa Supabase trong trang là khóa công khai (publishable). Bảng `cau_noi.*` khóa RLS, không cấp quyền trực tiếp.
- Tạo phòng mới cần **mã máy chủ** (chỉ lưu băm trong `cau_noi.cai_dat`). Mỗi phòng có bí mật riêng của laptop chủ.
- Ai có mã phòng thì gửi được yêu cầu như một máy trong wifi CLB trước đây; PIN và mã vào vẫn do app Python kiểm như cũ.

Lược đồ: `supabase/0001_cau_noi.sql`, sửa thêm `supabase/0002_sua_truoc_buoi_2.sql` (đã áp dụng 05/12/2026).
