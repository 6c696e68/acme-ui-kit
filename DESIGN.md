# DESIGN

Landing page tĩnh, clone style và bố cục của trang tham chiếu `macos.telegram.org` (bản lấy ngày 2026-12-27).
Không build, không dependency: mở `index.html` qua một static server là chạy.
Trang có hai sản phẩm, đổi bằng tab: Acme ở `/` và Relay ở `/relay/`.

## Quyết định đã chốt

- Mục tiêu: bám sát phong cách của trang tham chiếu, rồi cải thiện những chỗ chưa tốt.
- Số đo lấy từ DOM của trang gốc đang chạy (vị trí, kích thước, cỡ chữ, màu), không ước lượng bằng mắt.
- Giữ nguyên bảng màu, cỡ chữ, hiệu ứng của trang gốc, kể cả những chỗ tương phản thấp. Ngoại lệ: nút tải và nút trong cửa sổ Relay không nhấc lên khi rê chuột như trang gốc, chỉ đổi màu (chủ trang yêu cầu); phụ đề Acme (`.sub p`) dùng trắng đặc, riêng chương Private ở chế độ sáng dùng `--color-ink`; tỉ lệ tương phản tại điểm mẫu, sáng trước→sau: Fast 2.95→3.96, Secure 5.27→8.01, Powerful 3.89→5.59, Private 1.99→6.06 (chỗ tối nhất của dòng) và khoảng 7.2 tại điểm mẫu, Cloud 3.10→4.15, Creative 2.85→3.78; đêm Private 3.58→4.91. Fast, Cloud, Creative vẫn dưới 4.5:1 ở chế độ sáng vì chủ trang giữ nguyên nền chương.
- Không dùng tên, logo, ảnh, sticker, hoạ tiết hình nền, nội dung tin nhắn của trang gốc: thương hiệu mẫu là "Acme" và "Relay", tin nhắn tự viết, icon và hoạ tiết tự vẽ.
- Copy tiếng Anh, theo cấu trúc câu chữ của trang gốc.
- Mọi link `href="#"` là chỗ giữ chỗ.
- Sản phẩm Acme kết thúc ở chương cuối, không có phần kết riêng; sản phẩm Relay có thêm phần giới thiệu `#about` bên dưới, như trang gốc.

## Tệp

| Tệp | Vai trò |
| --- | --- |
| `index.html` | Sprite icon, header, tab sản phẩm, hero, laptop với khung rỗng của hai cửa sổ, điều khiển tour, nút tải, phần giới thiệu Relay, hộp thoại What's new |
| `relay/index.html` | Bản của `index.html` ở địa chỉ `/relay/`, do `tools/make-pages.mjs` ghi; không sửa tay |
| `tokens.css` | Mọi giá trị: chữ, chuyển động, tỉ lệ laptop, màu trang, nền chương, kính, token cửa sổ theo sáng tối và theo skin |
| `window.css` | Luật của cửa sổ app: cột chat, khung chat, mọi kiểu tin nhắn, chế độ plain, bảng emoji, menu tin nhắn |
| `relay.css` | Luật của sản phẩm Relay: cửa sổ (`.dsim`, `.dw-*`), chữ hero và nút tải (`.dt-*`), phần giới thiệu, sóng âm `.wbars` |
| `styles.css` | Luật của phần còn lại của trang, gồm tab sản phẩm và lớp sản phẩm (`[data-layer]`), đọc giá trị từ `tokens.css` |
| `data.js` | Nội dung sáu đoạn chat (`window.ACME_DEMO`): người, tin nhắn, skin, câu trả lời mẫu |
| `chat.js` | Vẽ `data.js` vào cửa sổ chat và xử lý tương tác; đăng ký `window.AcmeProducts.acme` |
| `relay-data.js` | Nội dung cửa sổ Relay (`window.ACME_RELAY`): thanh bên, chín trang, điều khiển, kịch bản demo và thời lượng |
| `relay.js` | Vẽ `relay-data.js` vào `#relay`, đổi trang, chạy demo; đăng ký `window.AcmeProducts.relay` |
| `app.js` | Vỏ chung của trang: tab sản phẩm và địa chỉ, chương theo vị trí cuộn, co laptop cho vừa màn, tour tự chạy, đổi sáng tối, menu ngôn ngữ, màu thanh trình duyệt, link tới chương |
| `tools/make-art.mjs` | Vẽ 43 ảnh SVG của đoạn chat vào `assets/art`; chạy `node tools/make-art.mjs` |
| `tools/make-pages.mjs` | Ghi `relay/index.html` từ `index.html`; chạy `node tools/make-pages.mjs` sau mỗi lần sửa `index.html` |
| `tools/check-tokens.mjs` | Kiểm hệ token và kiểm `relay/index.html` còn khớp `index.html`; chạy `node tools/check-tokens.mjs` |
| `kit/` | Bộ giao diện React (UI Kit) dùng chung `tokens.css`; xem mục UI Kit và `docs/` |
| `tools/make-docs.mjs` | Ghi `docs/api/*.md` và danh mục của skill từ mã nguồn kit; chạy `npm run docs` trong `kit/` sau khi đổi export hay props |

## Hệ token

- Mọi giá trị thiết kế nằm trong `tokens.css`; stylesheet chỉ đọc token.
- Ba tầng, đọc từ trên xuống:

| Tầng | Chứa gì | Ví dụ |
| --- | --- | --- |
| 1. Thang giá trị | Bậc thô cho chữ, bo góc, chuyển động, lớp xếp chồng, màu nền tảng | `--font-size-13`, `--radius-pill`, `--duration-200`, `--ease-out`, `--layer-chrome`, `--color-ink` |
| 2. Ngữ nghĩa | Giá trị dùng để làm gì: trang trên nền màu, chủ đề của cửa sổ app | `--page-text`, `--page-tint-1`, `--win-accent`, `--win-bubble-out` |
| 3. Component | Một nhóm cho mỗi component, dựng từ tầng 1 và 2 | `--menu-fill-hover`, `--device-base-metal`, `--news-card-radius` |

- Tên viết đủ chữ, dạng `--{nhóm}-{phần}-{thuộc tính}-{trạng thái}`.
- Thang giá trị được đọc trực tiếp; màu nền tảng (`--color-*`) thì không, phải qua một token ngữ nghĩa hoặc component.
- Màu có độ trong suốt viết tại chỗ dạng `#RRGGBBAA` trong token dùng nó.
- Chế độ tối của trang đổi token trong khối `:root.nite`; cửa sổ app tối đổi trong khối `.win[data-theme=dark]`.
- Cửa sổ Relay có bộ token riêng `--relay-*` ở mục 3b, khai báo trên `.dsim` (sáng) và `.dsim[data-theme=dark]` (tối).
- Thời lượng mờ của một lớp sản phẩm là `--product-fade-out`, `--product-fade-in`, `--product-fade-in-delay`; lớp cần nhịp riêng gán lại ba token đó trên chính nó trong `tokens.css`.
- Chuyển động do script điều khiển cũng lấy số từ token: `relay.js` đọc `--relay-page-out-*`, `--relay-rise-*`, `--relay-flight-*` bằng `getComputedStyle`, không viết số trong script; riêng hằng số lò xo (`PAGE_SPRING`, `TILE_SPRING`), số bước (`SPRING_POINTS`, `FLIGHT_STEPS`) và độ đậm bóng của chuyến bay (`FLIGHT_SHADE`) là hằng số đặt đầu `relay.js`.
- Giá trị do `app.js` đặt lúc chạy khai báo ở mục 6 của `tokens.css`, kèm giá trị mặc định.
- Stylesheet được gán lại một token đã khai báo bên trong media query hoặc luật trạng thái; biến tính riêng cho một luật đặt tên `--_tên`.
- Token khai báo ở `:root` mà đọc biến do JS đặt trên phần tử con sẽ không cập nhật theo; giá trị như vậy ghép ngay trong luật.
- `node tools/check-tokens.mjs` kiểm các luật trên: token đọc mà chưa khai báo, khai báo mà không dùng, tên viết tắt, và giá trị viết thẳng trong stylesheet (màu, font, bo góc, bóng, blur, thời lượng, easing, z-index).

Thêm token:

- Bậc mới của thang: thêm vào mục 1, tên theo giá trị (`--font-size-16`, `--duration-400`).
- Màu hay bề mặt mới của cửa sổ app: thêm vào cả khối sáng và khối tối ở mục 3.
- Màu hay bề mặt mới của cửa sổ Relay: thêm vào cả khối `.dsim` và `.dsim[data-theme=dark]` ở mục 3b.
- Component mới: thêm một nhóm ở mục 4, tiền tố là tên component.

## Bố cục

