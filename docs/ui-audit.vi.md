# Acme UI Kit — Báo cáo giao diện và hệ thống thiết kế

Ngày 29/12/2026 · Mốc mã nguồn `46c19e4` · Chỉ phân tích, chưa thay đổi giao diện.

## 1. Nên làm gì trước?

**Giữ nhận diện hiện tại.** Acme đã có ngôn ngữ riêng: laptop là tâm điểm, màu nền dẫn qua sáu chương,
Relay dùng cùng khung nhưng giảm màu, còn kit dùng kính cho điều khiển và mặt phẳng cho dữ liệu.
Phần làm giao diện kém nhất quán là cách chia không gian khi kích thước thay đổi, không phải thiếu hiệu ứng.

| Ưu tiên | Bằng chứng nổi bật | Can thiệp nhỏ nhất nên thử |
| --- | --- | --- |
| P1 · Thao tác | Orders 390×844: bấm nút lùi trang lại thoát về UI Kit | Tách nút quay lại khỏi vùng thao tác demo |
| P1 · Đọc | Phụ đề Private khoảng 1,99:1 ở mẫu nền sáng | Duyệt ngoại lệ tương phản theo chương |
| P1 · Bố cục | 390×320: Beta vượt đáy 4 px, chữ Fast sát vạch header | Có chế độ dự phòng khi không đủ chiều cao |
| P2 · Tỉ lệ | 768 px: KPI xếp 3+1; 1920 px: dư 544 px bên phải | Chỉ nhóm bốn KPI dùng lưới 1/2/4 |
| P2 · Liên tục | Thêm 1 px chiều cao ở 620 làm laptop hẹp đi 79 px | Phân bổ khoảng trống theo ngân sách chiều cao |
| P2 · Dữ liệu | Hai đường cùng nét liền, đường cam chỉ 2,88:1 trên trắng | Phân biệt nét và kiểm tra màu đường mảnh |
| P3 · Hệ thống | 107/210 khai báo `gap` một trị số dùng 8, 10 hoặc 12 px | Đặt tên theo vai trò, giữ số đo tốt |

P1 có thể gây thao tác nhầm, mất nội dung hoặc khó đọc. P2 cải thiện so sánh và cân bằng.
P3 giảm sai lệch về sau. Đây là thứ tự đề xuất, không phải danh sách thay đổi đã áp dụng.
Nếu chỉ chọn một chỉnh sửa thẩm mỹ, chọn **lưới KPI**: tác động rõ, không cần thay màu hay API.

## 2. Phạm vi và cách đo

- Kiểm tra `/`, `/relay/`, `#about`, hộp thoại What's new và bản build React ở `/kit/dist/#/`.
  Phân biệt landing tĩnh với `#/templates/landing`: cùng họ thiết kế, khác công việc và cách co giãn.
- Chrome 159.0.8154.113 trên macOS, Playwright, CSS px, mặc định DPR 1, bật giảm chuyển động.
  Đọc `getBoundingClientRect()`, `getComputedStyle()`, vùng chữ qua `Range`, ảnh chụp và `elementFromPoint()`.
  Có lượt riêng giả lập cảm ứng. Số đo làm tròn trừ khi cần đối chiếu ngưỡng.
- `kit/src/docs/routes.tsx:42`: 42 route cộng trang tổng quan. Đo ở 320×568, 390×844, 768×1024,
  1280×800, cả sáng và tối: **344 lượt** có nội dung, không tràn ngang tài liệu, không ghi nhận lỗi console
  hoặc ngoại lệ trang trong lượt quét. Không suy ra mọi điều khiển đều dùng được từ phép đo này.
- Xem ảnh ở hai cỡ cho Acme, Relay, Buttons, Dashboard, Landing và Orders; xem thêm các trường hợp biên.
  Đo sáu chương của mỗi sản phẩm tại 320×568, 390×844 và 1280×800 sau khi chương đích đã bật.
