# `kit-responsive-units` có nâng cấp UI Kit không?

**Có.** Nhánh này giúp chữ và điều khiển của React kit lớn lên theo cỡ chữ gốc, tăng vùng bấm
trên màn hình cảm ứng và xử lý nhãn dài khi thiếu chỗ. Đây là thay đổi hành vi thực tế, không chỉ
là đổi cách viết CSS. Ví dụ, khi tăng cỡ chữ gốc từ 16 lên 20px, nút vừa trên desktop cao từ
36 lên 45px trên nhánh này, còn `main` vẫn là 36px.

**Đã sửa và gộp vào `main` ngày 29/12/2026 (`9586e66`).** Bản đầu của nhánh
(`b191659`) làm hỏng một số chỗ đang chạy tốt; phần dưới đây ghi số đo trước và sau khi sửa.

## Kết quả sau khi sửa

Cùng một bộ 93 phép kiểm, chạy Chrome trên bản build của từng commit:

| Bản | Đạt | Hỏng | `npm run check` |
| --- | ---: | ---: | --- |
| Nhánh ban đầu `b191659` | 35 | 58 | Đạt, 302 bài |
| `main` trước khi gộp `42d1d17` | 64 | 29 | Đạt, 367 bài |
| Sau khi sửa `b5e0f6c` | 93 | 0 | Đạt, 381 bài |

Một phần số hỏng của `main` là nâng cấp chưa có ở đó (ô chạm 40px, chữ co giãn), không phải lỗi.

| Chỗ sửa | Trước, `b191659` | Sau |
| --- | --- | --- |
| Ô ngày trong ô chọn ngày, cảm ứng | 22 × 40px | 40 × 40px |
| Ô ngày của lịch trong khung 700px, cảm ứng | 100 × 40px | 40 × 40px |
| Hai nút trong `Stack` rộng 300px | 62 và 88px | 300 và 300px |
| Nhãn "Download" ở 390px | "Downlo / ad" | một dòng |
| Cột ảnh trang đăng ký khi cuộn, cửa sổ cao 700px | trôi lên 56px | đứng yên |
| Bấm sát mép ô tìm của bảng lệnh | mất con trỏ nhập | vào ô nhập |
| Viền kính của `Segmented` khi cuộn | lệch 142px | đứng yên |
| Mục đang chọn sau khi xoay máy | khuất bên phải | trong tầm nhìn |
| `Counter` ở cỡ chữ 32px | 24 × 36px | tròn |
| Chữ "100%" trong `ProgressRing` ở 32px | rộng hơn vòng | nằm trong vòng |
| Số tiền trên trục biểu đồ 318px ở 32px | bị cắt 30px | hiện đủ |

Ở cỡ chữ 16px và dùng chuột, 42 trang tài liệu có kích thước phần tử giống `main` ở 390 và 1280px,
trừ nhãn nút dài nay xuống dòng giữa các từ. Hai agent độc lập đã soi: một đọc toàn bộ khác biệt mã,
một so 14 cặp ảnh không ghi bên nào mới (12 cặp chọn đúng bản mới, 2 cặp như nhau) và 7 ảnh của đợt sửa cuối.

### Đợt kiểm thêm sau khi gộp

Đo 42 trang trên Chrome và Firefox ở 320, 390, 820 và 1280px với cỡ chữ mặc định 16, 20 và 24px (504 lượt mỗi trình duyệt),
trên WebKit ở 16px, và trên Safari của iPhone giả lập (iOS 27, rộng 402px) ở 16 và 24px. Trên Chrome và WebKit còn bấm mở 2.049 lượt
nút mỗi bên để đo menu, lịch, hộp thoại, kể cả khi xoay ngang. Không có lỗi script. Bốn lỗi tìm thấy đều đã sửa:

| Chỗ sửa | Trước | Sau |
| --- | --- | --- |
| Trang Reports rộng 320px, chữ 24px (chữ 20px) | tràn ngang 101px (34px) | không tràn |
| Bảng tìm lệnh rộng 320px, chữ 24px | cuộn ngang 6px | không cuộn ngang |
| Form trong Popover của trang tài liệu, 320px, chữ 24px | rộng 418px trong khung 304px | vừa khung |
| `Text` cỡ display có `truncate` | mất 0,75px đuôi chữ, 2,4px với dấu tiếng Việt | hiện đủ |

