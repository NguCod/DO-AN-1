# BÁO CÁO KIỂM THỬ GIÓI DIỆN VÀ SỬA LỖI UI (VISUAL QA & BUGFIX REPORT)
**Dự án:** AceBadminton — Rebuild Frontend  
**Nhánh Git:** `feat/frontend-rebuild`  
**Thời gian thực hiện:** 04/12/2026  
**Môi trường:** Localhost (Frontend: http://localhost:5173, Backend: http://localhost:3000)

---

## 1. TỔNG QUAN KIỂM THỬ TỰ ĐỘNG BẰNG PLAYWRIGHT

| Tiêu chí | Kết quả | Ghi chú |
|---|---|---|
| **Tổng số trang/thành phần kiểm thử** | 13 viewports/phiên | Trang chủ, Sản phẩm, Chi tiết, Giỏ hàng, AI Chatbot, Đăng nhập, Đăng ký, Admin Dashboard, Reponsive |
| **Lỗi Console (Console Errors)** | **0** | Không có lỗi JavaScript runtime |
| **Lỗi trang (Unhandled Page Errors)** | **0** | Không có ngoại lệ unhandled |
| **Yêu cầu thất bại (Failed Requests)** | **0** | Tất cả yêu cầu HTTP API & tài nguyên tĩnh thành công |
| **Độ bao phủ Viewport** | 1440px, 768px, 390px | Kiểm thử trên Desktop, Tablet, và Mobile (iPhone 12/13/14) |
| **Thư mục lưu ảnh chụp** | `PROJECT-AUDIT/FRONTEND-REBUILD/screenshots/visual-qa-final/` | 13 tệp PNG hình ảnh thực tế |

---

## 2. DANH SÁCH DEFECTS & NGUYÊN NHÂN RỄ (ROOT CAUSE) & CÁCH KHẮC PHỤC

### Defect 1: Xung đột dấu tiếng Việt trên Tiêu đề Hero (Hero Heading Diacritic Collision)
- **Mô tả:** Chữ hoa tiếng Việt ("VỢT CẦU LÔNG CHÍNH HÃNG TƯ VẤN AI MIỄN PHÍ") bị đè dấu (các dấu Ơ, Ầ, Ỗ, Á, ẪN, Ễ, Í va chạm vào các dòng chữ phía trên) ở một số kích thước màn hình.
- **Mức độ:** Cao (Visual Layout Defect).
- **Nguyên nhân gốc:** Thuộc tính CSS `leading-[1.02]` quá chật hẹp đối với phông chữ chữ hoa tiếng Việt có dấu thanh trên.
- **Cách khắc phục:** 
  - Đổi `leading-[1.02]` thành `leading-[1.22]` trong `frontend/src/components/product/Home.tsx`.
  - Thay thế font size cố định bằng fluid clamp: `text-[clamp(2.6rem,6vw,4.5rem)]`.
- **Tệp đã chỉnh sửa:** `frontend/src/components/product/Home.tsx`.
- **Xác nhận:** Đã kiểm tra ở 1440px, 768px, 390px — dấu tiếng Việt hiển thị rõ ràng, không va chạm.

### Defect 2: Slider/Carousel Trang chủ bị đóng băng (Static Hero Slider)
- **Mô tả:** Banner sản phẩm nổi bật ở Hero section chỉ hiển thị slide đầu tiên, các nút chuyển slide (`ChevronLeft`/`ChevronRight`) và chấm tròn chỉ số không hoạt động; không có tự động chuyển slide hoặc thao tác vuốt cảm ứng (touch swipe).
- **Mức độ:** Trung bình (Interactive UI Defect).
- **Nguyên nhân gốc:** Mã nguồn `Home.tsx` ban đầu sử dụng vòng lặp tĩnh với chỉ số cứng `i === 0`, không lưu trữ state `activeSlide` hay gắn sự kiện click/touch.
- **Cách khắc phục:**
  - Bổ sung `activeSlide`, `sliderPaused`, `touchStartX` state và `useEffect` tự động chuyển slide (chu kỳ 4 giây, tạm dừng khi rê chuột/hover).
  - Gắn sự kiện `onClick` cho nút Chuyển slide trước/sau và các chấm tròn chỉ số slide.
  - Hỗ trợ thao tác vuốt ngón tay (touch swipe) trên thiết bị di động.
- **Tệp đã chỉnh sửa:** `frontend/src/components/product/Home.tsx`.
- **Xác nhận:** Đã kiểm tra trong Playwright với 2 trạng thái slide khác nhau (`04-slider-state-1.png`, `05-slider-state-2.png`).

### Defect 3: Nhãn sản phẩm (Product Badges) khó đọc do độ tương phản thấp
- **Mô tả:** Các nhãn "Bán chạy", "Mới", "Top rated", "Phổ biến" trên thẻ sản phẩm sử dụng nền bán trong suốt (ví dụ `bg-clay-500/20 text-clay-400`), khó nhìn thấy khi đè lên nền tối hoặc ảnh sản phẩm.
- **Mức độ:** Trung bình (Contrast/Accessibility Defect).
- **Nguyên nhân gốc:** Cấu hình `badgeStyles` trong `lib/design.ts` dùng độ đục 20% và chữ nhạt.
- **Cách khắc phục:** 
  - Cập nhật `badgeStyles` trong `frontend/src/lib/design.ts` thành nền đặc (solid fill), độ tương phản cao đạt chuẩn WCAG AA:
    - `bestSeller`: `bg-clay-500 text-white border-clay-400`
    - `new`: `bg-sky-500 text-white border-sky-400`
    - `topRated`: `bg-amber-400 text-midnight-950 border-amber-300`
    - `popular`: `bg-purple-500 text-white border-purple-400`
    - `default`: `bg-zinc-700 text-zinc-100 border-zinc-500`
- **Tệp đã chỉnh sửa:** `frontend/src/lib/design.ts`.
- **Xác nhận:** Ảnh `03-product-badges-desktop.png` xác nhận các badge đọc rõ nét trên thẻ sản phẩm.

### Defect 4: Hình ảnh bị hỏng/lỗi 404 trên các sản phẩm thiếu URL ảnh (Missing Image Fallback)
- **Mô tả:** 127/193 sản phẩm trong cơ sở dữ liệu không có `imageUrl` hoặc dùng URL cdn bên ngoài không kết nối được, dẫn đến biểu tượng ảnh hỏng của trình duyệt.
- **Mức độ:** Trung bình (Asset Loading Defect).
- **Nguyên nhân gốc:** Đường dẫn `/placeholder.jpg` không tồn tại trong thư mục `frontend/public/`, và các thẻ `<img>` thiếu bộ xử lý sự kiện `onError`.
- **Cách khắc phục:**
  - Tạo tệp SVG thương hiệu chuẩn `frontend/public/placeholder.svg` (biểu tượng quả cầu AceBadminton) và `category-vot.svg` (biểu tượng vợt).
  - Thay thế mọi tham chiếu `/placeholder.jpg` thành `/placeholder.svg`.
  - Thêm thuộc tính `onError={e => ((e.target as HTMLImageElement).src = '/placeholder.svg')}` cho các thành phần `ProductCard`, `ProductDetail`, và `Home`.
- **Tệp đã chỉnh sửa/tạo mới:** 
  - `frontend/public/placeholder.svg` (Tạo mới)
  - `frontend/public/category-vot.svg` (Tạo mới)
  - `frontend/src/components/product/ProductCard.tsx`
  - `frontend/src/components/product/ProductDetail.tsx`
  - `frontend/src/components/product/Products.tsx`
  - `frontend/src/components/product/Home.tsx`
- **Xác nhận:** Không còn biểu tượng ảnh hỏng trên bất kỳ trang nào.

### Defect 5: Cập nhật số lượng giỏ hàng bị chậm/không nhất quán (Cart Quantity State Issue)
- **Mô tả:** Khi tăng/giảm số lượng sản phẩm trong giỏ hàng (`CartView.tsx` / `CartContext.tsx`), ứng dụng phải tải lại toàn bộ giỏ hàng từ máy chủ thay vì cập nhật tức thì.
- **Mức độ:** Thấp (UX Delay Defect).
- **Nguyên nhân gốc:** Backend thiếu API `PATCH /api/cart/items/:itemId`.
- **Cách khắc phục:**
  - Thêm endpoint `PATCH /api/cart/items/:itemId` trong `backend/src/index.ts`.
  - Thêm hàm `updateCartItemQuantity` trong `frontend/src/services/api.ts`.
  - Cập nhật `CartContext.tsx` và `CartView.tsx` sử dụng endpoint PATCH để cập nhật số lượng mượt mà.
- **Tệp đã chỉnh sửa:** `backend/src/index.ts`, `frontend/src/services/api.ts`, `frontend/src/context/CartContext.tsx`, `frontend/src/components/product/CartView.tsx`.
- **Xác nhận:** Endpoint kiểm thử tự động trả về HTTP 200 và cập nhật số lượng giỏ hàng thành công.

### Defect 6: Đếm bộ lọc sản phẩm bị sai trên trang Danh sách sản phẩm (`Products.tsx`)
- **Mô tả:** Badge đếm số lượng bộ lọc đang kích hoạt đếm cả giá trị mặc định `maxPrice = 5,000,000`, hiển thị số 1 ngay cả khi người dùng chưa chọn bộ lọc nào. Ngoài ra, nhấn nút mức giá nhanh (ví dụ "Dưới 2tr") bị lỗi do cập nhật hai lần `searchParams` trong cùng một closure.
- **Mức độ:** Thấp (Filter Logic Defect).
- **Cách khắc phục:**
  - Tính toán `activeFilterCount` chính xác (chỉ đếm `maxPrice` khi nhỏ hơn 5.000.000).
  - Tối ưu nút mức giá nhanh thành một lần gọi `setSearchParams` duy nhất với đối tượng `URLSearchParams` mới.
- **Tệp đã chỉnh sửa:** `frontend/src/components/product/Products.tsx`.
- **Xác nhận:** Đã kiểm tra logic lọc trên trang sản phẩm.

---

## 3. KẾT QUẢ XÁC NHẬN CHUỖI GIAO DIỆN VÀ RESPONSIVE

- **Desktop (1440px):**
  - Header sticky với khung tìm kiếm, giỏ hàng, menu người dùng căn chỉnh chuẩn xác.
  - Slogan Hero cân đối, phông chữ `Be Vietnam Pro` sắc nét, không lệch dòng.
  - Các ô Bento thống kê, danh mục nổi bật và danh sách 8 sản phẩm hiển thị lưới 4 cột mượt mà.
- **Tablet (768px):**
  - Grid sản phẩm tự động chuyển sang 2 cột.
  - Nút ẩn/hiện bộ lọc (Filter drawer) hoạt động tốt trên `Products.tsx`.
- **Mobile (390px):**
  - Header thu gọn thành Hamburger Menu, không gây vỡ giao diện.
  - Nút AI Chatbot nổi ở góc dưới bên phải không che lấp nội dung chính.

---

## 4. KẾT QUẢ BIÊN DỊCH BẢN PRODUCTION (PRODUCTION BUILD RESULTS)

Lệnh thực thi: `cd frontend && npm run build` (Bao gồm `tsc -b` và `vite build`).

```
> frontend@0.0.0 build
> tsc -b && vite build

vite v8.3.5 building client environment for production...
transforming...
✓ 2093 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                             1.26 kB │ gzip:  0.66 kB
dist/assets/index-Dl0dZYfe.css             59.14 kB │ gzip: 10.03 kB
dist/assets/rolldown-runtime-WkwZ5CU-.js    0.59 kB │ gzip:  0.36 kB
dist/assets/router-DC5jhRqA.js             38.25 kB │ gzip: 13.74 kB
dist/assets/index-Bf46NQnq.js             147.22 kB │ gzip: 29.86 kB
dist/assets/react-7ymdeugI.js             233.29 kB │ gzip: 73.94 kB

✓ built in 3.88s
```
**Kết quả:** Biên dịch hoàn tất thành công 100%, 0 lỗi TypeScript, 0 lỗi Vite.

---

## 5. CÁC HẠN CHẾ CÒN LẠI (KNOWN LIMITATIONS)

1. **Dữ liệu danh mục sản phẩm (Category Data):**
   - Cơ sở dữ liệu SQLite hiện tại lưu 193 sản phẩm đều thuộc loại vợt cầu lông (các dòng `series` như Astrox, Nanoflare, Duora...). Không có dữ liệu sản phẩm "Quả cầu lông" trong DB. Do đó các liên kết danh mục lọc theo từ khóa chỉ hiển thị danh sách vợt.
2. **Font chữ Google Fonts trên môi trường Offline:**
   - Phông `Be Vietnam Pro` được tải qua Google Fonts CDN. Nếu môi trường không có kết nối Internet, trình duyệt sẽ tự động fallback về phông `Inter` / `system-ui` đã cấu hình sẵn trong `tailwind.config.ts`.