- Chạy `cd kit && npm install && npm run check`
  trên bản sao `git archive` sạch. Token, tài liệu API, kiểu, 356 test trong 23 tệp và build đều đạt.
  `node tools/check-tokens.mjs` báo 558 token, 30 stylesheet. Bộ test dùng jsdom, không chứng minh bố cục.
- Chưa đo Safari, Firefox, thiết bị thật, tai thỏ, zoom trình duyệt, trình đọc màn hình hoặc tốc độ khung hình.
  Đây là đánh giá theo hệ Acme, không phải chứng nhận khả năng tiếp cận hay so sánh với website bên ngoài.

## 3. Khung tỉ lệ nên giữ

| Vai trò | Hiện trạng đã đo | Nguyên tắc |
| --- | --- | --- |
| Thanh trên | Landing và app 52; site kit 64 | Không ép thanh marketing bằng thanh công cụ |
| Tiêu đề trang app | 24/28,8 trong hàng cao 36 | Căn giữa, còn 3,6 mỗi bên theo chiều dọc |
| Chữ trong KPI | Nhãn 13; số 28/33,6; ghi chú 12/17,4 | Số lớn hơn nhãn 2,15 lần; không tăng mọi cỡ chữ |
| Thẻ KPI | Đệm dọc/ngang 16/20, góc 16, khe 16 | Mép nội dung cách mép thẻ 20 ở mọi cỡ |
| Nút sm/md/lg | Cao 28/36/44, chữ 12/13/14 | Bước cao 8; bo tròn theo nửa chiều cao |
| Ô nhập sm/md/lg | Cao 28/36/44, chữ 13/14/15 với chuột | Cùng trục với nút, không cần cùng cỡ chữ |
| Cảm ứng giả lập | Ô nhập 16 ở cả ba cỡ, mục sidebar 40 thay vì 32 | Phân theo kiểu con trỏ, không chỉ chiều rộng |
| Mặt kính | Viền 0,75; ô một dòng dạng viên, ô cao bo 20 | Không nhân bóng hoặc blur để tạo thêm cấp |

Nguồn: `DESIGN.md:323`, `docs/glass.md:5`, `kit/src/styles/tokens.kit.css:206`,
`kit/src/components/button.css:4`, `kit/src/components/input.css:120`, `kit/src/components/shell.css:104`.

**Công thức căn hàng:** với điều khiển cao `H`, icon cao `I`, đệm quang học ban đầu là `(H − I)/2`.
Nút menu 36 chứa icon 18 nên lệch 9. Trên mobile, nút bắt đầu tại x=7, icon tại x=16,
đúng trục tiêu đề và thẻ. Căn vỏ nút vào x=16 sẽ làm hình vẽ lệch phải 9 px.
Trên desktop 1280, trục đầu là `248 + 28 = 276`; nhãn Revenue ở `276 + 20 = 296`.
Giữ các trục này thay vì làm tròn toàn bộ kích thước về bội số 8.

## 4. Landing Acme và Relay

### 4.1. Công thức thật của khung trình diễn

`app.js:206`, `tokens.css:585`, `styles.css:488`, `styles.css:597`, `styles.css:705`.
Đặt `W, H` là chiều rộng, cao thực của `.stage`; `V` là chiều rộng viewport; `N` là `--title-length`.

```text
U hẹp (≤719) = min(0,09W; 40; 0,09H)
U rộng       = min(max(36; 0,0306W); 0,049H)
Cỡ tiêu đề  = min(1,55U; (V − 28) / (0,58N))
Ô tiêu đề   = 1,65U; chiều cao dòng = 1,06 × cỡ tiêu đề
Phụ đề      = 13,5 khi hẹp; 0,5U khi rộng
F            = H − đệm trên/dưới − tab − khối chữ − khối tải − lề trên thiết bị − tour trong luồng
k            = 1 / 1,6013 + 0,022 ≈ 0,64649
L            = max(140; min(s × W; F / k)), s = 0,88 khi hẹp, 0,80 khi rộng
Nắp cao      = L / 1,6013; tổng cao thiết bị ≈ kL; bề rộng cả đế = 1,13L
Lề bên nắp   = (W − L) / 2; tỉ lệ cửa sổ Acme = min(1; rộng thực của .screen / 1056,24)
```

