# Acme UI Kit

[English](README.md)

Bộ giao diện React kiểu kính mượt, kèm landing page tĩnh là gốc của hệ thiết kế.
Kit có form, bảng, biểu đồ, lớp nổi, điều hướng, khối website, và các trang hoàn chỉnh cho website, trang quản trị và web app.
Khi chạy, kit chỉ cần `react` và `react-dom`.

![Trang tổng quan của kit](docs/images/overview.png)

## Bản chạy thử

- [Component và trang mẫu](https://6c696e68.github.io/acme-ui-kit/)
- [Landing page](https://6c696e68.github.io/acme-ui-kit/landing/)

## Trang mẫu

Mỗi trang mẫu là một màn hoàn chỉnh; dữ liệu bên trong là dữ liệu mẫu.

| Nhóm | Các màn |
| --- | --- |
| Website | Trang giới thiệu, bảng giá, blog, ra mắt sản phẩm, app điện thoại, trang cho lập trình viên, giới thiệu công ty |
| Tiệm trà | Cửa hàng, sản phẩm, giỏ hàng, buổi nếm trà, mua sỉ, trợ giúp, tìm quà |
| Tài khoản | Đăng nhập, đăng ký, quên mật khẩu, mật khẩu mới, mã xác nhận, cài đặt |
| Quản trị | Tổng quan, đơn hàng, chi tiết đơn, báo cáo, thành viên |
| Xưởng hàng | Bộ sưu tập, kiểm kho, lấy hàng, nhận hàng trả, giá sỉ, voucher, lịch sử thay đổi, sản phẩm, khách hàng, hoá đơn, theo dõi hệ thống |
| Web app | Bắt đầu sử dụng, hộp thư, lịch, bảng công việc, tệp, thông báo |
| Trang lỗi | Không tìm thấy, không có quyền, lỗi máy chủ, bảo trì |

Tên component và cách đưa dữ liệu vào ở [Page templates](docs/templates.md).

## Chạy thử

Cần Node.js từ 22.22.2 (dòng 22), từ 24.15 (dòng 24), hoặc từ 26.

```sh
git clone https://github.com/6c696e68/acme-ui-kit.git
cd acme-ui-kit/kit
npm install
npm run dev
```

Mở http://127.0.0.1:5173. Mỗi thành phần có ví dụ chạy thật; bấm Cmd+K hoặc Ctrl+K để tìm.

| Việc | Lệnh (chạy trong `kit/`) |
| --- | --- |
| Kiểm tất cả: token, tài liệu, kiểu, test, build | `npm run check` |
| Bản tĩnh | `npm run build`, kết quả ở `dist/`, mở được từ mọi thư mục của một máy chủ tĩnh |
| Ghi lại tài liệu API sau khi đổi props | `npm run docs` |

## Dùng trong app

Kit chưa có trên npm. Chép `tokens.css` và `kit/src/` vào app, giữ đúng vị trí tương đối giữa hai chỗ (`kit/src/styles/tokens.kit.css` đọc `../../../tokens.css`):

```text
src/acme/tokens.css
src/acme/kit/src/…
```

Rồi nhập mọi thứ từ `./acme/kit/src`. Ví dụ đầy đủ ở [Getting started](docs/getting-started.md).

## Quy ước

- Điều khiển có giá trị nhận `value` và `onChange(giá trị)`; bỏ `value` và đưa `defaultValue` thì nó tự giữ giá trị. Ô đánh dấu dùng `checked` và `defaultChecked`.
- `Field` nối nhãn, gợi ý và lỗi với điều khiển bên trong; không cần tự đặt `id`.
- `useForm` chỉ báo lỗi khi gửi, sau đó kiểm lại ô đã báo lỗi mỗi lần nó đổi.
- Tiền là số nguyên ở đơn vị nhỏ nhất (cent), từ ô nhập đến bảng.
- Trang mẫu không tự gọi máy chủ: dữ liệu vào qua props, thao tác ra qua hàm gọi lại.
- Sáng tối đặt bằng `data-theme`, màu nhấn bằng `data-accent` (blue, violet, green, orange, pink, graphite, teal, indigo, red, amber, hoặc `custom` kèm `--ui-accent-seed: #rrggbb`), trên `<html>` hoặc trên một vùng.
- Cỡ giao diện (`data-scale`: small hoặc large; medium là khi không có thuộc tính này) và màn hình TV (`data-screen="tv"`) chỉ đặt trên `<html>`. Chi tiết ở [Theming](docs/theming.md).

## Tài liệu

Phần hướng dẫn chi tiết viết bằng tiếng Anh, nằm trong [docs/](docs/README.md). Nhật ký thiết kế bằng tiếng Việt ở [DESIGN.md](DESIGN.md).

Agent lập trình đọc [AGENTS.md](AGENTS.md) và skill ở [`.claude/skills/acme-ui-kit`](.claude/skills/acme-ui-kit/SKILL.md). Muốn dùng skill ở dự án khác thì chép thư mục đó vào `.claude/skills/` của dự án.

## Nguồn gốc

Bố cục và phong cách landing page theo [macos.telegram.org](https://macos.telegram.org/), đo ngày 27/12/2026; chất kính của kit cũng lấy từ đó.
Tên, logo, chữ, icon và hình ảnh không lấy từ trang đó. Dự án không liên kết với Telegram.

## Giấy phép

[MIT](LICENSE). Khi chép kit vào dự án của bạn, giữ lại dòng bản quyền.
