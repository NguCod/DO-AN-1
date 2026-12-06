# BÁO CÁO TÀI KHOẢN KIỂM THỬ VÀ PHÂN QUYỀN (TEST ACCOUNTS & PERMISSIONS REPORT)
**Dự án:** AceBadminton — Rebuild Frontend  
**Nhánh Git:** `feat/frontend-rebuild`  
**Ngày khởi tạo:** 04/12/2026  
**Thư mục chứa script khởi tạo:** `backend/provision-test-accounts.js`

> ⚠️ **LƯU Ý BẢO MẬT:** Các tài khoản bên dưới chỉ dùng cho môi trường phát triển (Development / QA Local). **KHÔNG** sử dụng trên môi trường Production thực tế.

---

## 1. DANH SÁCH TÀI KHOẢN KIỂM THỬ (TEST CREDENTIALS)

| Vai trò (Role) | Email / Username | Mật khẩu (Password) | ID Người dùng (DB ID) | Trạng thái |
|---|---|---|---|---|
| **Quản trị viên (Admin)** | `admin.test@acebadminton.local` | `AceAdmin@2026!` | `20` | Đã xác minh hoạt động |
| **Khách hàng (Customer)** | `customer.test@acebadminton.local` | `AceCustomer@2026!` | `21` | Đã xác minh hoạt động |

---

## 2. LƯU ĐỒ VÀ CƠ CHẾ XÁC THỰC (AUTHENTICATION ARCHITECTURE)

Ứng dụng AceBadminton hỗ trợ 2 luồng xác thực độc lập:

1. **Khách hàng (Customer Authentication):**
   - **Endpoint:** `POST /api/auth/login`
   - **Payload:** `{ "email": "customer.test@acebadminton.local", "password": "..." }`
   - **Token JWT:** Lưu tại `localStorage.getItem('token')`.
   - **Quyền hạn:** Mua hàng, xem lịch sử đơn hàng, cập nhật giỏ hàng. Bị **từ chối (HTTP 403)** nếu truy cập các API quản trị `/api/admin/*`.

2. **Quản trị viên (Admin Authentication):**
   - **Endpoint:** `POST /api/admin/login`
   - **Payload:** `{ "username": "admin.test@acebadminton.local", "password": "..." }`
   - **Token JWT:** Lưu tại `localStorage.getItem('adminToken')`.
   - **Quyền hạn:** Toàn quyền quản trị hệ thống (`role: "admin"`). Được phép truy cập các API `/api/admin/products`, `/api/admin/brands`, `/api/admin/users`, `/api/admin/stats`.

---

## 3. KẾT QUẢ XÁC MINH PHÂN QUYỀN VÀ TRUY CẬP (ACCESS CONTROL VERIFICATION)

Đã thực thi kịch bản kiểm thử bảo mật tự động `backend/_verify-endpoints.cjs`:

```
ADMIN LOGIN status: 200 role: admin username: admin.test@acebadminton.local
CUSTOMER LOGIN status: 200 role: customer userId: 21 email: customer.test@acebadminton.local
ADD CART status: 200 itemId: 19 qty: 1
PATCH CART status: 200 new qty: 3 (expected 3)
CUSTOMER -> /admin/products status: 403 (expected 403)
ADMIN -> /admin/products status: 200 (expected 200)
```

### Kết quả chi tiết:
- **Đăng nhập Admin:** Thành công với HTTP 200, JWT Token được cấp với `role: "admin"`.
- **Đăng nhập Customer:** Thành công với HTTP 200, JWT Token được cấp với `role: "customer"`.
- **Chặn truy cập trái phép:** Khi sử dụng Token của Khách hàng (`customer.test`) để gọi API Admin `/api/admin/products`, hệ thống backend trả về **HTTP 403 Forbidden** đúng như thiết kế bảo mật.
- **Cho phép truy cập hợp lệ:** Khi sử dụng Token của Quản trị viên (`admin.test`) để gọi `/api/admin/products`, hệ thống trả về **HTTP 200 OK** và dữ liệu quản trị.

---

## 4. HƯỚNG DẪN KHỞI TẠO LẠI TÀI KHOẢN (RE-PROVISIONING INSTRUCTIONS)

Nếu cơ sở dữ liệu bị reset hoặc làm sạch, chạy lệnh sau tại thư mục `backend/` để khởi tạo lại 2 tài khoản kiểm thử (script có tính chất **idempotent**, an toàn khi chạy lại nhiều lần mà không tạo trùng bản ghi):

```bash
cd backend
node provision-test-accounts.js
```