- `.story` cao `calc(var(--chapter-count) * 100svh + 10svh + var(--stage-extra))`; `--stage-extra` bằng 0 trừ màn quá thấp (mục Màn không đủ cao).
- `.stage-pin` dính ở đầu màn, cao `100svh` cộng `--stage-bleed` ở trên và dưới để nền phủ cả lúc thanh trình duyệt trượt.
- Dùng `svh` chứ không `dvh`: thanh địa chỉ trên điện thoại ẩn hay hiện thì nội dung trong `.stage` không xê dịch.
- Sáu chương: Fast, Secure, Powerful, Private, Cloud, Creative; chỉ số chương = `round(tiến độ cuộn * 5)`.
- Thứ tự trong `.stage`: tab sản phẩm, tiêu đề, phụ đề, laptop, điều khiển tour, nút tải, dòng yêu cầu hệ thống.
- Header `.top` cao `--header-height` (52px), nút đổi sáng tối `.sunm` neo mép phải.
- Từ 720px trở lên (và cao trên 330px, xem mục Màn rộng và thấp): cột chấm tour và nút play canh giữa khoảng trống bên phải laptop, canh giữa theo chiều cao nắp.
- Dưới 720px: thanh chấm nằm ngang dưới laptop, cạnh nút play.

## Co giãn

`fitDevice()` trong `app.js` dùng công thức của trang gốc cho chữ và laptop. Phần chia chiều cao trên màn hẹp và cuộn khi thiếu chỗ là của bản này.

- `--hero-unit` (đơn vị chữ hero): màn hẹp `min(rộng * .09, 40, cao * .09)`; màn rộng `min(max(36, rộng * .0306), cao * .049)`.
- Tiêu đề cỡ `--hero-unit * 1.55`, phụ đề `--hero-unit * .5` (màn hẹp cố định 13.5px).
- Bề rộng nắp `--device-lid-width` = `min(rộng * --device-lid-share, chiều cao trống / (1 / --device-lid-aspect + --device-base-height))`; `--device-lid-share` là .8, màn hẹp .88.
- Chiều cao nắp `--device-lid-height` = `--device-lid-width / --device-lid-aspect` (tỉ lệ 980 / 612).
- `--stage-gutter` = nửa khoảng trống hai bên nắp, là bề rộng vùng chứa cột chấm tour.
- Cửa sổ app giữ bề rộng thiết kế `--win-width` (1056.24) và thu bằng `--win-scale` = bề rộng màn hình laptop / `--win-width`; màn hình rộng hơn thế thì `--win-scale` là 1 và cửa sổ rộng ra.
- Bề rộng nắp không xuống dưới `MIN_LID_WIDTH` (140px).

### Màn hẹp: chia chiều cao

Gọi `H` là chiều cao khung, `s` là `--device-lid-share-narrow`, `W` là chiều rộng, `k = 1 / --device-lid-aspect + --device-base-height`. Trong cùng một cấu trúc, tăng `H` không làm nắp nhỏ đi.

- Cấu trúc (`data-parts` trên `#stage`): gốc là tiêu đề, laptop, tour và nút tải. Lần lượt trả lại tab sản phẩm, phụ đề, dòng yêu cầu hệ thống; mỗi phần được trả ngay khi nắp còn ít nhất `--stage-lid-keep` (.7) của `s * W`, tính với khoảng cách gọn nhất và nút 38px. Sàn 70% vì chữ mà trang cũ hiện không được biến mất trên màn cỡ điện thoại (như 375×548); khi còn hiện phần nào thì nắp không bao giờ dưới 70%.
- Nút tải (`data-cta`): 44px ngay khi đặt vừa mà nắp vẫn rộng `s * W`; chưa vừa thì 38px, cấu trúc gốc là 36px. Kích thước vùng chạm không nội suy. Ba cỡ là `--stage-cta-height`, `-compact`, `-short`, dùng chung cho nút của Acme và `.dt-btn` của Relay trong khung; nút cuối phần giới thiệu Relay luôn 44px.
- Khoảng cách: `--stage-fit` = `t = clamp(0, (H - B0 - k*s*W) / (B1 - B0), 1)`, với `B0`, `B1` là tổng phần ngoài laptop khi `t` bằng 0 và 1. `app.js` đo ở `t` = 0 và `t` = 1 rồi nội suy, không chép số đo; mỗi khoảng trong CSS là `g0 + t * (g1 - g0)`.

| Khoảng | `g0` (t = 0) | `g1` (t = 1) |
| --- | --- | --- |
| Đệm đáy `.stage` | 14px | `--stage-pad-bottom` |
| Lề trên laptop và khối tải | 10px | `--hero-gap` |
| Lề trên `.ptabs` | 4px | 8px |
| Lề trên `.sub` | `--hero-unit * .2` | `--hero-unit * .35` |
| Lề trên điều khiển tour | 6px | 10px |
| Khe trong khối tải | 6px | 10px |

Đệm đáy không bao giờ nhỏ hơn `env(safe-area-inset-bottom)`.

### Màn không đủ cao

- Khi nắp đã ở 140px mà cấu trúc gốc vẫn không vừa (ví dụ 390×320), `app.js` đặt `--stage-extra` bằng phần thiếu. `.stage-pin` cao thêm chừng đó và dính muộn hơn chừng đó; `.stage` giữ chiều cao màn, nội dung bắt đầu dưới header và tràn xuống (`data-overflow`).
- Người xem cuộn qua phần thiếu ngay trong chương 1. Ánh xạ cuộn sang chương, `scrollToChapter` và chiều cao `.story` đều lùi thêm `--stage-extra`; từ đó trở đi header cuộn khuất đúng chừng ấy.
- Giới hạn chấp nhận: khi màn thấp hơn khung nhỏ nhất quá chiều cao header (rộng 390 là khoảng dưới 298px), tiêu đề chương 2 đến 6 bị cắt.

### Màn rộng và thấp

- Rộng ≥ 720px và cao ≤ 330px: chấm chương và nút phát nằm ngang, giữa khoảng trống bên phải laptop, ngang tâm nắp; cột dọc ở đó sẽ đè header và nút tải. Vạch chạy theo chiều ngang, nhãn chương hiện phía trên chấm. Cao hơn 330px vẫn là cột dọc.

## Laptop

- Viền bên và trên `--device-bezel-side` (.011 bề rộng nắp), viền dưới `--device-bezel-bottom` (.017), đế cao `--device-base-height` (.022), đế thò mỗi bên `--device-base-overhang` (.065).
- Góc trên nắp bo `--win-radius * --win-scale` cộng viền; đế có khấc giữa.
- Phần màn hình là hình minh hoạ, đặt `aria-hidden`.

## Sản phẩm và tab

- Thanh `nav.ptabs` nằm trên tiêu đề hero; mỗi tab là `a.ptab[data-product][href]`, tab đang chọn mang `aria-current="page"`.
- `html[data-product]` là sản phẩm đang hiện; phần tử chỉ thuộc một sản phẩm mang `data-layer="<id>"`.
- Lớp của sản phẩm cũ mờ đi trong `--product-fade-out` (0.4s), lớp của sản phẩm mới hiện dần trong `--product-fade-in` (0.45s) sau `--product-fade-in-delay` (0.1s).
- Lớp đang ẩn mang `inert` và `aria-hidden="true"`.
- Viên `.ptab-pill` trượt và đổi bề rộng trong 0.5s theo `--tab-pill-ease`; `app.js` đặt `--tab-pill-offset` và `--tab-pill-width`, lớp `ptabs-live` bật transition sau lần đặt đầu.
- Ở Relay, nền chương `.bgs` chuyển xám tối bằng `--relay-backdrop-filter` trong `--product-backdrop-duration` (0.9s), màu trang là `--relay-page`.
- Bấm tab không tải lại trang: địa chỉ đổi bằng `history.pushState` sang `href` của tab, nút lùi và tiến của trình duyệt đổi sản phẩm theo.
- Tên trang (`document.title`) lấy từ `data-prefix` của khối `.titles` của sản phẩm; nhãn các chấm chương lấy từ tiêu đề của sản phẩm đó.
- Số chương là số nhỏ nhất giữa số nền chương, số chấm, số tiêu đề và số phụ đề của mọi sản phẩm; mỗi sản phẩm cần đủ sáu tiêu đề và sáu phụ đề.
- Mỗi sản phẩm có một script đăng ký `window.AcmeProducts[id] = { show(index), setActive(on) }`: `show` đổi chương, `setActive` báo sản phẩm vừa được chọn hay vừa bị ẩn.
- Script của sản phẩm muốn đổi chương thì phát sự kiện `chapteropen` (nổi bọt, `detail.index`); `app.js` nghe trên `document` rồi cuộn.

Thêm một sản phẩm:

- Thêm `a.ptab[data-product="<id>"][href="<id>/"]` vào `nav.ptabs`.
- Thêm các phần tử `data-layer="<id>"`: khối chữ (`.titles` có `data-prefix`, mỗi chương một `.hero-title`, và `.sub`), khung cửa sổ trong `.screen`, khối nút tải trong `.download-actions.dl`.
- Thêm `:root[data-product=<id>] [data-layer=<id>]` vào danh sách selector ở mục Products của `styles.css`.
- Viết script đăng ký `window.AcmeProducts.<id>` và nạp nó trước `app.js`.
- Thêm một mục vào `PAGES` trong `tools/make-pages.mjs` rồi chạy `node tools/make-pages.mjs`.

