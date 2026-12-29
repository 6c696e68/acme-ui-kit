# Chữ trong kit: vì sao trông không đều

Ngày 29/12/2026 · Phân tích ở mốc mã nguồn `8768565` · Đã áp dụng vào kit theo mục 5.

Các mục 1 đến 4 mô tả kit **trước** khi sửa.

## 1. Kết luận

**Cảm giác chữ không đều là có thật và đo được, nhưng không phải do đợt chuyển sang rem.** Cỡ và độ đậm chữ
đã như vậy từ bản đầu tiên của kit.

- **Không đều:** chữ cùng cấp nhưng khác cỡ. Nút, menu, sidebar và nhãn dùng 13px, còn bảng, ô nhập và tab dùng 14px.
- **Quá nhỏ:** nhãn nhóm sidebar, số trên trục biểu đồ và bộ đếm ký tự chỉ 11px.
- **Quá đậm:** kit không có nhiều chữ đậm hơn các kit khác, nhưng chữ đậm nằm sai chỗ, như giá tiền trong danh sách
  bán chạy 13/600 và bộ lọc 13/600.
- **Quá to:** trên điện thoại, chữ trong ô nhập 16px nằm dưới nhãn 13px. Số liệu 28px là bình thường, nên giữ.

Nên sửa trong phạm vi hẹp (mục 5): đưa chữ cùng cấp về 14px, chữ 11px lên 12px, tiêu đề thẻ lên 16px. Dòng phụ 13px dưới
tiêu đề 14px đang đúng, không nên đổi.

## 2. So với code cũ

Đo mọi dòng chữ đang hiện trên 42 trang, ở máy tính 1280px và điện thoại 390px.

| So sánh | Cỡ, độ đậm, màu, họ phông | Khác biệt tìm thấy |
| --- | --- | --- |
| Bản đầu tiên `3fdeda9` → trước rem `6959d13` | 379 khai báo giống hệt | Không có |
| `6959d13` → `main` trước khi gộp `42d1d17` | Gần như giữ nguyên | 15 khai báo đổi, như tên kit trên trang tài liệu 600 → 700, nút chọn tệp 600 → 500, mục sidebar khi cảm ứng 13 → 15px. Màu: chữ nút "UI Kit" trắng → gần đen, vài liên kết website và một tab đổi giữa đen và trắng |
| `42d1d17` → bản hiện tại | **Giống hệt trên cả 42 trang** | Chiều cao dòng lệch 0,0004px do đổi đơn vị |

Dòng đầu chỉ so khai báo chữ trong CSS, không gồm màu; hai dòng sau so thêm chữ thật trên trang.
Trang landing ở thư mục gốc cũng không có khai báo cỡ hay độ đậm chữ nào đổi từ bản đầu tiên.

### Khi nào rem làm chữ đổi cỡ

Bản rem chỉ khác bản px khi trình duyệt đặt cỡ chữ mặc định khác 16px. Trên trang demo ngày 29/12/2026, cỡ gốc là `16px` ở cả
Chrome và WebKit (nhân của Safari), và chữ trên ba trang đã so ở Chrome khớp bản dựng. Giao diện tối và sáng dùng cùng cỡ và độ đậm.

## 3. Những chỗ lệch trong code hiện tại

Cùng một vai trò nhưng nhiều kiểu chữ. Menu và hộp thoại đã được mở ra để đo, không chỉ đọc mã. Cách viết `13/500` nghĩa là cỡ 13px, độ đậm 500.

| Vai trò | Các kiểu đang dùng | Nơi khai báo |
| --- | --- | --- |
| Chữ nền | 13 và 14 | `button.css:20`, `overlay.css:71`, `shell.css:115` dùng 13; `input.css:123`, `table.css:23` dùng 14 |
| Tiêu đề khối | 14, 15, 16 và 17, đều 600 | lựa chọn dạng thẻ 14, thẻ và mục form 15, trạng thái trống 16, hộp thoại 17 |
| Dòng mô tả | 12, 13 và 14 | gợi ý ô nhập 12, mô tả thẻ 13, mô tả hộp thoại 14 |
| Bộ chuyển | 13/600 và 14/500 | `Segmented` và `Tabs` |
| Nhãn nhỏ | 11/600, 12/500 và 13/500 | nhóm sidebar, đầu bảng, nhãn ô nhập |
| Nút | 12/500, 13/500 và 14/600 | nút lớn vừa to hơn vừa đậm hơn |
| Tiêu đề trang và số liệu | 24/700 và 28/600 | cái nhỏ hơn lại đậm hơn |

