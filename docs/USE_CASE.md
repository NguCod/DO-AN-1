# Sơ Đồ Use Case - Badminton AI Shop

## 1. Tổng Quan Hệ Thống

```mermaid
useCaseDiagram
    actor "Khách truy cập" as Guest
    actor "Khách hàng" as Customer
    actor "Quản trị viên" as Admin

    package "Hệ thống Badminton AI Shop" {
        usecase "Xem danh sách sản phẩm" as UC1
        usecase "Tìm kiếm & Lọc sản phẩm" as UC2
        usecase "Xem chi tiết sản phẩm" as UC3
        usecase "Thêm vào giỏ hàng" as UC4
        usecase "Quản lý giỏ hàng" as UC5
        usecase "Đặt hàng (Checkout COD)" as UC6
        usecase "Theo dõi đơn hàng" as UC7
        usecase "Đăng ký tài khoản" as UC8
        usecase "Đăng nhập / Đăng xuất" as UC9
        usecase "Xem lịch sử đơn hàng" as UC10
        usecase "Tư vấn AI Chatbot" as UC11
        usecase "So sánh sản phẩm" as UC12
        usecase "Tìm kiếm theo ngôn ngữ tự nhiên" as UC13
        usecase "Quản trị sản phẩm (CRUD)" as UC14
        usecase "Quản trị thương hiệu" as UC15
        usecase "Quản trị người dùng" as UC16
        usecase "Thống kê & Báo cáo" as UC17
    end

    Guest --> UC1
    Guest --> UC2
    Guest --> UC3
    Guest --> UC11
    Guest --> UC12
    Guest --> UC13
    Guest --> UC8
    Guest --> UC9

    Customer --> UC1
    Customer --> UC2
    Customer --> UC3
    Customer --> UC4
    Customer --> UC5
    Customer --> UC6
    Customer --> UC7
    Customer --> UC10
    Customer --> UC11
    Customer --> UC12
    Customer --> UC13
    Customer --> UC9

    Admin --> UC14
    Admin --> UC15
    Admin --> UC16
    Admin --> UC17
```

---

## 2. Mô Tả Chi Tiết Các Use Case Chính

### UC1: Xem danh sách sản phẩm
- **Actor**: Guest, Customer
- **Mô tả**: Hiển thị danh sách sản phẩm có phân trang, hiển thị ảnh, tên, giá, thương hiệu
- **Luồng chính**: Truy cập trang sản phẩm → Hiển thị danh sách → Phân trang / load more

### UC2: Tìm kiếm & Lọc sản phẩm
- **Actor**: Guest, Customer
- **Mô tả**: Lọc theo thương hiệu, dòng sản phẩm, khoảng giá, tìm kiếm từ khóa
- **Luồng chính**: Chọn bộ lọc / nhập từ khóa → Hiển thị kết quả lọc → Cập nhật URL params

### UC3: Xem chi tiết sản phẩm
- **Actor**: Guest, Customer
- **Mô tả**: Hiển thị full thông tin: ảnh, tên, giá, thương hiệu, series, trọng lượng, độ cứng, cân bằng, lối chơi, mô tả, sản phẩm liên quan
- **Luồng chính**: Click vào sản phẩm → Hiển thị modal/trang chi tiết → Nút "Thêm vào giỏ"

### UC4: Thêm vào giỏ hàng
- **Actor**: Customer
- **Mô tả**: Thêm sản phẩm vào giỏ, chọn số lượng
- **Điều kiện tiên quyết**: Đã đăng nhập
- **Luồng chính**: Click "Thêm vào giỏ" → Gọi API POST /api/cart/items → Cập nhật badge giỏ hàng

### UC5: Quản lý giỏ hàng
- **Actor**: Customer
- **Mô tả**: Xem giỏ, sửa số lượng, xóa sản phẩm, xem tổng tiền
- **Luồng chính**: Vào /cart → Hiển thị danh sách item → Cập nhật số lượng / xóa → Cập nhật tổng tiền real-time

### UC6: Đặt hàng (Checkout COD)
- **Actor**: Customer
- **Mô tả**: Nhập địa chỉ giao hàng, chọn COD, xác nhận đặt hàng
- **Điều kiện**: Đã đăng nhập, giỏ hàng không rỗng, đã nhập địa chỉ
- **Luồng chính**: Vào /checkout → Nhập địa chỉ → Chọn COD → Xác nhận → Gọi API tạo đơn → Xóa giỏ → Chuyển về lịch sử đơn hàng

### UC7: Theo dõi đơn hàng
- **Actor**: Customer
- **Mô tả**: Xem trạng thái đơn hàng: pending/confirmed/shipping/delivered/cancelled

### UC8: Đăng ký tài khoản
- **Actor**: Guest
- **Mô tả**: Nhập email, tên, mật khẩu (>=6 ký tự) → Tạo tài khoản customer

### UC9: Đăng nhập / Đăng xuất
- **Actor**: Guest, Customer, Admin
- **Mô tả**: Email + password → Trả về JWT token (24h) → Lưu localStorage

### UC10: Xem lịch sử đơn hàng
- **Actor**: Customer
- **Mô tả**: Danh sách đơn hàng, trạng thái, tổng tiền, chi tiết items

### UC11: Tư vấn AI Chatbot
- **Actor**: Guest, Customer
- **Mô tả**: Hỏi chatbot về vợt cầu lông → AI trả lời dựa trên dữ liệu CSDL
- **Luồng**: Mở chat → Nhập câu hỏi → Gửi POST /api/chat → Nhận phản hồi → Hiển thị
- **Yêu cầu**: Bám dữ liệu CSDL, từ chối khi thiếu thông tin, giới hạn 3 sản phẩm/lượt

### UC12: So sánh sản phẩm
- **Actor**: Guest, Customer
- **Mô tả**: Yêu cầu so sánh 2+ sản phẩm → AI trả về bảng so sánh: giá, trọng lượng, độ cứng, cân bằng, lối chơi
- **Ràng buộc**: Chỉ so sánh thuộc tính có trong dữ liệu

### UC13: Tìm kiếm theo ngôn ngữ tự nhiên
- **Actor**: Guest, Customer
- **Mô tả**: "Tìm vợt dưới 2 triệu, nhẹ, cho người mới" → Backend parse → Lọc CSDL → Trả kết quả

### UC14: Quản trị sản phẩm (CRUD)
- **Actor**: Admin
- **Chức năng**: Thêm/Sửa/Xóa/Xem sản phẩm, upload ảnh, phân trang, tìm kiếm, lọc

### UC15: Quản trị thương hiệu
- **Actor**: Admin
- **Chức năng**: CRUD brand, slug, thống kê số sản phẩm

### UC13: Quản trị người dùng
- **Actor**: Admin
- **Chức năng**: Xem danh sách user, xóa user, xem role

### UC17: Thống kê & Báo cáo
- **Actor**: Admin
- **Chức năng**: Tổng sản phẩm, thương hiệu, series, top brand, tổng đơn hàng