Ở cỡ chữ 16px, kích thước phần tử trên cả 42 trang không đổi. `units.test.ts` có thêm một quy tắc: khung có bề rộng cố định từ 12rem
phải có `max-width`.

**Chưa kiểm:** điện thoại thật, Windows và chữ Ả Rập hoặc Do Thái trên biểu đồ.
**Có sẵn trên `main`, chưa sửa:** hai thẻ cạnh nhau ở trang Reports lệch 5px; hai khung nền ở ví dụ nút
cao không bằng nhau trên điện thoại.

Các phần sau là phân tích **trước khi sửa và gộp**, giữ lại để đối chiếu.

## Phạm vi đối chiếu

Kiểm tra ngày 29/12/2026. Hai đầu nhánh cục bộ khớp với `git ls-remote --heads origin`.

| Mốc Git | Commit | Ý nghĩa |
| --- | --- | --- |
| Điểm tách | `6959d13` | Mốc để xác định phần việc riêng của nhánh |
| `kit-responsive-units` | `b191659` | 1 commit riêng, chưa có trong `main` |
| `main` | `42d1d17` | 12 commit riêng, gồm sửa focus, form, biểu đồ và nút đang tải |

Từ điểm tách đến `b191659`: **36 tệp, +719/−337 dòng**. Trong đó 32 tệp thuộc `kit/src`
(25 trong `components`, 3 trong `templates`, 2 trong `styles`, 2 trong `docs`), còn lại là tài liệu.
Không đổi `tokens.css` dùng chung, trang landing, `kit/src/index.ts`, phiên bản gói hay phụ thuộc.
Không nên xem những gì chỉ có trên `main` là tính năng bị nhánh này chủ động xoá.

## Thay đổi có ích ở đâu?

| Nhu cầu | Thay đổi trên nhánh |
| --- | --- |
| Đọc chữ lớn | `tokens.kit.css` ghi đè 12 bậc chữ bằng `rem`; chiều cao nút, hàng và ô ngày cũng co giãn. |
| Bố cục theo cỡ chữ | `@media` dùng `em`, `@container` dùng `rem`. `Shell` và `DatePicker` đổi cả truy vấn React. |
| Dùng cảm ứng | Khi `hover: none` và `pointer: coarse`, ba cỡ điều khiển là `2/2.5/3rem`, chữ ô nhập tối thiểu 16px. |
| Nhãn dài | `button.css` cho nhãn xuống dòng thay vì cắt bằng dấu ba chấm. Nhóm nút liền nhau cuộn ngang. |
| Chọn trong thanh hẹp | `Segmented.tsx` đo lại khi đổi kích thước và cuộn trong thanh để giữ mục đã chọn trong tầm nhìn. |
| Cửa sổ thấp | `dialog.css` trừ cả khoảng cách phía trên khi tính chiều cao tối đa của bảng lệnh. |
| Biểu đồ | `Charts.tsx` tính chỗ cho nhãn trục theo cỡ chữ gốc và đổi kích thước vòng donut sang `rem`. |

Đây là chuyển đổi có chọn lọc. Viền, bóng, khoảng đệm, khoảng cách và vật liệu kính vẫn dùng `px`.
Truy vấn `Shell` đổi từ `899px` sang `56.1875em`, lịch từ `640px` sang `40em`: tương đương khi
cỡ chữ mặc định của trình duyệt là 16px. Đổi riêng `font-size` của `html` không đổi mốc `em` của `@media`.
Nếu ứng dụng chủ đặt `html { font-size: 62.5% }`, kích thước tính bằng `rem` sẽ nhỏ đi đáng kể.

## Kết quả đo trên trình duyệt

Playwright chạy Chrome 159 trên bản build của từng commit, mở `#/forms/buttons` và `#/forms/inputs`.
Đo chiều cao nút đang hiển thị theo thứ tự nhỏ/vừa/lớn và cỡ chữ ô nhập vừa. Tất cả số đo tính bằng px.

| Khung nhìn | Chữ gốc | Nút `main` | Nút nhánh | Chữ ô nhập `main` → nhánh |
| --- | ---: | --- | --- | --- |
| 1280 × 844, chuột | 16 | 28/36/44 | 28/36/44 | 14 → 14 |
| 1280 × 844, chuột | 20 | 28/36/44 | 35/45/55 | 14 → 17,5 |
| 390 × 844, cảm ứng | 16 | 28/36/44 | 32/40/48 | 16 → 16 |
| 390 × 844, cảm ứng | 20 | 28/36/44 | 40/50/60 | 16 → 20 |