Ví dụ dễ thấy:

- **Settings:** nhãn "Full name" 13/500 nằm trên giá trị 14/400. Trên điện thoại giá trị là 16px, nhãn vẫn 13px.
- **Orders:** sidebar 13/500 đứng cạnh bảng 14/400, nên menu trông vừa nhỏ hơn vừa đậm hơn nội dung.
- **Menu và bảng tìm lệnh:** mục menu 13/500 dưới nhãn nhóm 11/600.
- **Dashboard:** tiêu đề thẻ 15px, liên kết cùng hàng 14px, chú thích 13px, ghi chú 12px, trục biểu đồ 11px.

## 4. So với các kit khác

### Mật độ kiểu chữ trên một màn

Đo ở 1280px, bỏ chữ trong avatar, nhãn, phím tắt và bộ đếm. Dòng của kit là trung bình 12 màn app.

| Màn hình | Số cỡ chữ | Số kiểu (cỡ + độ đậm) | Dưới 12px | Từ 600 trở lên | Từ 500 trở lên | Cạnh dòng lệch 1px |
| --- | --- | --- | --- | --- | --- | --- |
| **Kit hiện tại** | **6,2** | **10,6** | **9%** | 19% | 58% | **42%** |
| shadcn/ui, dashboard | 4 | 7 | 0% | 5% | 57% | 0% |
| Tremor, dashboard | 3 | 8 | 0% | 19% | 40% | 0% |
| GitHub (Primer), Issues | 4 | 7 | 0% | 30% | 44% | 0% |
| Ant Design Pro, phân tích | 6 | 10 | 7% | 10% | 11% | 8% |
| MUI, dashboard | 7 | 10 | 0% | 16% | 32% | 7% |
| Mantine UI, trang mẫu số liệu | 10 | 17 | 7% | 66% | 79% | 0% |

Trang của Mantine gom nhiều mẫu nên số cỡ và số kiểu không so trực tiếp được.

- Số lượng cỡ chữ của kit không phải cao nhất. Điểm khác biệt rõ là khoảng cách 1px giữa các dòng nằm cạnh nhau.
- Tỉ lệ chữ từ 600 trở lên nằm trong khoảng của các kit khác. Vì vậy "quá đậm" là chuyện vị trí, không phải số lượng.
- Chữ nền 13px tự nó không sai: Shopify Polaris dùng 13px cho chữ thường. Lỗi là dùng 13 và 14 cho chữ cùng cấp.
- Khoảng cách 1px cũng không luôn sai. Tên 14px đậm và email 13px màu nhạt là phân cấp tốt, và người chấm ảnh thích cặp này.

### Theo từng vai trò

Số lấy từ mã nguồn đã phát hành hoặc trang mẫu. Dấu `–` là chưa kiểm.

| Vai trò | Kit | shadcn/ui | Radix Themes 3.3.0 | Ant Design 6.7.5 | Mantine 9.9.2 |
| --- | --- | --- | --- | --- | --- |
| Nút thường | **13/500**, cao 36 | 14/500, cao 36 | 14/500, cao 32 | 14/400, cao 32 | 14/600, cao 36 |
| Mục menu | **13/500** | 14/400 | 14/400 | 14/400 | 14 |
| Mục sidebar | **13/500** | 14/400 | – | 14/400 | – |
| Nhãn ô nhập | **13/500** | 14/500 | – | – | 14/600 |
| Chữ trong ô nhập | 14 | 14 (điện thoại 16) | 14 | 14 | 14 |
| Đầu bảng / ô bảng | 12/500 / 14 | 14/500 / 14 | 14/700 / 14 | 14/600 / 14 | – |
| Nhãn nhóm sidebar | **11/600** | 12/500 | – | – | – |
| Tiêu đề thẻ | **15/600** | 16/600 | – | 16/600 | – |
| Mô tả thẻ | **13/400** | 14/400 | – | – | – |
| Tiêu đề hộp thoại | **17/600** | 18/600 | 20/700 | 16/600 | – |
| Số liệu lớn | 28/600 | 30/600 | – | 24/400 | 30/700 |