## Cửa sổ app

Số đo ở kích thước thiết kế, cửa sổ 1056 × khoảng 644.

- Hình nền `.wall` phủ cả cửa sổ: gradient `--win-wallpaper` và lớp hoạ tiết `--win-wallpaper-pattern` độ đậm `--win-wallpaper-pattern-opacity`.
- Cột chat `.side` là tấm nổi: cách mép 8px, rộng 292px, bo 21px.
- Đầu cột: ba nút đèn 14px, ba vòng story 24px xếp chồng, chữ "Chats", nút soạn tin, ô tìm kiếm cao 28.7px bo 15px.
- Dòng chat cao 70px: avatar 50px, tên 14px, giờ 12px, xem trước 13px tối đa hai dòng, huy hiệu 20px.
- Ô chọn `.sel` (285.5 × 64, bo 13px) trượt tới dòng đang mở; `chat.js` đặt `translateY(số dòng × 70 + 3px)`.
- Dock kính 252 × 48 ở đáy cột, mục đang chọn có nền và huy hiệu đỏ.
- Khung chat `.chat` bắt đầu từ 300px: thanh đầu gồm viên kính tên chat và viên kính ba nút, mỗi viên cao 40px bo 20px.
- Ô soạn tin: nút tròn kính 40px, ô nhập kính bo 20px, nút tròn kính 40px.
- Bong bóng: tối đa 82% bề rộng, bo 16px, chữ 14/18px, giờ 11px nổi bên phải; tin gửi đi nền `--win-bubble-out`.
- Mỗi kiểu tin có luật riêng trong mục Messages của `window.css`.
- Mỗi chat là một vùng cuộn `.sc` xếp ngược (`column-reverse`): `scrollTop = 0` là tin mới nhất.
- Chat mở lần đầu ở đầu đoạn hội thoại, ngay vạch "Unread messages".
- Hai mép trên dưới của đoạn hội thoại mờ dần bằng `.history-edge` và `--win-wallpaper-edge`.

### Skin và chế độ theo chương

`chat.js` đặt `data-skin`, `data-mode` và lớp trên `#win` theo trường `skin`, `plain`, `panel`, `caret` của từng chat trong `data.js`.

| Chương | `data-skin` | Thêm |
| --- | --- | --- |
| Fast | `classic` | |
| Secure | `classic` | tên chat có ổ khoá |
| Powerful | `violet` | lớp `has-panel`: bảng emoji mở, khung chat thu lại |
| Private | `green` | `data-mode=plain`, chat nhóm, tắt thông báo |
| Cloud | `day` | `data-mode=plain` |
| Creative | `pink` | lớp `nocaret` |

- Chỉ `classic` ở giao diện sáng có hình nền và hoạ tiết; mọi skin khác, mọi giao diện tối và chế độ plain dùng nền phẳng `--win-chat-surface`.
- Skin có màu chỉ khai báo một dòng `--win-skin-tint` trong `tokens.css`; phần còn lại suy ra từ đó.
- Chế độ plain bỏ bong bóng: tin đầu của một loạt (lớp `lead`) có tên và avatar, tin dạng thẻ (lớp `rich`) thụt vào.

### Tương tác

- Bấm một dòng chat: trang cuộn tới chương đó (`chat.js` phát sự kiện `chapteropen`, `app.js` nghe trên `document` rồi cuộn).
- Trong vùng story, lăn chuột hay vuốt ở đâu cũng cuộn đoạn hội thoại trước.
- Hết đoạn hội thoại, lăn hay vuốt tiếp sẽ kéo chat kế bên vào: nhãn `.nxu` đầy dần rồi trang cuộn sang chương đó; phần còn lại của cử chỉ bị bỏ qua.
- Tin đến tính là đã đọc khi nằm trọn phía trên ô soạn tin; huy hiệu của dòng, số trên nút cuộn xuống và tổng ở dock cập nhật theo.
- Gõ rồi Enter: tin gửi đi, cuộn xuống cuối, trạng thái chuyển "typing", sau 1,5 giây có câu trả lời lấy từ `replies`.
- Chữ gõ vào dùng được ký hiệu: `**đậm**`, `__nghiêng__`, `++gạch chân++`, `~~gạch ngang~~`, `` `mã` ``, `||che||`.
- Nút mặt cười mở bảng emoji chín nhóm; bấm emoji chèn vào ô nhập; ô tìm lọc theo tên nhóm.
- Ô tìm ở cột chat lọc theo tên và dòng xem trước; không thấy thì hiện "No Results"; ⌘K hoặc Ctrl+K đưa con trỏ vào ô.
- Trong tin nhắn: bấm reaction, bình chọn, đánh dấu việc, phát tin thoại và bài hát, phát video tròn, tải tệp (bấm lần nữa để huỷ), mở chữ bị che, bấm phím của bot.
- Chuột phải hoặc giữ ngón tay trên một tin: menu Reply, Copy, Delete.
- Tập trung bằng bàn phím vẽ khung 2px màu `--win-accent` nằm trọn trong phần tử; ô nhập không có khung đó.

### Bảng tên lớp trong cửa sổ

Tên lớp ngắn giữ theo trang gốc để đối chiếu được.

| Lớp | Nghĩa |
| --- | --- |
| `.side`, `.stk`, `.find`, `.list`, `.lin`, `.sel`, `.row`, `.dock` | cột chat: story, ô tìm, danh sách, ô chọn, dòng chat, dock |
| `.av`, `.t1`, `.nm`, `.tm`, `.pv`, `.bdg` | trong dòng chat: avatar, dòng tên, tên, giờ, xem trước, huy hiệu (`.mt` là chat tắt thông báo) |
| `.chat`, `.topbar`, `.head`, `.acts`, `.msgs`, `.sc`, `.stackm`, `.day` | khung chat: thanh đầu, vùng tin, một đoạn hội thoại, cột tin, một ngày |
| `.date`, `.unr`, `.svc`, `.down`, `.compose`, `.rb`, `.field`, `.rbar` | nhãn ngày, vạch chưa đọc, tin hệ thống, nút cuộn xuống, ô soạn tin, nút tròn, ô nhập, thanh trả lời |
| `.m`, `.o`, `.nx`, `.w`, `.bt`, `.t`, `.ticks`, `.e` | bong bóng, tin gửi đi, không đuôi, giờ xuống dòng riêng, chữ, giờ, dấu tích, emoji trong chữ |
| `.bare`, `.gr`, `.sa`, `.nm2`, `.bwrap` | tin không bong bóng, tin trong nhóm, avatar người gửi, tên người gửi, tin của bot kèm bàn phím |
| `.qf`, `.fwd`, `.rxs`, `.rx`, `.spo`, `.lnk`, `.mo` | trích tin được trả lời, dòng chuyển tiếp, hàng reaction, một reaction, chữ che, link, chữ mã |
| `.blog-card`, `.clink`, `.wp2`, `.cphoto`, `.calb`, `.media`, `.cats` | thẻ bài viết, tin có link, khung xem trước link, ảnh, album, ảnh trần, ảnh ghép |
| `.cfile`, `.fb`, `.fs`, `.rp`, `.cvoice`, `.vb`, `.wf`, `.vd`, `.cmus` | tệp, nút tròn của tệp, cỡ tệp, vòng tiến độ, tin thoại, nút phát, sóng âm, thời lượng, bài hát |
| `.ccall`, `.ccon`, `.mapb`, `.venue`, `.repb`, `.cquote`, `.ccode`, `.gift` | cuộc gọi, danh thiếp, bản đồ, địa điểm, tin trả lời dạng thẻ, trích dẫn, khối mã, quà |
| `.cpoll`, `.po`, `.pb`, `.pf`, `.ctodo`, `.ti`, `.kb`, `.kk` | bình chọn, lựa chọn, thanh kết quả, dòng tổng, danh sách việc, một việc, bàn phím bot, một phím |
| `.stk3`, `.stk2`, `.bige`, `.dic`, `.rnd`, `.tpill` | sticker, sticker trong nhóm, emoji lớn, xúc xắc, video tròn, viên giờ trên ảnh |
| `.panel`, `.ptop`, `.pk`, `.pgrid`, `.pg`, `.pbar` | bảng emoji: hàng tab, một tab, lưới cuộn, một nhóm phím, thanh Emoji/Stickers/GIFs |
| `.nxu`, `.mmenu`, `.lead`, `.rich`, `.pop`, `.gone` | nhãn chat kế bên, menu tin nhắn, tin đầu loạt, tin dạng thẻ, tin vừa hiện, tin đang xoá |
| `.wait` | ảnh chưa tải xong |