Các khối trừ khỏi `F` tính cả lề như `outerHeight()`; tour tuyệt đối không chiếm chiều cao.
Giới hạn độ dài tiêu đề là phần dễ bỏ sót nếu chỉ đọc mô tả `1,55U` trong `DESIGN.md:79`.
Relay có cơ chế thu canvas riêng (`relay.js:439`), không áp tỉ lệ chat Acme cho nội dung Relay.

| Viewport | Chữ Fast | Nắp rộng | Thiết bị cao | Nắp/W | Điều khiển tour |
| --- | ---: | ---: | ---: | ---: | --- |
| 320×568 | 44,6 | 275,3 | 178 | 86,0% | Dưới |
| 390×844 | 54,4 | 343,2 | 222 | 88,0% | Dưới |
| 719×900 | 62,0 | 632,7 | 409 | 88,0% | Dưới |
| 720×900 | 55,8 | 576,0 | 372 | 80,0% | Bên |
| 1280×800 | 60,7 | 636,05 | 411 | 49,7% | Bên |
| 1440×900 | 68,3 | 757,3 | 490 | 52,6% | Bên |
| 1920×1080 | 82,0 | 994,6 | 643 | 51,8% | Bên |

**Vì sao không phóng laptop đồng loạt?** Trên điện thoại, đế đã chiếm `0,88 × 1,13 = 99,44%` chiều rộng.
Ở 1280×800 giới hạn lại là chiều cao; tăng `s` không làm thiết bị lớn hơn. Muốn thêm 32 px chiều rộng
phải giải phóng khoảng `32 × k = 20,7` px theo chiều dọc. Không lấy từ cỡ chữ hoặc vùng bấm trước.
Ở 390, cửa sổ Acme chỉ còn 0,319 lần; coi nó là minh hoạ, không đặt thông tin cần đọc duy nhất vào đó.

### 4.2. Ưu tiên chiều cao và giữ vị trí khi chuyển sản phẩm

- **Điểm tốt:** y đầu laptop qua cả sáu chương của cả hai sản phẩm lần lượt là 195, 302, 247
  ở 320×568, 390×844, 1280×800. Ở 390, Acme dùng 16 px chiều cao vùng chữ, Relay dùng 34 px.
  Ô phụ đề 40 giữ hai dòng mà không đẩy laptop. Không thu ô theo riêng câu đang hiện.
- **390×320:** tiêu đề bắt đầu y=44 trong khi header kết thúc y=52; đáy Beta y=324.
  `MIN_LID_WIDTH` bảo vệ nắp nhưng `F < 140k ≈ 90,5` khiến cả cụm không còn vừa.
  Đừng tiếp tục thu chữ. Khi thiếu chỗ ngay cả ở mức tối thiểu, cho phép tiếp cận trọn cụm bằng cuộn
  thay vì cắt trong khung ghim. Kiểm tra lại ánh xạ cuộn sang chương, không để cuộn lấy nút làm đổi chương.
- **844×390:** Acme và Relay cùng bắt đầu CTA tại y=344, nhưng đáy cách mép 10 và 2.
  `styles.css:1469` thu nút Acme còn 38 rồi 36; `relay.css:1129` đặt `.dt-get` tuyệt đối,
  `.dt-btn` vẫn cao 44. Ở 320×568, hai nút chính cao 38 và 44; ở 390×844 đều cao 44.
  Nên giữ 44 khi đủ chỗ; tính ngân sách cho khối cao hơn của hai sản phẩm ở cùng viewport.
  Nếu cần chế độ thấp, dùng chung quy tắc cho **CTA trong stage**, không áp vào CTA cuối `#about`.