Ở cỡ gốc 16px, `main` đã có chữ ô nhập 16px trên cảm ứng. Lợi ích mới ở đây là vùng bấm lớn hơn
và khả năng tăng tiếp theo cỡ chữ. Trang Buttons không tràn ngang trong tám lượt đo.
Phép đo thay đổi `font-size` trên `html` và mô phỏng cảm ứng, không kiểm tra thiết bị thật,
zoom của Safari hay việc đổi cỡ chữ mặc định trong cài đặt trình duyệt.

## Kiểm tra và rủi ro tích hợp

Chạy `cd kit && npm install && npm run check` trên hai bản sao sạch lấy bằng `git archive`.
Cả hai đều đạt kiểm tra token, tài liệu API, TypeScript, Vitest và build.

| Bản kiểm tra | Vitest | Build |
| --- | --- | --- |
| `main` | 367/367, 23 tệp | Đạt |
| `kit-responsive-units` | 302/302, 24 tệp | Đạt |

Hai bộ kiểm thử khác nhau do lịch sử phân nhánh. `units.test.ts` kiểm tra quy tắc trong mã nguồn;
`choice.test.tsx` mô phỏng kích thước thanh để kiểm tra cuộn khi chọn bằng bàn phím.
Hai bộ kiểm thử chạy riêng không chứng minh bản gộp sẽ đạt.

**Xung đột trực tiếp:** `git merge-tree --write-tree --name-only main kit-responsive-units`
báo 15 tệp, không thay đổi nhánh đang làm việc:

- `kit/src/components/`: `Charts.tsx`, `Segmented.tsx`, `choice.css`, `choice.test.tsx`, `date.css`,
  `dialog.css`, `feedback.css`, `nav.css`, `rich.css`, `site/site.css`, `upload.css`.
- `kit/src/styles/tokens.kit.css`, `kit/src/templates/app.css`, `kit/src/templates/templates.css`.
- `docs/api/components.md` là tệp sinh tự động; sau khi xử lý mã nguồn, chạy `npm run docs` trong `kit/`.

**Rủi ro ngoài danh sách xung đột:** chạy `vitest run src/styles/units.test.ts` trên bản sao cây
Git mô phỏng còn dấu xung đột cho kết quả **4 đạt, 4 lỗi**. Đây là chẩn đoán trước khi giải quyết
xung đột, không phải kết quả của bản gộp hoàn chỉnh. Hai ví dụ Git tự gộp nhưng kiểm tra vẫn báo lỗi:

- `kit/src/components/shell.css:363` và `:370` vẫn dùng `899px` cho giảm chuyển động và chế độ màu
  bắt buộc, trong khi ngưỡng bố cục chính đã chuyển sang `56.1875em`. Các điều kiện có thể lệch nhau.
- `kit/src/templates/admin.css:110` và `:116` vẫn dùng `456px` và `928px` cho lưới KPI.
  Cần giữ quy tắc 1/2/4 cột của `main` khi điều chỉnh ngưỡng, nhất là vì khoảng cách vẫn tính bằng `px`.

## Khuyến nghị trước khi gộp (đã làm, trừ thử trên máy thật)

1. Tích hợp trên nền `main` hiện tại. Giữ các sửa lỗi focus, trạng thái form, kích thước nút đang tải
   và biểu đồ của `main`; không chép đè toàn bộ thư mục `kit/` bằng bản trên nhánh.
2. Xử lý cả các truy vấn Git tự gộp. Sinh lại tài liệu API, chạy lại `npm run check` trên bản tích hợp.
3. Trước khi gộp, kiểm tra bàn phím với `Segmented`, nút có nhãn dài khi đang tải, lưới KPI,
   lịch và bảng lệnh trên cửa sổ thấp. Thử cả cỡ chữ mặc định 16/20px trong trình duyệt và cảm ứng thật.

## Lệnh đối chiếu Git

```sh
git ls-remote --heads origin main kit-responsive-units
git merge-base main kit-responsive-units
git rev-list --left-right --count main...kit-responsive-units
git diff --stat main...kit-responsive-units
git merge-tree --write-tree --name-only main kit-responsive-units
```