## Cửa sổ Relay

- Cửa sổ là `div.dsim#relay` trong `.screen`; `relay.js` vẽ toàn bộ nội dung từ `window.ACME_RELAY` (`relay-data.js`).
- Canvas `.dsim-canvas` luôn rộng `--relay-canvas-width` (780px) rồi thu theo `--relay-zoom` cho vừa màn laptop.
- Hệ số từ `--relay-zoom-crisp-min` (0.9) trở lên trên Chromium thì thu bằng `zoom`; còn lại thu bằng `transform` (lớp `dsim-scaled`).
- Thanh bên vẽ theo `nav`; mục đang chọn có nền `.dw-sel` trượt theo, bên trong là bản chữ đổi màu `.dw-sel-ink`.
- Mỗi chương mở một trang theo `chapters`; bấm mục thanh bên của một trang có trong `chapters` thì trang cuộn tới chương đó, mục khác chỉ đổi trang trong cửa sổ.
- Đổi trang: trang cũ mờ đi (`--relay-page-out-duration`), các khối của trang mới nổi lên lần lượt (`--relay-rise-*`), ô icon của mục thanh bên bay tới tiêu đề trang (`--relay-flight-*`).
- Mỗi trang có một kịch bản `demo`, chạy khi trang mở, dừng khi rời trang hoặc khi sản phẩm bị ẩn.
- Công tắc và nút chọn đoạn bấm được; trạng thái ban đầu ở `toggles` và `choices`.
- Sáng tối đi theo `data-theme` của `.dsim`; `app.js` đổi mọi phần tử có `data-theme` cùng lúc.

| Khoá của một dòng | Vẽ ra |
| --- | --- |
| `meter` | Thanh đo và phần trăm, đọc từ `start.meters` |
| `value`, `masked` | Giá trị dạng chữ, hoặc giá trị bị che |
| `count` | Số đếm lăn lên, đọc từ `start` |
| `cycle` | Các giá trị hiện lần lượt |
| `key` | Một phím bàn phím |
| `button`, `link` | Nút nhỏ, hoặc nút đi qua ba trạng thái `idle`, `busy`, `done` |
| `choice` | Nút chọn đoạn; lựa chọn ban đầu ở `choices` |
| `toggle` | Công tắc; bật khi khoá có trong `toggles` |
| `check`, `chevron`, `open` | Dấu tích, mũi tên, mũi tên chỉ lên |
| `go` | Bấm dòng thì mở trang đó |

| Kịch bản (`demo.play`) | Việc nó làm |
| --- | --- |
| `count` | Tăng số đếm theo chu kỳ |
| `dictate` | Mở lớp đọc chính tả, hiện từng từ rồi gọn câu |
| `cycle` | Đổi giá trị của các dòng `cycle` |
| `terminal` | Gõ lệnh, in kết quả và kéo các thanh đo theo |
| `link` | Đưa nút `link` qua ba trạng thái |
| `ask` | Mở tờ hỏi quyền, bấm nút, đóng lại |
| `learn` | Thêm một dòng ghi nhớ mới |
| `flash` | Bật tắt lớp `dw-flash` trên dòng có `flash` theo chu kỳ |

Mở rộng:

- Trang mới: thêm một mục vào `pages` và một dòng `{ page }` vào `nav` của `relay-data.js`; không sửa `relay.js`.
- Dòng mới: thêm vào `rows` của một khối trong `blocks`, dùng các khoá ở bảng trên.
- Loại điều khiển mới: thêm một hàm vào map `controls` của `relay.js`, luật `.dw-*` vào `relay.css`, token vào nhóm `--relay-*`.
- Kịch bản mới: thêm một hàm vào map `plays` của `relay.js`; thời lượng đặt trong `demo` của trang, hẹn giờ bằng `after` và `every` để tự huỷ khi rời trang.
- Icon mới: thêm `symbol#i-<tên>` vào sprite của `index.html` rồi chạy `node tools/make-pages.mjs`.

## Phần giới thiệu Relay

- `section.dt-about#about` nằm sau phần story và chỉ hiện ở Relay (`display: none` ở Acme).
- Gồm đoạn mở đầu (nhãn, tiêu đề, đoạn dẫn), bốn bước `.dt-steps`, sáu câu mẫu `.dt-asks`, năm câu hỏi `.dt-faq` (thẻ `details`, câu đầu mở sẵn) và phần kết `.dt-end`.
- Dải mờ `--about-fade` phía trên nối phần story vào màu trang.
- Phần tử mang `.dt-rise` nổi lên khi vào màn: `relay.js` gắn `dt-ready` lên section rồi `dt-in` lên từng phần tử; không có script thì mọi thứ hiện sẵn.
- Sóng âm `.wbars[data-bars]`: `relay.js` sinh số thanh theo `data-bars`; `data-rise` là phía thanh cao dần (`start` hoặc `end`).

## Màu và bề mặt

- Nền chương `--page-backdrop-1` tới `--page-backdrop-6`: chương Fast và Cloud là `linear-gradient` nguyên bản; bốn chương còn lại là ảnh PNG 18 × 11 dựng lại từ trường màu của trang gốc, kéo giãn kín khung.
- Lớp nền `.bgs i` có chỉ số nhỏ hơn hoặc bằng chương hiện tại đều bật `.on`, nên chuyển chương không lộ nền dưới.
- Màu trang theo chương `--page-tint-1` tới `--page-tint-6`: `app.js` trỏ `--page-tint` trên `:root` vào màu của chương, `styles.css` vẽ nền `html` từ `--page-tint`.
- Thẻ `meta theme-color` nhận cùng màu đó, để thanh trình duyệt và vùng kéo quá trang cùng màu với nền.
- `.frost`: nút và thanh trên nền màu (tab sản phẩm, chấm tour, nút play). Viền là một vòng gradient liền `--frost-edge`, sáng ở đỉnh; `--frost-gleam` cho sáng và tối nhẹ bên trong. `prefers-reduced-transparency: reduce` bỏ mờ nền của `.frost`. Nút `glass` của kit dùng chung các token này.
- `.glass`: bề mặt kính trong cửa sổ.
- Màu nhấn của cửa sổ: `--win-accent`; ô chọn `--win-selection`; huy hiệu `--win-badge`.

## Sáng và tối

- Nút `#theme-toggle` bật lớp `nite` trên `:root` và đặt `data-theme` trên mọi phần tử có thuộc tính đó (`#win`, `#relay`, `#news-card`), không chỉ `#win`.
- Lựa chọn lưu ở `localStorage`, khoá `theme`.
- Token tối nằm trong `:root.nite` và `.win[data-theme=dark]` của `tokens.css`.
- Ở chế độ tối, `:root.nite` trong `styles.css` giữ `--page-night-share` (67.8%) của `--page-tint` cho khớp lớp phủ `--page-night-scrim`.

## Tour và link chương

- Nút play chạy lần lượt các chương, mỗi chương `--tour-step-duration` (6s).
- Tour dừng khi người dùng lăn chuột, chạm màn, bấm phím cuộn, hoặc cuộn qua khỏi phần story.
- Địa chỉ đổi theo chương (`#secure`, `#cloud`); mở trang kèm `#tên-chương` thì vào thẳng chương đó.
- Tiêu đề và phụ đề mờ nhoè khi đổi chương.
- `prefers-reduced-motion: reduce` tắt chuyển động.

## Khởi động

Trang chỉ được vẽ một lần, ở đúng trạng thái thật; không có khung hình nào ở trạng thái mặc định.

- Script đầu `<head>` (trước các tệp CSS) gắn lớp `booting` lên `:root`, gắn `nite` nếu `localStorage` lưu `theme` là `dark`, và trỏ `--page-tint` vào chương ghi trên địa chỉ.
- Danh sách tên chương trong script đó phải cùng tên, cùng thứ tự với các `.hero-title`.
- Script thứ hai (sau các tệp CSS) ghi màu nền `html` vào `meta theme-color`.
- Khi còn `booting`, `.stage-pin` ẩn (`visibility: hidden`) và mọi `transition` bên trong bị tắt; trang chỉ hiện màu nền của chương.
- Lớp sản phẩm (`[data-layer]`) cũng ẩn khi còn `booting`; luật `:root.booting [data-layer]` phải đứng sau luật hiện lớp trong `styles.css`.
- Sản phẩm lúc tải lấy từ `data-product` của thẻ `html`: `index.html` ghi `acme`, `relay/index.html` ghi `relay`.
- Cuối `app.js`, khối Start-up đặt theo thứ tự: chủ đề, sản phẩm (`showProduct`) và vị trí viên tab, `fitDevice()`, cuộn tới chương trên địa chỉ, `showChapter()`, rồi mới gỡ `booting`; `.stage-pin` hiện dần trong `--duration-240`.
- `history.scrollRestoration` là `manual`: vị trí sau khi tải lại lấy từ `#tên-chương`, không lấy từ trình duyệt.
- Script không tải được hoặc lỗi khi chạy thì sự kiện `error` gỡ `booting`, trang hiện dạng tĩnh; ảnh lỗi không gỡ.
- Trạng thái ban đầu mới (cỡ, chương, chủ đề, màu) phải đặt trong khối Start-up, trước dòng gỡ `booting`.
- Ảnh trong tin nhắn nhận `src` khi chat của nó mở lần đầu; ảnh chưa về mang lớp `.wait` (trong suốt trên nền `--win-media-surface`) rồi hiện dần.