- **390×620 → 390×621:** nắp từ 343,2 xuống 263,9 (−23,1%). Đệm đáy tăng 14 → 41,6;
  khối tải gồm lề tăng 117 → 138; tab, chữ và tour cũng tăng. Đây là nhiều thay đổi cùng lúc.
  Ở 320×480 → 320×481, nắp từ 281,6 xuống 140,8 vì tab, phụ đề và dòng yêu cầu cùng trở lại.
- **719 → 720:** ở cao 900 nắp giảm 56,7 nhưng ở cao 390 tăng 111,4 vì bỏ hàng tour.
  Đây là chuyển cấu trúc, khác với bước nhảy đệm ở 620. Không nội suy xuyên qua hai bố cục một cách máy móc.

**Cách thử trước khi sửa:** giữ nguyên `svh`, tỉ lệ và giới hạn nắp. Trong cùng một cấu trúc,
đặt `B₀`, `B₁` là tổng phần ngoài thiết bị ở trạng thái gọn và đầy đủ, không tính trùng lề.
Ký hiệu `clamp(min; giá trị; max)` giới hạn kết quả trong khoảng cho phép.
Khi `B₁ > B₀`, phân bổ phần đệm co giãn theo `t = clamp(0; (H − B₀ − ksW)/(B₁ − B₀); 1)`.
Mỗi khoảng nhận `g₀ + t(g₁ − g₀)`. Nếu `B₁ = B₀` giữ nguyên. Đo lại khi chữ đổi hàng.
Đây là mô hình thử cho khoảng cách, không nội suy số hàng hay kích thước mục tiêu chạm.
Chấp nhận khi tăng H trong cùng cấu trúc không làm nắp nhỏ đi quá 1 px do làm tròn.

### 4.3. Tương phản: đo trên nền thật của từng chương

`DESIGN.md:9` chủ ý giữ cả vùng tương phản thấp. **Cần duyệt thay đổi quyết định này** trước khi sửa màu.
Không lấy `--page-tint-*` làm nền chữ: ảnh nền, gradient và lớp đêm tạo màu khác (`DESIGN.md:244`).

Ở 390×844, lấy pixel `(195,241)` ngay trên ô phụ đề để tránh rìa chữ khử răng cưa.
Chữ hiện tại trắng alpha 0,76. Ước lượng từng kênh `C = round(0,76 × 255 + 0,24 × nền)`.
Với kênh sRGB chuẩn hoá `v`, dùng `v/12,92` nếu `v ≤ 0,04045`, còn lại `((v+0,055)/1,055)^2,4`.
Độ chói `Y = 0,2126R + 0,7152G + 0,0722B` trên kênh tuyến tính.
Tỉ số `R = (Y sáng hơn + 0,05)/(Y tối hơn + 0,05)`. Cột trắng đặc là phép tính thử, không phải ảnh đã sửa.

| Chương Acme | Nền sáng tại mẫu | Hiện tại sáng | Trắng đặc sáng | Hiện tại đêm |
| --- | --- | ---: | ---: | ---: |
| Fast | `#2486c6` | 2,95 | 3,96 | 4,99 |
| Secure | `#0249b5` | 5,27 | 8,01 | 7,56 |
| Powerful | `#9538d0` | 3,89 | 5,59 | 6,16 |
| Private | `#79b665` | 1,99 | 2,42 | 3,58 |
| Cloud | `#3782b9` | 3,10 | 4,15 | 5,16 |
| Creative | `#c161aa` | 2,85 | 3,78 | 4,83 |

Lấy 4,5:1 làm mục tiêu nội bộ cho chữ nhỏ như kit (`DESIGN.md:323`). Năm mẫu sáng và một mẫu đêm
thấp hơn mục tiêu. Relay sáng cùng vị trí đạt khoảng 5,67–10,51; không cần làm tối cả hai sản phẩm.
Mỗi mẫu chỉ là tín hiệu tại một điểm, không phải giá trị tệ nhất trên toàn dòng.

- Secure: giữ nguyên. Powerful sáng và Private đêm: thử trắng đặc trước (Private đêm ≈ 4,91).
- Private sáng: `--color-ink` hiện có cho khoảng 7,20 ở mẫu. Creative khoảng 4,60, ít dư địa.
  Thử màu chữ theo chương, đo cả hai đầu dòng, không đảo toàn bộ hệ màu.
