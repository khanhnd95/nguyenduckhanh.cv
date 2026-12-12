# Hướng dẫn website nguyenduckhanh.cv

Website gồm 2 phần:

| Phần | Địa chỉ | Dùng để |
|---|---|---|
| Website | `https://nguyenduckhanh.cv` | Nhà tuyển dụng / khách hàng xem |
| Trang quản trị (CMS) | `https://nguyenduckhanh.cv/admin` | Bạn đăng nhập để sửa nội dung, thêm ảnh, video |

Hosting: **GitHub Pages** (miễn phí). Nội dung lưu thành file trong kho GitHub, mỗi lần bạn bấm Lưu trong CMS thì khoảng 1 phút sau website tự cập nhật.

---

## PHẦN A — Đưa website lên mạng (làm 1 lần)

### Bước 1. Tạo kho (repository) trên GitHub
1. Đăng nhập github.com → bấm **+** (góc phải trên) → **New repository**.
2. Repository name: `nguyenduckhanh.cv`
3. Chọn **Public** (GitHub Pages miễn phí yêu cầu Public).
4. Bấm **Create repository**.

### Bước 2. Tải mã nguồn lên
Cách dễ nhất: trong trang kho vừa tạo, bấm **uploading an existing file** → kéo **toàn bộ nội dung** của thư mục `PORTFOLIO NGUYEN DUC KHANH` (các thư mục `admin`, `assets`, `content`, `uploads` và các file `index.html`, `404.html`, `CNAME`, `.nojekyll`) vào → bấm **Commit changes**.

> Lưu ý: file `.nojekyll` bị ẩn trên Mac. Trong Finder bấm `Cmd + Shift + .` để hiện file ẩn.
> (Hoặc nhờ Claude đẩy lên giúp bằng git.)

### Bước 3. Sửa tên tài khoản trong CMS
Mở file `admin/config.yml`, dòng `repo:` → đổi `GITHUB_USERNAME` thành tên tài khoản GitHub của bạn. Ví dụ: `repo: khanhnd/nguyenduckhanh.cv`.

### Bước 4. Bật GitHub Pages
Trong kho → **Settings** → **Pages**:
- Source: **Deploy from a branch**
- Branch: **main** / thư mục **/(root)** → **Save**
- Custom domain: `nguyenduckhanh.cv` → **Save**

### Bước 5. Trỏ tên miền tại ola.cv
Đăng nhập ola.cv → quản lý DNS của `nguyenduckhanh.cv` → thêm các bản ghi:

| Loại | Tên (Host) | Giá trị |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | `khanhnd95.github.io` |

Xoá các bản ghi A / CNAME cũ trùng tên `@` hoặc `www` (nếu có). DNS cần từ vài phút đến 24 giờ để có hiệu lực. Khi xong, quay lại **Settings → Pages** và tích **Enforce HTTPS**.

---

## PHẦN B — Đăng nhập CMS

CMS dùng tài khoản GitHub của bạn. Cách đơn giản nhất là đăng nhập bằng **mã truy cập (token)**, chỉ cần tạo 1 lần:

1. Vào github.com → ảnh đại diện → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Token name: `CMS portfolio` · Expiration: chọn **1 year** (hoặc No expiration).
3. Repository access: **Only select repositories** → chọn `nguyenduckhanh.cv`.
4. Permissions → Repository permissions → **Contents: Read and write**.
5. Bấm **Generate token** → **sao chép** mã (chỉ hiện 1 lần, hãy lưu vào ghi chú/ trình quản lý mật khẩu).
6. Mở `https://nguyenduckhanh.cv/admin` → **Đăng nhập bằng mã truy cập** → dán mã → xong.

Trình duyệt sẽ nhớ đăng nhập, lần sau vào thẳng. Không chia sẻ mã này cho ai.

---

## PHẦN C — Sử dụng CMS hằng ngày

Bên trái CMS có 2 mục:

### 🎨 Sản phẩm
- **Album thiết kế**: mỗi album có tên (VI/EN), mô tả ngắn, ảnh bìa và danh sách ảnh.
  - **Up ảnh hàng loạt**: mở album → ở ô *Ảnh trong album* bấm chọn ảnh → **kéo thả cả thư mục ảnh** hoặc chọn nhiều file một lúc (`Cmd + A`) → xác nhận. Ảnh tự động được nén sang WebP và thu nhỏ tối đa 2400px nên website vẫn nhanh.
  - Kéo các ảnh để đổi thứ tự. Ảnh đầu tiên là ảnh bìa nếu bạn không chọn ảnh bìa riêng.
  - Album **chưa có ảnh sẽ tự ẩn** trên website (hiện đang có sẵn album Yohe, Hồng Ngọc, Key Visual Event chờ bạn up ảnh).
  - Thêm album mới: bấm **Thêm album** ở cuối danh sách.
- **Video**: mỗi video là 1 dòng, gồm tên + **link**. Dán link YouTube (để chế độ *Không công khai* vẫn chạy được), Vimeo hoặc Google Drive. Video để trống link sẽ tạm ẩn. Kéo để đổi thứ tự.
- **Hồ sơ năng lực**: tên + ảnh bìa + link xem (Drive/PDF).

### 👤 Thông tin cá nhân
- **Giới thiệu & Liên hệ**: họ tên, ảnh chân dung, các chức danh chạy luân phiên, đoạn giới thiệu, con số nổi bật, thế mạnh, file CV, email, SĐT, Zalo, Facebook.
  - Mẹo: trong *Đoạn giới thiệu lớn*, đặt từ trong `*dấu sao*` để tô màu vàng.
- **Kỹ năng & Công cụ**: danh sách phần mềm và dịch vụ.
- **Kinh nghiệm làm việc**: thêm / sửa / sắp xếp các vị trí (mới nhất để trên cùng).

Sửa xong bấm **Lưu** (Save). Khoảng 1 phút sau tải lại website là thấy thay đổi.

---

## PHẦN D — Ghi chú
- Mọi ô đều có bản **Tiếng Việt** và **English**. Nếu để trống bản English, website sẽ dùng bản tiếng Việt.
- Nút **VI / EN** trên website nhớ lựa chọn của người xem. Có thể gửi link thẳng bản tiếng Anh: `https://nguyenduckhanh.cv/?lang=en`.
- Nút **Tải CV** hiện đang trỏ tới file CV trên Google Drive. Hãy chắc file đó đang để chế độ *Bất kỳ ai có đường liên kết*. Bạn cũng có thể tải file PDF lên trong CMS.
- Dung lượng GitHub Pages: tối đa 1GB, đủ cho hàng nghìn ảnh đã nén. Video luôn để trên YouTube, không up lên đây.