## Hộp thoại What's new

- Link "What's new" (`#news-open`) dưới các nút tải mở `<dialog id="news">` bằng `showModal()`.
- Thẻ `#news-card` dùng chung token của cửa sổ app (lớp `win`, `data-theme` đổi theo chế độ sáng tối), vẽ như một khung chat: thanh trên (avatar, tên, nút đóng), danh sách bản phát hành, thanh dưới.
- Thẻ rộng `min(440px, 100% - 24px)`, cao `min(680px, 100% - 64px)`, bo `--news-card-radius` (22px), nền `--win-surface` còn `--news-card-fill` (55%, tối 75%), mờ nền `--news-card-blur`.
- Mỗi bản phát hành là một `.wn-release`: nhãn ngày, rồi một bong bóng gồm tên bản, các dòng thay đổi và số build.
- Lúc mở, danh sách cuộn sẵn xuống bản mới nhất và nhận focus.
- Thẻ lớn dần ra từ vị trí link trong `--news-open-duration` (0.52s), lúc đóng thu về lại link trong `--news-close-duration` (0.3s); link không nằm trên màn thì thẻ trượt nhẹ từ dưới lên.
- Keyframe của thẻ chỉ gồm `transform` và `opacity`, để trình duyệt chạy animation trên compositor và không vẽ lại thẻ ở mỗi khung hình.
- Không thêm thuộc tính khác (`border-radius`, `width`, `filter`) vào keyframe đó: chỉ một thuộc tính là cả animation quay về main thread.
- Đóng bằng nút X, bấm ra nền mờ hoặc phím Escape; focus trả về link.
- Khi hộp thoại mở, trang phía sau không cuộn: lăn chuột, vuốt và phím cuộn chỉ có tác dụng trong danh sách.
- `prefers-reduced-motion: reduce` chỉ còn mờ dần `--news-reduced-duration` (0.14s); `prefers-reduced-transparency: reduce` dùng nền đặc, bỏ mờ nền.

## Ngưỡng màn hình

| Ngưỡng | Thay đổi |
| --- | --- |
| rộng ≤ 899px | Phần giới thiệu Relay: bốn bước và sáu câu mẫu xếp hai cột, bỏ đường nối các bước |
| rộng ≤ 819px | Header ẩn `.top-wide` và `.top-label` |
| rộng ≤ 719px | Bố cục hẹp: điều khiển tour nằm ngang dưới laptop, phụ đề 13.5px |
| rộng ≤ 560px | Hộp thoại What's new cao `min(680px, 100% - 40px)`, bong bóng tối đa 94%; bước và câu mẫu của Relay xếp một cột |
| rộng ≤ 479px | Nút tải thành lưới hai cột, nút Beta xuống hàng dưới và canh giữa |
| rộng ≤ 420px, ≤ 360px | Nút tải thu đệm ngang và cỡ chữ; nút `.dt-btn` của Relay đệm 12px, chữ 13px |
| rộng ≤ 359px | Header ẩn mục FAQ |
| rộng ≤ 719px | Cấu trúc, cỡ nút tải và khoảng cách theo chiều cao còn lại (mục Màn hẹp: chia chiều cao), không có ngưỡng chiều cao cố định |
| rộng ≥ 720px và cao ≤ 480px | Ẩn tab sản phẩm, phụ đề và dòng yêu cầu hệ thống; nút tải cao 36px |
| rộng ≥ 720px và cao ≤ 330px | Chấm chương và nút phát nằm ngang cạnh laptop (mục Màn rộng và thấp) |

## Chỗ đổi thương hiệu

- Tên sản phẩm: chuỗi "Acme" và "Relay" trong `index.html` (tab sản phẩm, `data-prefix` của khối `.titles`, thẻ `title`).
- Tên sản phẩm thứ hai còn nằm ở: chữ trong các khối `.dt-*` của `index.html`, `name` và nội dung trang trong `relay-data.js`, `title` và `description` trong `PAGES` của `tools/make-pages.mjs`.
- Màu trang của Relay: `--relay-page` (sáng và tối) trong `tokens.css`, cùng `theme-color` trong `PAGES` của `tools/make-pages.mjs`.
- Logo: symbol `#i-mark` trong sprite đầu `index.html`.
- Màu nhấn: `--win-accent` trong `tokens.css`.
- Nền chương và màu trang: `--page-backdrop-1` tới `--page-backdrop-6`, `--page-tint-1` tới `--page-tint-6` trong `tokens.css`.
- Font: `--font-family-sans` và `--font-family-rounded` trong `tokens.css`.
- Ghi chú phát hành: các khối `.wn-release` trong `#news-feed` của `index.html`, bản mới nhất nằm cuối.
- Link tải ở thanh dưới hộp thoại (`.wn-foot`) và link nguồn tin (`.wn-svc a`): đang là `href="#"`.

## UI Kit

`kit/` là bộ giao diện React dựng trên hệ token của trang này; cách dùng nằm ở `docs/`, cách thêm thành phần ở `CONTRIBUTING.md`.

- `kit/src/styles/tokens.kit.css` nhập `tokens.css` và thêm token của kit (`--ui-*` và nhóm của từng thành phần); hai tệp này là nơi duy nhất chứa giá trị thô.
- Thang chữ, bo góc, chuyển động và lớp xếp chồng dùng chung với trang; riêng các bậc `--font-size-*` của kit được ghi đè trong `tokens.kit.css` bằng rem để chữ theo cỡ mặc định của trình duyệt, còn trang giữ px; thêm bậc mới thì thêm vào `tokens.css`, không đổi bậc đã có.
- Chữ trong app gán theo vai trò, chữ cùng cấp thì cùng cỡ:
  - 14px cho chữ nền, bảng, menu, sidebar, nút, nhãn ô nhập, tab và bộ chuyển; chữ để đọc và menu là regular, nút và nhãn là medium.
  - 13px chỉ cho dòng phụ màu nhạt ngay dưới một tiêu đề 14 hoặc 16px, và cho chữ mã.
  - 12px cho giờ, gợi ý, trục biểu đồ, nhãn nhóm và thẻ nhỏ; nhỏ hơn 12px chỉ có avatar và số đếm trong ô tròn.
  - 16px semibold cho tiêu đề thẻ, mục form, thanh trên, hộp thoại, và 16px medium cho câu hỏi trong accordion; 24px cho tiêu đề trang; 28px cho số liệu.
  - Semibold dành cho tiêu đề, số liệu và nhãn nhóm; giá trị trong danh sách và mục đang chọn dùng medium.
  - Trên màn cảm ứng, mục menu, sidebar và danh sách chọn là 16px, bằng chữ trong ô nhập.