- Fast và Cloud: trắng đặc lẫn `--color-ink` đều dưới 4,5 tại mẫu. Nếu giữ chữ trắng đặc,
  cần `Y nền ≤ 1,05/4,5 − 0,05 ≈ 0,1833`. Thử giảm sáng cục bộ bằng lớp nền sẵn có;
  tránh thêm hộp nền phía sau từng câu. Đo lại header, phụ đề, CTA phụ và dòng yêu cầu độc lập.
- Khi nghiệm thu, lấy nền dưới vùng nét chữ ở nhiều điểm sau khi tạm ẩn riêng nét, giữ nguyên bố cục.
  Đo cả trạng thái đứng yên và chuyển chương. Không thay `--page-text-soft` toàn cục theo một ảnh.

### 4.4. Các bề mặt phụ

- `relay.css:1299`: bốn bước `#about` chuyển 1 → 2 → 4 cột. Rộng mỗi cột lần lượt 342 ở 390,
  246,5 ở 561 và 198 ở 900. Ở 1280, khối bước rộng 1072, tiêu đề tối đa 820, dẫn nhập 720.
  Giữ phân cấp này. FAQ đầu mở mặc định; Enter đóng rồi mở lại đúng.
- `styles.css:1208` và `styles.css:1430`: thẻ What's new rộng 296 tại 320, 366 tại 390,
  **536 tại 560 nhưng 440 tại 561**. Không tràn ngang, Escape trả focus đúng ở cả năm cỡ đã thử.
  Nếu muốn bỏ bước nhảy 96 px, thử `min(440; W − 24)` cho chiều rộng; giữ chiều cao và kiểm tra
  độ dài bong bóng, số dòng, vị trí cuối nguồn tin. Đổi lại, ở 560 nội dung sẽ hẹp hơn hiện tại.

## 5. React kit: trọng tâm là dữ liệu và thao tác

### 5.1. Dashboard: bốn chỉ số phải là một nhóm

`kit/src/templates/Dashboard.tsx:56` có đúng bốn `StatTile`, `min=220`.
`kit/src/components/Primitives.tsx:84` đặt khe 16; `kit/src/components/primitives.css:211` dùng `auto-fill`.
Khi không có thanh cuộn chiếm chỗ, chiều rộng khả dụng `C = W − 32` dưới 900, còn lại `W − 248 − 56`.
Số cột hiện tại `max(1; floor((C + 16)/236))` không biết có đúng bốn phần tử.

| W | C | Hiện tại | Đề xuất cho nhóm này | Rộng mỗi thẻ mới |
| ---: | ---: | --- | --- | ---: |
| 390 | 358 | 1+1+1+1 | Giữ 1 cột | 358 |
| 768 | 736 | 3+1 | 2+2 | 360 |
| 900 | 596 | 2+2 | Giữ 2 cột | 290 |
| 1024 | 720 | 3+1 | 2+2 | 352 |
| 1280 | 976 | 4 | Giữ 4 cột | 232 |
| 1468 | 1164 | 4 và 1 ô trống | 4 | 279 |
| 1920 | 1616 | 4 và 2 ô trống | 4 | 392 |

Ở 768, Refunded đứng riêng, còn hai ô trống ở hàng dưới. Ở 1920, hàng KPI kết thúc trước mép phải
544 px trong khi hàng biểu đồ phía dưới vẫn lấp đầy. Đổi `auto-fill` thành `auto-fit` chỉ xử lý cột
hoàn toàn rỗng; không xử lý 3+1 vì hàng đầu dùng cả ba cột.

