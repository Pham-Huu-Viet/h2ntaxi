# h2ntaxi

## Quản trị bảng giá

### Cấu hình trên Vercel

1. Mở project H2Ntaxi hiện tại, vào **Storage → Create Storage → Blob**, chọn **Private**, rồi kết nối kho với môi trường **Production**. Vercel cung cấp biến kết nối cho ứng dụng. [Tài liệu Vercel Blob](https://vercel.com/docs/vercel-blob/using-blob-sdk)
2. Trong **Settings → Environment Variables**, đặt `ADMIN_USERNAME`, `ADMIN_PASSWORD` và `ADMIN_SESSION_SECRET` cho Production. Tạo giá trị riêng cho `ADMIN_SESSION_SECRET` bằng lệnh `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Nếu đang dùng các biến `NEXT_PUBLIC_ADMIN_*`, chuyển sang tên biến bên trên và thay mật khẩu cũ.
3. Triển khai source lên project Vercel từ GitHub như hiện tại. Mở `/admin`, đăng nhập, chọn nhóm dịch vụ rồi sửa các ô cần thiết và bấm **Lưu thay đổi**. Nhập giá bằng VND, thời gian và số km kèm đơn vị. Dùng nút **VI** hoặc **EN** để chọn ngôn ngữ khi chỉnh nhãn và tiêu đề.

Bảng giá được lưu vào Vercel Blob. Khách mới và khách quay lại trang giá bằng điều hướng hoặc tải lại sẽ nhận bảng giá đã lưu. Mỗi lần sửa giá đều có hiệu lực mà không cần build hay deploy lại. Nếu đã lưu giá trên trình duyệt ở phiên bản trước, bấm **Nạp giá đã lưu trên trình duyệt** trong `/admin`, kiểm tra bản nháp và bấm **Lưu thay đổi** để áp dụng.

### Chạy cục bộ

Sao chép `.env.example` thành `.env.local`, điền ba biến quản trị, rồi chạy `npm run dev` và mở `http://localhost:3000/admin`. Để thử lưu bảng giá cục bộ, dùng kho Blob riêng với `BLOB_READ_WRITE_TOKEN` hoặc kéo biến kết nối Development của kho đó bằng `vercel env pull`.

Bản triển khai hiển thị bảng giá trong `data/` khi chưa kết nối kho Blob hoặc chưa có bảng giá đã lưu. Phiên admin dùng cookie HttpOnly và có hiệu lực 8 giờ.