- Cỡ chữ, chiều cao điều khiển, thẻ, hàng và ô ngày, icon cạnh chữ và bề rộng tối đa của khung chữ dùng rem; viền, bo góc, bóng, lưới và vạch dò của biểu đồ giữ px; vòng focus và hình học còn lại của biểu đồ theo `--ui-unit`; khoảng đệm và khoảng cách viết theo `--ui-unit` (mục dưới).
- Truy vấn bề rộng trong `@media` dùng em để theo cỡ chữ mặc định của trình duyệt (899px = 56.1875em, 720px = 45em, 640px = 40em, 560px = 35em, 1200px = 75em); `@container` dùng rem vì em ở đó theo cỡ chữ của khung.
- Trên màn cảm ứng (`hover: none` và `pointer: coarse`), điều khiển cao 32/40/48px (2/2.5/3rem), hàng chọn và ô ngày cao ít nhất 40px, ô nhập chữ giữ ít nhất 16px để điện thoại không phóng to; `kit/src/styles/units.test.ts` canh các quy tắc này.
- Trên màn cảm ứng, nút chọn nhanh khoảng ngày cao ít nhất 2.5rem và đến 48em thì nằm phía trên các tháng, để ô ngày giữ đủ 40px.
- Hình tròn đầu nhờ bo góc bằng nửa chiều cao thì dùng `--radius-pill` hoặc `--radius-round`: chiều cao tính bằng rem, bo góc cố định sẽ hết tròn khi chữ to lên. `--header-height` là 52 đơn vị `--ui-unit`, cao thêm khi điều khiển trong thanh không còn vừa và cộng vùng an toàn ở chế độ TV.
- Hộp cao bằng rem thì bề rộng tối thiểu cũng bằng rem (số đếm, phím, số trang, ngày trong tháng) để không bao giờ hẹp hơn chiều cao; bề rộng menu và cột chữ viết theo `--ui-unit`. `size` của `ProgressRing` và `DonutChart` là đường kính ở cỡ gốc 16px.
- Trong biểu đồ, tên giá trị được chiếm tới nửa bề ngang khi chữ to, vẫn thiếu thì thu nhỏ vừa đủ; nhãn danh mục cuối sẽ tràn mép thì kết thúc đúng ở mép.
- Ở cỡ chữ 16px, những chỗ khác bản dùng px là: nút dài hơn khung thì xuống dòng giữa các từ, không cắt trong một từ (một từ quá dài có thể làm nút rộng hơn khung); `Segmented` (thanh trượt bên trong) và nhóm nút dính liền thì vuốt ngang khi thiếu chỗ, và mục đang chọn được đưa lại vào tầm nhìn khi bề ngang đổi; bảng tìm lệnh thấp lại trên cửa sổ dưới khoảng 553px để đáy không bị cắt; nhãn biểu đồ vốn bị cắt nay nằm trọn.
- Màu trung tính theo cửa sổ Relay, màu nhấn theo cửa sổ app; đổi bằng `data-theme` và `data-accent` trên trang hoặc trên một vùng.
- Màu nhấn riêng chỉ cần một màu gốc `#rrggbb` (`--ui-accent-seed`): bốn vai (mark, solid, text, chữ trên nền) suy ra theo độ sáng WCAG, giữ sắc độ và giữ tương phản. Cách này không bắt người dùng chọn bốn màu và không để họ chọn ra chữ khó đọc.
- Mỗi lúc trang chỉ có một màu nhấn, để màu nhấn vẫn mang một nghĩa: hành động chính và thứ đang được chọn.
- Cỡ giao diện đổi cỡ chữ gốc của `<html>`, không dùng CSS `zoom`: phần tính bằng rem tự theo, còn truy vấn bề rộng, đo vị trí menu và nét mảnh không bị nhân theo. Medium và auto không ghi thuộc tính, để cỡ chữ app tự đặt trên `html` còn nguyên.
- Thanh trên của trang tài liệu có một nút mở bảng Appearance thay cho dãy chấm màu nhấn: chủ đề, màu nhấn, cỡ và chế độ TV nằm một chỗ, thanh không phải chứa thêm từng lựa chọn.
- Chế độ TV bật bằng tay: trình duyệt không cho biết người xem ngồi xa bao nhiêu, và TV báo bề rộng như một màn hình máy tính.
- Khoảng cách viết theo `--ui-unit`, mặc định 1px: điện thoại và máy tính không đổi khi chữ to lên, chỉ màn từ 160em và TV mới cho khoảng cách lớn theo chữ.
- Vùng an toàn TV trên website: thanh thông báo tự chừa mép trên, header ngay sau nó không chừa thêm; header dính thì khi cuộn dừng dưới dải an toàn, dải đó tô màu nền trang. Trang lỗi cũng chừa vùng an toàn.
- Sàn chạm 40px giữ ở mọi cỡ giao diện: cỡ small không được làm điều khiển cỡ vừa thấp hơn 40px, cỡ lớn hơn 44px.
- Màu có đuôi `-text` và `-solid` dành cho chữ và nền có chữ, tương phản từ 4.5; màu không đuôi chỉ dành cho icon, viền và thanh.
- Nền gradient dùng lại `--page-tint-*`; chữ trắng nhỏ chỉ đặt trên tint 2, 5 và nền đêm.
- Ô nhập, select, thẻ chọn, vùng thả tệp, nút phụ và nút viền dùng chung một lớp kính ở `kit/src/styles/glass.css`, theo ô soạn tin của cửa sổ app: ánh dọc, viền .75px liền một vòng, sáng và tối nhoè sát mép trong, bóng ngoài gọn trong khoảng 6px (rộng hơn thì thành một vùng mờ quanh nút). Nút tô màu theo đúng công thức đó, tính từ màu nền của nút (`--_tone`, mục K5): nền tối thì viền sáng hơn nền, nền sáng thì viền tối hơn; sáng ở đỉnh, tối ở chân và bóng là các nấc của chính màu đó. Ô đã đánh dấu, công tắc, núm trượt, ô màu, ngày, trang và bước đang chọn, viên trượt của segmented, tab và sidebar dùng cùng công thức; ô chưa đánh dấu là kính trong với viền đậm hơn; thanh mảnh dùng `--ui-tone-rod`. Nhãn không bấm được (badge, bong bóng chat) để phẳng; alert là kính màu với viền theo màu icon, bản trung tính là kính trong, không bóng ngoài vì không nổi; banner cũng là kính màu nhưng không có viền vì chạy hết bề ngang, ánh sáng và bóng chỉ là dải ở mép trên và dưới, mờ hẳn ở hai đầu. Nền nhạt của warning ở theme sáng pha từ vàng `-solid` thay vì màu đánh dấu, vì màu đánh dấu pha loãng trên trắng bị ngả be. Ô đang nhập giữ nguyên viền và bóng, chỉ thân ô đậm hơn một nấc (`--ui-glass-tint-focus`); không viền đậm, không màu nhấn (đã thử viền xanh, viền xám đậm, nhấc nổi, vệt sáng đáy, chỉ con trỏ). Hộp thoại, ngăn kéo, bảng trượt và bảng tìm lệnh là cùng chất kính nhưng đặc hẳn vì đứng trên lớp phủ tối; tooltip là kính màu như nút đen. Bảng xổ xuống (select, menu, popover, lịch) và thông báo nổi là cùng chất kính nhưng gần đặc (`--ui-glass-float`, xuyên 6% và làm nhoè nền sau), mép vẽ bằng bóng để không trôi khi cuộn; dòng đang trỏ đậm hơn một nấc như ô đang nhập. Ô checkbox, radio trống có viền nhạt loang vào trong, khi chọn có lớp chuyển màu như nút chính. Riêng ô nằm trên ảnh hoặc mặt kính vẫn dùng một đường viền theo màu chữ của trang, vì nền đậm hơn sẽ chìm vào ảnh. Màu nhấn dành cho nút chính và thứ đang được chọn. Ô báo lỗi viền đỏ hơi trong, tan dần vào thân ô trong khoảng 3px. Viền kính dựng bằng `border` cộng mask `padding-box`, không dùng `padding`: trình duyệt làm tròn `padding` từng cạnh nên viền dày mỏng không đều. Token là `--ui-glass-*`.
- Ô một dòng bo viên thuốc; ô cao hơn bo 20px. Khi focus, thân ô đậm hơn một nấc như mục trên; không màu nhấn, không vòng ngoài (riêng ô nằm trên ảnh vẫn giữ đường viền, như đã ghi).
- Chạm: chính phần tử đậm hơn một nấc trong đúng hình bo của nó, không dùng ô vuông của trình duyệt; trên landing, link và nút phẳng mờ còn 60%.
- Focus trên phần có nền đậm (mục sidebar đang mở, viên tab, nút phân đoạn và ngày đang chọn): vòng nằm lùi vào 4px, dùng màu chữ của chính nền đó (`--ui-on-*`), vì vòng màu nhấn chìm vào nền. Ô chỉ đọc để phẳng, khi focus vẫn đậm một nấc như ô thường.
- Khung app: đầu sidebar cao đúng bằng top bar; logo, nhãn nhóm và icon mục cùng một trục 18px; mép top bar trùng mép nội dung trang; dòng tiêu đề trang cao tối thiểu 36px để có nút hay không thì chữ vẫn ở một chỗ.
- Sidebar trên màn hẹp là ngăn kéo trái: cùng chất kính, bo 20px, cách mép 8px, giữ focus và khoá cuộn trang; đổi địa chỉ là đóng.
- Lớp phủ sau ngăn kéo trái đóng trong 200ms và vẫn nhận chạm tới khi mờ hết. Không dùng `pointer-events: none` lúc đóng: chạm đúp vào nền sẽ bấm trúng thứ nằm bên dưới. Khi giảm chuyển động, độ trễ của transition cũng về 0, không chỉ thời lượng, nên lớp phủ hết chặn ngay khi đã trong suốt; chạm đúp khi đó lọt xuống nội dung bên dưới, giống Dialog và Drawer vốn biến mất ngay khi đóng. Lúc đó ngăn kéo đang mở cũng bỏ hẳn transition: chỉ .01ms là đủ để trình duyệt còn coi nó đang ẩn và không nhận focus.
- Nhãn nhóm của sidebar, menu và bảng tìm lệnh là một kiểu: 12px, semibold, màu chữ phụ, không viết hoa.
- Nội dung trong thẻ thụt vào 20px ở mọi cỡ màn hình: tiêu đề, dòng danh sách, ô ngoài của bảng, tổng tiền và ô số liệu cùng một mép.
- Vùng chạm tối thiểu 24px, mục sidebar 40px; phần tử nhỏ hơn mở rộng vùng bấm bằng lớp giả hoặc chiều cao tối thiểu, hình vẽ giữ nguyên (riêng sao đánh giá cỡ nhỏ và nút tăng giảm số giãn ra 8px khi chạm).
- Dấu tích trên ô màu là đen hoặc trắng, tính theo độ sáng của màu đó; sao đánh giá dùng `--ui-warning`, vì `--ui-warning-solid` chỉ dành cho nền có chữ.
- Link nằm trong câu luôn có gạch chân (`<Link underline>`), vì màu nhấn quá gần màu chữ quanh nó; link đứng riêng chỉ gạch chân khi rê chuột.
- Trên nền gradient, ô nhập đổi sang kính mờ `--frost-*` như nút của trang. Nhãn, gợi ý, chữ báo lỗi và chữ của checkbox cạnh ô dùng trắng trên tint 2, 5 và nền đêm, dùng `--ui-backdrop-ink` trên các tint còn lại, ở cả hai theme; lỗi nhận ra bằng icon và viền ô. Link và chữ của thẻ chọn ở đó theo cùng luật. Tint 1 và 5 đổi sắc quá rộng nên ở vùng khó nhất chữ chỉ đạt khoảng 3.3 tới 3.5: ô có chữ nhỏ nên đặt thẳng trên tint 2 hoặc nền đêm, không lót thêm mặt kính.
- Thẻ (Surface thường, gói giá, thẻ bài viết, trích dẫn, khối mã, thẻ accordion, thẻ kanban) giữ nền phẳng để chữ dễ đọc, chỉ viền là kính: vòng `--ui-glass-edge` vẽ qua `::after`, nên lớp phủ bên trong nằm dưới viền; gói featured sáng lên như thẻ đang chọn.
- Ô icon tối và ô nhấn là kính màu; ô mềm, ô theo trạng thái, dấu timeline và hốc icon dùng viền wash của tag.
- Thanh thông báo dùng đúng công thức banner; thanh cookie và chú giải biểu đồ nổi như menu; menu site trên màn hẹp là kính đặc vì header phía trên đã làm mờ nền.
- Nút đứng yên khi rê chuột, mọi cỡ và mọi kiểu: chỉ màu đổi, không thêm bóng nhấc; nút ghost có thêm `--ui-glass-shade-wash` bên trong. Nhấc lên 2px như trang gốc đã bỏ vì chủ trang không thích, và vì vùng nhận chuột trượt theo nút nên chuột ở mép dưới làm nút nhấp nhô. Nút trắng không sáng thêm được nên tối đi một nấc (`--button-filter-hover`), nút màu sáng lên (`--ui-button-filter-hover`), nút kính dùng `--frost-fill-hover`. Lúc bấm vẫn thu nhỏ (`--ui-press-scale`).
- Trạng thái lặp một dạng duy nhất: hover của dòng và nút nhỏ là `--ui-hover` cộng `--ui-glass-shade-wash`; dòng đang chọn là `--ui-accent-soft` cộng `--ui-glass-shade-soft`; mục đang mở của sidebar, viên tab, trang và link site là kính `--ui-strong`.
- Phần chỉ mục đang chọn (viên tab, vạch tab, nút phân đoạn, mục sidebar) và nội dung của tab lần đầu hiện ngay tại chỗ, từ lần đổi đầu tiên mới chuyển động; đánh dấu bằng `data-ready`.
- Mọi thanh ray (progress, slider, stepper, ring, cột xếp hạng) nằm trên `--ui-track`.
- Thanh và vòng tiến độ đi tới số mới trong 200ms để hình không trễ so với số. Thanh chưa biết tiến độ chạy bằng `transform`, không bằng `left`, để trang không phải tính lại bố cục mỗi khung hình.
- Nút đang chờ (`loading`) giữ nguyên bề rộng: icon và nhãn vẫn chiếm chỗ với `opacity: 0`, spinner nằm giữa nút và ra ngoài dòng chảy, nên nút bên cạnh không dịch và tên cho trình đọc màn hình không đổi. Trước đây spinner chèn thêm 23px (16px và khe 7px) vào nút không có icon. Nút đang chờ giữ nguyên màu: `--ui-disabled-opacity` chỉ dành cho phần bị vô hiệu, vì mờ đi thì spinner trên nút nhấn chỉ còn 1.92:1, dưới mức 3:1 đã dùng cho nét biểu đồ; giữ màu thì được 5.06:1.
- Quá `max` toast thì cái cũ nhất nhường chỗ, trừ khi con trỏ hoặc focus đang ở trên chồng toast: nút Undo không biến mất dưới con trỏ. Rời ra thì mới cắt bớt.
- Nút nhỏ đóng, xoá hay mũi tên là `IconButton` size sm, không tự vẽ nút; nút nằm trong ô nhập hay tag giữ nhỏ và tròn.
- Lớp CSS bắt đầu bằng `ui-`, không trùng với lớp của trang.
- `node tools/check-tokens.mjs` kiểm cả trang và kit.
- Link "UI Kit" của trang tài liệu là thanh `.doc-back-bar` trong dòng chảy của trang template toàn màn hình, cao `--ui-control-large` (44px), đứng trên template ở mọi bề ngang; thanh này trừ vào chiều cao khung app, sidebar và inbox trong `kit/src/docs/docs.css` thôi, thành phần kit không đổi. Trước đây link là viên thuốc cố định đè lên điều khiển của template: ở Orders 390px bấm nút "Previous page" lại trúng link và rời trang, và nó cũng che điều khiển ở 320, 768, 900, 1024 và 1280. Đã bỏ: thanh chỉ hiện trên màn hẹp, link ở footer, thanh dính (đụng thanh trên cùng cũng dính) và các mẹo `pointer-events`.
- Bốn ô KPI của Dashboard là một nhóm `.ui-kpis` đặt container query: một cột, hai cột từ bề ngang container 456px, bốn cột từ 928px, không bao giờ 3 + 1. Ngưỡng theo công thức 220n + 16(n − 1) (ô tối thiểu 220px, khe 16px) và viết thẳng px trong `kit/src/templates/admin.css`, vì điều kiện container không đọc được biến. Trước đây 768 và 1024 vẫn xếp 3 + 1.
- Loạt so sánh: `ChartSeries.dashed` vẽ loạt đường nét đứt (`--ui-chart-dash`, 6 4 đơn vị `--ui-unit`), kèm cả marker của chú giải và tooltip; Dashboard dùng cho kỳ trước. Vì hai đường đứng cạnh nhau không được chỉ khác nhau bằng màu, đường vẫn đặc và chấm vẫn đặc.
- Màu đường: nét đường, chấm và marker của đường đọc `--ui-chart-line-1..6`, vùng tô giữ `--ui-chart-1..6`. Giá trị sáng `#257de0 #f36721 #00a584 #c38600 #ea639a #008a17`, mỗi màu đạt ít nhất 3:1 trên mặt sáng; màu tô đo trên trắng được 4.13, 2.88, 2.54, 2.05, 2.54 và 4.52, quá thấp cho đường 2px. Giá trị tối bằng `--ui-chart-1..6` của theme tối.
- Nút menu của header site trên nền backdrop: trong `.ui-site-header[data-tone=backdrop]`, `.ui-site-toggle` lấy màu chữ của header, trắng trên `#0061bf` là 6.07:1 (trước đây rgb(10,10,10) chỉ 3.26:1); hover `--frost-fill-hover`, đang bấm `--frost-border-top` như `.ui-site-link` và vòng focus `--page-focus-ring`.
- Nhịp khoảng cách: 4/6 cho chi tiết trong một điều khiển, 8 giữa các hành động của cùng một nhóm, 10/12 giữa nội dung gần nhau, 16 giữa các thẻ, 20 trong thẻ, 24/28 cho khung lớn. Chỉ thêm token khi cùng ý nghĩa lặp lại; 210 khai báo `gap` sẵn có trong 27 tệp giữ nguyên, không thay hàng loạt.
- Băng trượt: nút trước, sau và vị trí "2 of 6" nằm trong một lưới dưới băng, không đè lên ảnh; băng cuộn bằng scroll-snap có điểm bắt, nút đi từng slide và dừng ở hai đầu, không tự chạy.
- Marquee: nút dừng luôn hiện cạnh dòng chạy thay vì chỉ khi rê chuột; dòng đứng yên khi con trỏ ở trên, khi focus ở trong, và khi giảm chuyển động thành hàng chữ bọc dòng tĩnh. Tốc độ 24s và 48s là token `--ui-marquee-duration-*` — giá trị mới duy nhất của đợt này, đặt trong `tokens.kit.css`. Một bản sao aria-hidden chạy phía sau giữ vòng lặp liền mạch.
- Lightbox: hộp ảnh tự cuộn trong (`overflow: auto`, `overscroll-behavior: contain`) nên ảnh và chú thích vẫn với tới được trên màn thấp thay vì bị cắt khỏi khung.
- Toolbar: cả thanh là một điểm dừng Tab, mũi tên, Home và End đi giữa các điều khiển; ô chữ trong thanh giữ nguyên dừng Tab và phím mũi tên cho mình. Nút đang chờ (aria-disabled) vẫn nằm trong thanh nhưng bị bỏ qua khi đi bằng mũi tên, và MutationObserver tự dời dừng về điều khiển bật được mà không cần render lại.
- HoverCard: mở khi con trỏ đứng lại trên mục (300ms mặc định) hoặc mở ngay khi focus bằng bàn phím; chạm không mở thẻ nên link vẫn chạy như thường. Rời đi đợi 120ms nên con trỏ đi qua được khe vào trong thẻ; thẻ là `FloatingPanel` nên kính, bóng và chuyển động giống menu.
- Tour: khung sáng là một hộp fixed với bóng loang 9999px làm màn tối quanh nó, đi theo đích trong 300ms và cùng lớp `--layer-overlay` với panel nhưng đứng trước trong DOM nên luôn dưới panel; bước đích không có trên trang thì bỏ qua, tour không còn bước thì đóng ngay.
- Splitter: vùng kéo rộng ít nhất `max(1.5rem, 24 * --ui-unit)` để tay to và cỡ chữ lớn vẫn nắm được; hẹp dưới 40rem theo container thì bỏ thanh kéo và hai khung xếp chồng.
- ScrollArea: mép còn nội dung mờ dần bằng mask-image, dài 24 đơn vị, chỉ ở phía còn nội dung và có quy tắc riêng cho RTL; vùng vào được bằng Tab.
- ComparisonTable: cần `Card` đằng sau — cột đầu dính khi cuộn ngang có nền đặc, phải nằm trong bo góc và vòng kính của thẻ thay vì nằm trên nền trang. Giá trị thiếu hiện "—" kèm chữ "Not stated" ẩn, có và không là icon check/minus kèm chữ ẩn: không bỏ sót giá trị nào một cách im lặng.
- Price: số nguyên cent, không làm phép tính phần trăm; giá cũ chỉ gạch khi cao hơn giá mới và kèm chữ "Was" ẩn cho trình đọc màn; số không phải số nguyên an toàn hoặc âm hiện "Price on request"; 0 đổi thành nhãn riêng khi có `freeLabel`.
- Countdown: số tính lại từ đồng hồ mỗi giây và mỗi lần tab trở lại nhìn thấy, `role="timer"` với `aria-live="off"` nên không đọc liên tục từng giây; ngày không hợp lệ hiện ngay câu kết, `onDone` gọi đúng một lần cho mỗi mốc.
- ReadMore: đo `scrollHeight` khi đang clamp nên nút chỉ hiện khi chữ thật sự bị cắt, không hiện trên đoạn ngắn, và đo lại qua ResizeObserver khi bề rộng đổi.
- Mục lục: vạch đọc ở 40% chiều cao cửa sổ và hạ dần xuống đáy ở đoạn cuộn cuối, nên các mục ngắn sát cuối trang vẫn lần lượt được đánh dấu. Link vừa bấm giữ dấu tới khi người đọc tự cuộn, chạm hay bấm phím, vì tiêu đề ở cuối trang không phải lúc nào cũng lên được đầu cửa sổ.
- Menu lớn không phải component riêng: `SiteLink.menu` của `SiteHeader` mở bảng link trên màn rộng và thành nhóm xổ trong menu di động; mục đang đọc nằm trong menu vẫn đánh dấu `current` trên mục mẹ.