**Quy tắc đề xuất:** chọn `n` lớn nhất trong `{1,2,4}` thoả `220n + 16(n−1) ≤ C`, tối thiểu một cột.
Ngưỡng theo vùng chứa là **456 và 928**, không phải theo thiết bị. `Rộng thẻ = (C − 16(n−1))/n`.
Giữ `Grid` dùng chung và thứ tự DOM; giới hạn quy tắc tại nhóm KPI của Dashboard.
Giữ hàng dưới `2fr:1fr` từ 1200 (`kit/src/templates/admin.css:11`): tại 1280 là 640 + 16 + 320.
Không ép cột biểu đồ trùng từng mép KPI vì mục đích so sánh khác nhau.

Ở 390, biểu đồ bắt đầu y=892, dưới màn đầu 844. Hai cột sẽ chỉ còn 171 px mỗi thẻ,
trừ đệm còn 131, dưới mức thiết kế 220. Không thu số tiền hoặc bỏ ghi chú để nhồi hai cột.
Nếu ưu tiên nhìn xu hướng trước, cần quyết định riêng về thứ tự nội dung, không lẫn với sửa lưới.

### 5.2. Orders: vùng bấm bị chiếm bởi trang tài liệu

1. Mở `#/templates/orders` ở 390×844, chọn trang 2. Sau khi trình duyệt đưa nút vào tầm nhìn, `scrollY=6`.
2. Previous page đã bật, hình chữ nhật `(36; 807,8; 36; 36)`. Nút UI Kit ở `(16; 800; 76; 28)`.
3. `elementFromPoint(54,826)` trả về `.doc-back`. Bấm thật ở đây chuyển sang `#/`, tiêu đề Acme UI Kit.

Nguồn: `kit/src/docs/App.tsx:88`, `kit/src/docs/docs.css:430`. Khoảng đệm cuối 80 cho phép cuộn thêm
nhưng không ngăn che ở vị trí đang đọc. Lỗi nằm trong **vỏ demo**, không phải `Pagination` được xuất.
Ưu tiên đưa liên kết quay lại vào luồng riêng của vỏ tài liệu trên màn hẹp. Kiểm tra cả Inbox vốn tự
quản lý chiều cao; không chèn thanh mới vào từng template hay vô hiệu hoá chuột trên liên kết.
Đạt khi tâm và bốn điểm phía trong nút lùi trả về đúng nút, bấm về trang 1, Tab vẫn tới được UI Kit.

Ở 390, bộ lọc rộng 358 chứa 416, bảng rộng 358 chứa 417. Đây là cuộn ngang **nội bộ**,
không phải lỗi tràn trang. Giữ cột đọc được, kiểm tra mục cuối khi cuộn và khi dùng phím;
không thêm `overflow: hidden` vào trang để che dấu hiệu.

### 5.3. Biểu đồ, màu và trạng thái

- Dashboard có hai nét liền rộng 2, không có nét đứt. Trên nền trắng, xanh `#257de0` đạt 4,13:1,
  cam `#f47230` đạt 2,88:1. Màu 3/4/5 lần lượt 2,54/2,05/2,54; màu 6 đạt 4,52.
  Trên `#18181a`, sáu màu tối đạt 4,79–6,43. Đây là tỉ số màu gốc, không phải pixel ở rìa nét.
- Đề xuất mục tiêu nội bộ 3:1 cho nét mang thông tin. Thử nét đứt cho kỳ trước và ký hiệu tương ứng
  trong chú giải; ưu tiên chỉnh riêng màu nét sáng nếu cần, không đổi màu mọi vùng tô và mọi trạng thái.
  Kiểm tra nơi hai đường cắt nhau, ảnh thang xám và hai theme. Nguồn: `kit/src/components/charts.css:47`,
  `kit/src/styles/tokens.kit.css:228`, `kit/src/components/Charts.tsx:256`.
- Nút Save changes ở sáu màu nhấn: tỉ số chữ/nền cơ sở sáng lần lượt Blue 4,64; Violet 6,04;
  Green 5,19; Orange 4,94; Pink 5,26; Graphite 16,83. Tối: Graphite 15,77, còn lại giữ cặp màu.
  Không thay cả bảng màu. Đo tiếp hover và focus sau khi phối kính, nhất là Blue có biên nhỏ nhất.
