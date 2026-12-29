# tcvn2uni

Công cụ trực tuyến miễn phí và mã nguồn mở giúp chuyển đổi ký tự từ bảng mã TCVN3 trong tệp Word (.doc, .docx), PowerPoint (.ppt, .pptx) và Excel (.xls, .xlsx) sang Unicode.

## Tại sao?

Trong các file Word hoặc PowerPoint cũ từ những năm 200x, người ta sẽ chỉ sử dụng chủ yếu là bảng mã TCVN3 vì lúc đấy Unicode chưa hỗ trợ đầy đủ chữ Quốc ngữ, sau dần, Unicode đã hỗ trợ đầy đủ chữ Quốc ngữ (Tiếng Việt), nên TCVN3 đã trở nên lỗi thời. Cùng với đó, các phông chữ hiện đại (ví dụ: Times New Roman,...) sẽ không hiện thị được các ký tự của bảng mã TCVN3. Công cũ này tạo ra để chuyển đổi các nội dung sử dụng bảng mã TCVN3 sang Unicode trong các file Word, PowerPoint hoặc Excel.

Ví dụ: `Xin chµo tÊt c¶ mäi ng­êi` => `Xin chào tất cả mọi người`

## Lưu ý

Tệp .doc, .ppt và .xls được mở bằng LibreOffice WebAssembly ngay trong trình duyệt và xuất lần lượt thành .docx, .pptx và .xlsx. Tệp không được tải lên máy chủ. Lần đầu mở tệp cũ, trình duyệt cần tải bộ chuyển đổi; nên dùng trình duyệt máy tính hiện đại. Tệp có mật khẩu và macro không được hỗ trợ; hãy kiểm tra lại bố cục sau khi chuyển đổi.

Bộ chuyển đổi dùng [LibreOffice WebAssembly](https://github.com/matbeedotcom/libreoffice-document-converter) ([MPL-2.0](https://www.mozilla.org/MPL/2.0/)). Khi triển khai trên GitHub Pages, chọn **GitHub Actions** làm nguồn xuất bản trong Settings → Pages. Tệp WebAssembly vượt giới hạn kích thước tệp của nhánh Git, nên workflow triển khai qua Pages artifact.

## Cách sử dụng

- Bước 1: Lựa chọn tệp (.doc, .docx, .xls, .xlsx, .ppt hoặc .pptx)
- Bước 2: Chọn bảng mã để chuyển qua Unicode
- Bước 3: Chờ và lưu tệp. Khi chọn nhiều tệp, các tệp dùng chung tùy chọn chuyển đổi và được tải xuống trong một tệp ZIP không nén.

## Hướng dẫn chạy trong môi trường developer

```bash
# clone repo
git clone https://github.com/michioxd/tcvn2uni

# cài đặt các deps
pnpm install
# tương tự với các trình quản lý gói khác, khuyên dùng pnpm
# npm
npm install
# yarn
yarn add

# chạy
pnpm run dev
```

## Dependency

- [vietnamese-conversion](https://github.com/duydev/vietnamese-conversion)
- [jszip](https://github.com/Stuk/jszip)

## Giấy phép

MIT License ([Nhấn để xem giấy phép](./LICENSE))

&copy; 2023 nekochoko (a.k.a michioxd)