Số liệu 28px là bình thường so với kit khác. Nó nổi bật vì tiêu đề trang ngay phía trên chỉ 24px.

### Nhìn bằng mắt

Một agent có thị giác chấm 10 ảnh đã xáo trộn, không được cho biết giả thuyết. Tên sản phẩm vẫn hiện trong ảnh, nên
đây không phải chấm mù hoàn toàn.

- Cao nhất: shadcn/ui 9/10, Tremor và GitHub 8/10.
- Kit: Orders, Inbox và People 7/10, Settings 6/10. **Dashboard 6/10 và xếp cuối**, dưới cả MUI và Ant Design Pro.
- Lý do agent tự nêu: chữ cạnh nhau lệch 1px "trông như vô tình, không giống phân cấp".

## 5. Đề xuất

Giữ thang `--font-size-*`, chỉ gán lại vai trò. Khoảng một nửa số dòng chữ trên màn app đổi cỡ hoặc độ đậm.

| Vai trò | Đổi thành | Hiện tại |
| --- | --- | --- |
| Nút, nhãn ô nhập, bộ lọc, số trang | 14/500 | 13/500, 13/600 |
| Menu, sidebar, danh sách chọn | 14/400, mục đang chọn 14/500 | 13/500 |
| Chú giải và danh sách trong biểu đồ | 14/400, giá trị 14/500 | 13/400, 13/600 |
| Trục biểu đồ, bộ đếm ký tự, ngày trong dòng thời gian | 12/400 | 11/400, 13/400 |
| Nhãn nhóm sidebar và menu | 12/600 | 11/600 |
| Tiêu đề thẻ, mục form, thanh trên, hộp thoại | 16/600 | 15/600, 17/600 |
| **Giữ nguyên:** dòng phụ dưới tiêu đề | 13/400, màu nhạt | 13/400 |
| **Giữ nguyên:** tiêu đề trang và số liệu | 24/700 và 28/600 | như cũ |

Danh sách đầy đủ theo từng selector nằm trong `.reports/typography/scripts/trial-v5.css`.

Quy tắc đi kèm: chữ cùng cấp thì cùng cỡ 14px; 13px chỉ dành cho dòng phụ nằm ngay dưới tiêu đề; không dùng cỡ dưới 12px,
trừ avatar và bộ đếm.

### Các bản đã thử

Bản thử là CSS chèn tạm vào bản dựng, trước khi sửa kit. Năm bản đã thử; bốn bản được agent chấm mù so với bản hiện tại.

| Bản thử | Khác nhau ở đâu | Thắng – thua – hoà |
| --- | --- | --- |
| 1 | Mọi mô tả 14px, số liệu 24px | 4 – 4 – 4 |
| 2 | Mô tả 12px, số liệu 28px | 7 – 3 – 2 |
| 3 | Mô tả 14px, số liệu 28px | Chỉ đo, không chấm |
| 4 | Như bản 3, sửa chỗ xuống dòng | 7 – 4 – 0 và 3 – 8 – 0 |
| **5, là bảng đề xuất** | **Giữ dòng phụ 13px** | **11 – 0 – 0 và 11 – 0 – 0** |

- Bản 4 cho thấy đổi mọi chữ về 14px là sai: hai người chấm đều chọn bản hiện tại ở Settings, và ở Inbox, People trên điện thoại.
- Bản 5 đạt tiêu chí đặt trước khi chấm: cả hai người chấm mới phải chọn nó ở đa số các cặp. Cả hai chọn nó ở mọi cặp, và
  nhận đúng hai cặp giống hệt nhau.