## Màn ví dụ: xưởng hàng, tiệm trà và trang sản phẩm

22 màn (11 màn quản trị, 7 màn tiệm trà, 4 màn trang sản phẩm) cho thấy bộ kit làm được gì ngoài các trang đã có. Mỗi màn phải khác các màn còn lại về việc cần làm, hoặc về bố cục và thành phần chính; chỉ đổi màu, chữ hay khung thì không tính là màn mới. Trang cũ giữ nguyên.

- Dùng chung một tiệm: các màn quản trị và tiệm trà lấy sản phẩm, thành viên và đơn hàng từ `kit/src/demo/`, khách, tồn kho, giá sỉ và phí giao nằm ở `examples.ts`, nên cùng một món có cùng tên và cùng giá ở mọi nơi. Tiền là số nguyên tính bằng cent. Chỉ giỏ hàng được giữ chung giữa trang sản phẩm và trang giỏ, trong bộ nhớ, tải lại là mất.
- Mẫu trang không đọc dữ liệu mẫu: chỉ tệp `…Demo.tsx` đọc, còn mẫu nhận qua props và trả hành động qua callback, để chép ra dự án khác dùng được.
- Hình được vẽ, không dùng ảnh: hộp trà và chén là vài khối CSS trên nền màu nhấn nhạt (`templates/examples.css`), nên đi theo chủ đề và màu nhấn, và được ẩn với trình đọc màn hình.
- Ba khung: màn quản trị trong `AppFrame` thêm nhóm "Shop floor" dưới các mục của app mẫu; tiệm trà có header và footer riêng của trang tài liệu; bốn trang sản phẩm dùng `SiteFrame` như website.
- Trạng thái xem qua địa chỉ (`?state=loading|error|empty|denied`). "Try again" chỉ bỏ `state`, để `id` của sản phẩm còn lại. Bị từ chối thì trả trang 403 trước khi dựng khung hay dữ liệu.
- Trang lập trình viên giữ ⌘K cho bảng tìm chủ đề của chính nó, để không mở cùng lúc bảng tìm của trang tài liệu; rời trang thì phím trở lại như cũ.

