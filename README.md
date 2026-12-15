# NOVA KEY MANAGER

Website quản trị KEY cho ứng dụng iOS. Gồm Next.js, Supabase Auth + PostgreSQL và API xác thực thiết bị.

## Cấu trúc
- `app/` website và API routes
- `components/Dashboard.tsx` giao diện Admin
- `supabase/schema.sql` cấu trúc database + hàm kích hoạt KEY
- `ios/LicenseManager.swift` ví dụ tích hợp Swift

## A. Tạo Supabase
1. Tạo project tại https://supabase.com/dashboard (gói Free).
2. Mở SQL Editor, dán toàn bộ `supabase/schema.sql`, nhấn Run.
3. Vào Project Settings → API. Lưu Project URL, anon/public key và service_role key.
4. Vào Authentication → Users → Add user, tạo user Admin bằng email và mật khẩu.
5. Không bật public sign-up nếu chỉ bạn quản trị. Tạo Admin thủ công từ dashboard.

## B. Chạy website ở máy tính
Yêu cầu Node.js 20.9 trở lên.
1. Giải nén ZIP.
2. Sao chép `.env.example` thành `.env.local`.
3. Điền:
   - `NEXT_PUBLIC_SUPABASE_URL`: Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: anon/public key
   - `SUPABASE_SERVICE_ROLE_KEY`: service_role key (bí mật, tuyệt đối không đưa vào NEXT_PUBLIC)
   - `ADMIN_EMAILS`: email Admin đã tạo, có thể nhiều email phân cách bằng dấu phẩy
4. Chạy:
   ```bash
   npm install
   npm run dev
   ```
5. Mở http://localhost:3000 và đăng nhập bằng tài khoản Admin.

## C. Deploy miễn phí lên Vercel
1. Tạo repository GitHub mới và upload toàn bộ nội dung thư mục này.
2. Đăng nhập https://vercel.com bằng GitHub → Add New → Project → chọn repository.
3. Framework chọn Next.js (thường tự nhận diện).
4. Trong Environment Variables, thêm đủ 4 biến như `.env.example`.
5. Nhấn Deploy. Vercel cấp domain dạng `ten-du-an.vercel.app`.
6. Mở domain và đăng nhập bằng email/mật khẩu Admin Supabase.

Nếu thay đổi biến môi trường sau khi deploy, vào Vercel → Settings → Environment Variables, lưu lại rồi Redeploy.

## D. Cách dùng
- Tạo KEY: chọn thời hạn và ghi chú rồi nhấn Tạo mã KEY.
- KEY đầy đủ chỉ hiện một lần. Sao chép và lưu lại để gửi cho người dùng.
- Danh sách chỉ hiện phần che và 4 ký tự cuối vì database lưu SHA-256 hash, không lưu KEY dạng rõ.
- Thu hồi: nhấn biểu tượng khóa. Mở lại: nhấn lại biểu tượng khóa.
- Xóa: nhấn thùng rác.

Thời hạn bắt đầu tính từ lần kích hoạt đầu tiên, không phải lúc Admin tạo KEY.

## E. Kết nối app iOS sau này
1. Mở `ios/LicenseManager.swift` trong project Xcode (Add Files to project).
2. Thay `YOUR-VERCEL-DOMAIN` bằng domain Vercel thật, ví dụ `nova-key.vercel.app`.
3. Gọi từ app:
   ```swift
   do {
       let result = try await LicenseManager.activate(key: enteredKey)
       print(result.message)
   } catch {
       print("License error: \\(error)")
   }
   ```
4. Chỉ mở tính năng trả phí khi API trả `valid == true`.

## Bảo mật và giới hạn cần biết
- `SUPABASE_SERVICE_ROLE_KEY` chỉ nằm trong biến môi trường server Vercel. Không commit `.env.local`.
- API kích hoạt công khai không yêu cầu đăng nhập; nên bổ sung rate limiting/WAF trước khi phát hành rộng.
- Device ID mẫu được lưu trong Keychain. Đây là định danh cài đặt do app tạo, không phải số serial/UDID của Apple; người dùng có thể làm mất định danh khi xóa Keychain hoặc khôi phục máy. Nếu cần chống chia sẻ/chống giả mạo mạnh hơn, cần thêm App Attest và quy trình reset thiết bị.
- Hàm SQL khóa dòng khi kích hoạt để tránh hai thiết bị đồng thời chiếm cùng một KEY.
- Admin allowlist (`ADMIN_EMAILS`) phải trùng email tài khoản Supabase Auth.
- Free tiers có giới hạn tài nguyên và có thể thay đổi theo nhà cung cấp. Kiểm tra hạn mức hiện tại trước khi phát hành.