- Bản 4 và 5 được chấm bởi hai model khác nhau, chủ yếu ở giao diện tối và độ nét Retina, trên 11 cặp ảnh. Mỗi bộ có thêm
  hai cặp ảnh giống hệt nhau để phát hiện chấm bừa.
- 20 trong 22 lần thắng chỉ là hơn nhẹ. Thay đổi rõ nhất là Dashboard. Đây là chỉnh cho đều, không phải đổi diện mạo.

| Trung bình 12 màn app, 1280px | Hiện tại | Bản thử 5 |
| --- | --- | --- |
| Số cỡ chữ | 6,2 | 4,8 |
| Số kiểu chữ | 10,6 | 8,2 |
| Chữ dưới 12px | 9% | 0% |
| Dòng cạnh dòng lệch 1px | 42% | 16% |

16% còn lại là các dòng phụ 13px được giữ lại có chủ ý. Không trang nào trong 42 trang bị cắt chữ hay tràn ngang thêm, ở giao diện
sáng, giao diện tối và điện thoại.

## 6. Đã áp dụng

- Sửa ngay tại luật CSS của từng thành phần, không thêm khối ghi đè. Thang `--font-size-*` giữ nguyên.
- Đo lại 42 trang ở giao diện sáng, tối và điện thoại: cỡ và độ đậm khớp bản thử 5, trừ các chỗ cố ý sửa thêm dưới đây.
- Một agent soát thêm 24 ảnh của các trang chưa ai xem và tìm ra 9 chỗ kém đi. Cả 9 đã sửa và được chính agent đó xác nhận:
  - Ghi chú dưới số liệu nằm cùng dòng với phần trăm như cũ.
  - Tiêu đề cột Kanban giữ 600; câu hỏi trong accordion là 16/500, để vẫn nổi hơn nội dung bên dưới.
  - Nút có nhãn hai dòng có thêm khoảng trống trên và dưới. Nút một dòng cao như cũ.
  - Tên app trong ngăn kéo trên điện thoại là 16px, bằng các mục bên dưới.
  - Biểu đồ trên điện thoại giữ đủ số nhãn ngày; các nhãn cách nhau ít nhất 10px.
  - Tiêu đề ví dụ trên trang tài liệu là 14px.
- `Charts.tsx` dành chỗ cho nhãn trục theo chữ 12px thay vì 11px.
- Chiều cao nút, ô nhập và bộ chuyển không đổi. Ở bề rộng 320px, tiêu đề "Popovers and menus" trên thanh trên của trang tài
  liệu bị rút gọn bằng dấu ba chấm.
- Vai trò của từng cỡ chữ được ghi trong `DESIGN.md` và `docs/theming.md`.

Hai điểm người chấm nêu thêm, chưa sửa vì nằm ngoài phạm vi: thanh trên lặp lại tiêu đề trang ở People, Orders và Settings;
tin nhắn xem trước ở Inbox bị cắt sớm trên máy tính.

## 7. Cách đo và giới hạn

- Chrome trên macOS, 42 trang ở 1280px và 390px (giả lập cảm ứng), cỡ mặc định 16px, đo thêm ở 14px và 20px.
- "Cạnh nhau" nghĩa là góc trên bên trái của hai dòng cách nhau không quá 48px theo chiều dọc và 360px theo chiều ngang.
- Trang của các kit khác được đo ngày 29/12/2026 và có thể thay đổi.
- Menu, danh sách chọn, lịch và hộp thoại được mở để đo trên sáu trang, tối đa 16 nút mỗi trang.
- Người chấm là agent, không phải người thật, và có thể nhận ra hai kiểu chữ qua các cặp. Một người chấm phát hiện hai cặp
  giống nhau bằng cách so tệp thay vì bằng mắt.
- Trên nhân Safari chỉ kiểm cỡ chữ ở ba trang, chưa kiểm bố cục. Chưa thử Firefox, Windows và điện thoại thật. Windows dùng phông khác nên độ đậm có thể trông khác.
- Ảnh, số liệu và CSS của các bản thử nằm ở `.reports/typography/` trên máy này, không đưa lên GitHub.