Luật rút ra khi làm, áp dụng cho màn sau:

- Bản nháp, lựa chọn và khoá sau khi lưu phải gắn với danh tính của dữ liệu; props đổi bản ghi thì xoá đi, và không được sống lại khi bản ghi cũ quay về.
- Lần lưu xong muộn không được đè lên dữ liệu mới hơn.
- Nút đang giữ focus mà bị khoá hay biến mất thì chuyển focus sang ô liên quan hoặc mục kế tiếp.
- Kiểm số lượng, giá và tổng bằng `Number.isSafeInteger` trước khi cho làm; kiểm từng dòng trước khi cộng.
- Tra theo id bằng `Map` hoặc `Object.hasOwn`, không đọc thẳng object (`constructor` sẽ lọt qua).
- `EmptyState` chỉ dành cho dữ liệu rỗng; câu nhắc như "chưa chọn gì" là chữ thường. Ô lọc có nhãn nhìn thấy được.

## Khác trang gốc

- Trang gốc là SPA dựng bằng JS; bản này là HTML tĩnh.
- Sản phẩm thứ hai mang tên "Relay"; chữ, tên trang, số liệu và icon trong cửa sổ của nó tự viết và tự vẽ, bố cục và số đo theo trang gốc.
- Lớp đọc chính tả `.dw-dictate` (gồm cả HUD) và tờ hỏi quyền `.dw-sheet` của cửa sổ Relay luôn có trong DOM, hiện bằng lớp `dw-open`; trang gốc chỉ dựng chúng khi cần.
- Dải mờ đầu phần giới thiệu viết `transparent` thay cho màu trang với alpha 0; kết quả vẽ ra như nhau.
- Chưa port ô đếm ngược `.dt-countdown` của khối nút tải; trang gốc lúc đo không hiện ô này.
- Chưa port: bấm thẻ bài viết để xem lớn, ghi âm bằng nút micro, hiệu ứng khi đổi skin, hiệu ứng hạt của chữ che, tìm emoji theo tên từng emoji.
- Nhãn chat kế bên đầy dần theo quãng lăn hay vuốt rồi trang mới cuộn; ở trang gốc trang cuộn theo tay ngay.
- `.stage-pin` cao theo `svh`, trang gốc theo `dvh`.
- Avatar chat là gradient kèm icon, avatar người là chữ cái trên nền màu, không phải ảnh.
- Ảnh trong đoạn chat (thẻ bài viết, ảnh chụp, bản đồ, mèo) là SVG tự vẽ bằng `tools/make-art.mjs`; sticker và xúc xắc là emoji của hệ điều hành.
- Hoạ tiết hình nền chat tự vẽ, không phải ảnh của trang gốc.
- Menu ngôn ngữ chỉ mở và đóng, chưa đổi ngôn ngữ.
- Dữ liệu trong mock (tên, tin nhắn, giờ, số chưa đọc) là giả.
- Ghi chú phát hành trong hộp thoại What's new (phiên bản, ngày, nội dung, số build) là giả.
- Link `href="#"` chưa dẫn đi đâu; bấm vào không làm trang nhảy lên đầu.
- Dòng yêu cầu hệ thống ẩn khi màn thấp (mục Ngưỡng màn hình và Màn hẹp: chia chiều cao), nên ở đó không có link mở hộp thoại.