- `#/templates/landing`: tiêu đề `clamp(36px, 5vw, 60px)` cho 36/38,4/60 ở 390/768/1280.
  Icon menu sáng dùng `#0a0a0a` trên `#0061bf` (3,26), trong khi header dùng trắng (6,07).
  Thử cho nút trên backdrop kế thừa màu header; giữ nguyên menu đặc khi mở và header nền trang.
  `kit/src/components/site/SiteHeader.tsx:59`, `kit/src/components/site/site.css:196`.

## 6. Đồng nhất mà không viết lại hệ thống

`tokens.css` giữ thang gốc; `kit/src/styles/tokens.kit.css` giữ vai trò riêng của kit.
Không thay bậc cũ, không đổi tên API, không đưa quy tắc của demo vào component công khai.
Giữ kính ở điều khiển, thẻ dữ liệu phẳng, bóng gọn, hover chỉ cho thiết bị hỗ trợ;
focus trên nền đậm dùng màu chữ và lùi vào 4 px. Không thêm quầng sáng chung.

Trong 27 CSS của `kit/src` ngoài tệp token, đếm khai báo `gap` một giá trị px sau khi bỏ chú thích:
8 px xuất hiện 45 lần, 10 px 35 lần, 12 px 27 lần, tổng 107/210 ≈ 51%. Không tính `gap` inline của React.
`tools/check-tokens.mjs:108` kiểm màu, chữ, góc, bóng, chuyển động và lớp, không cấm mọi `gap`/`padding` số.
Vì thế kiểm tra xanh không chứng minh nhịp khoảng cách đã đồng nhất.

**Quy ước đề xuất khi chạm đúng thành phần:** giữ 4/6 cho chi tiết nhỏ, 8 cho các hành động cùng nhóm,
10/12 cho nội dung gần nhau, 16 giữa thẻ, 20 trong thẻ, 24/28 cho khung lớn. Chỉ tạo token khi cùng
ý nghĩa lặp lại; không thay hàng loạt các số bằng nhau nhưng khác chức năng. Giữ khe 10 có chủ đích.
Ghi quyết định được duyệt vào `DESIGN.md`, không sửa tệp sinh tự động.

## 7. Trình tự nghiệm thu nếu triển khai

1. **Vỏ tài liệu:** lặp lại Orders trang 2 bằng chạm, chuột và bàn phím; kiểm tra thêm Pricing, Settings,
   Inbox. Ở 390, mở sidebar rồi Escape từng trả focus về nút menu; phải giữ hành vi này.
2. **Stage:** quét hai phía 480/481, 620/621 theo chiều cao và 719/720 theo chiều rộng, thêm 390×320.
   Không chạm header, không cắt CTA, chừa ít nhất đệm đáy đã cấu hình kể cả safe area.
   Đổi chương và đổi sản phẩm ở cùng viewport: vị trí nắp sai khác tối đa 1 px.
3. **KPI:** kiểm tra `C=455/456/927/928`, thêm `W=899/900/1467/1468/1704/1920`.
   Không hàng 3+1, không cột trống, mép phải cuối hàng lệch tối đa 1 px. Thử số dài và cả hai kỳ.
4. **Màu:** duyệt ngoại lệ landing trước, đo lại sáu chương × hai theme, menu đóng/mở, biểu đồ,
   focus, hover, pressed, disabled và chế độ giảm trong suốt. Không suy từ màu token sang màu đã phối.
5. **Hồi quy:** chạy `cd kit && npm install && npm run check`, lặp ma trận 344 lượt và so ảnh cùng dữ liệu.
   Bổ sung Safari/iOS, Firefox, zoom 200%, bàn phím và chuyển động bình thường trước khi kết luận đa nền tảng.

Chưa cần thêm thành phần, dependency, hiệu ứng hoặc một thang tỉ lệ mới. Đích là giữ đúng trục,
đủ chỗ thao tác và đọc được ở các kích thước mà hệ thống hiện tại đổi bố cục.
