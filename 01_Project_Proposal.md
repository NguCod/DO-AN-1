# 01_Project_Proposal.md
# Đề Xuất Đồ Án 1: Chatbot AI Tư Vấn Bán Dụng Cụ Cầu Lông

## 1. Thông Tin Chung
- **Tên đề tài**: Xây dựng Website Bán Dụng Cụ Cầu Lông Tích Hợp AI Chatbot Tư Vấn Khách Hàng
- **Tên nhóm**: Nhóm 10
- **Thành viên**:
  - Leader: Ngô Hữu Quốc
  - Data/Database: Trần Đăng Khải
  - AI Engineer: Nguyễn Đức Tú
  - Backend Developer: Nguyễn Doãn Hùng
  - Frontend Developer: Nguyễn Công Lân
- **Giảng viên hướng dẫn**: Nguyễn Văn Cường
- **Ngày bắt đầu**: 02/11/2026
- **Ngày kết thúc dự kiến**: 11/02/2027

---

## 2. Mô Tả Đề Tài

### 2.1. Vấn Đề Cần Giải Quyết
Khách hàng mua dụng cụ cầu lông (vợt, giày, quần áo, phụ kiện) thường gặp khó khăn:
- Không biết chọn vợt phù hợp với trình độ, lối chơi, ngân sách
- Thiếu thông tin kỹ thuật chuẩn xác (độ cứng, điểm cân bằng, trọng lượng)
- Khó so sánh các mẫu vợt khác nhau
- Cần tư vấn nhanh chóng, chính xác 24/7 mà không cần nhân viên trực tuyến

### 2.2. Giải Pháp Đề Xuất
Xây dựng website thương mại điện tử bán dụng cụ cầu lông tích hợp **AI Chatbot** tư vấn tự động:
- **Frontend**: React + TypeScript + Vite + Tailwind CSS
- **Backend**: Node.js + Express + Prisma ORM
- **Database**: SQLite (dev) / PostgreSQL (prod) với Prisma migrations
- **AI Chatbot**: Gọi OpenAI API qua Backend, System Prompt v1/v2, Context từ CSDL
- **Bảo mật**: API Key chỉ ở Backend, JWT auth, Rate limiting, bcrypt password hash

---

## 3. Phạm Vi Dự Án (Scope)

### 3.1. Trong Phạm Vi (In Scope)
| Chức năng | Mô tả |
|-----------|-------|
| Danh mục sản phẩm | Lọc theo brand, series, giá, tìm kiếm tên |
| Chi tiết sản phẩm | Hình ảnh, thông số kỹ thuật, giá, tồn kho |
| Giỏ hàng & Đặt hàng | Thêm/xóa/sửa số lượng, checkout COD |
| Tài khoản khách hàng | Đăng ký, đăng nhập, lịch sử đơn hàng |
| AI Chatbot | Tư vấn vợt theo ngân sách, lối chơi, trình độ; So sánh sản phẩm; Từ chối khi thiếu dữ liệu |
| Quản trị (Admin) | CRUD sản phẩm, brand, user; Thống kê |
| Bảo mật | JWT auth, bcrypt, rate limiting, API key chỉ ở backend |

### 3.2. Ngoài Phạm Vi (Out of Scope)
- Thanh toán online thật (chỉ COD demo)
- Vận chuyển, tracking đơn hàng thật
- RAG/vector database (tuần 7 nếu có thời gian)
- Huấn luyện model riêng (chỉ dùng OpenAI API)
- App mobile (chỉ web responsive)

---

## 4. Phân Công Công Việc (Role Assignment)

| Vai trò | Thành viên | Trách nhiệm chính |
|---------|------------|-------------------|
| **Leader/Integrator** | [SV1] | Quản lý tiến độ, merge code, tổng hợp báo cáo, phối hợp nhóm |
| **Data/Database** | [SV2] | Thiết kế ERD, schema.sql, seed data, data_dictionary.xlsx, migration |
| **AI Engineer** | [SV3] | System prompt v1/v2, prompt tuning, test case 30+ câu, fallback logic |
| **Backend Developer** | [SV4] | API REST, Prisma schema, auth, chat endpoint, admin CRUD, rate limit |
| **Frontend Developer** | [SV5] | React components, chat UI, product pages, cart/checkout, admin UI |

---

## 5. Kế Hoạch 10 Tuần (Timeline)

| Tuần | Mốc | Sản phẩm bàn giao |
|------|-----|-------------------|
| 1 | Mốc 1 | `01_Project_Proposal.md`, Use Case, 15 câu hỏi mẫu |
| 2 | Mốc 2 | `02_Data/`, ERD, `schema.sql`, `data_dictionary.xlsx` |
| 3 | Mốc 3 | Chatbot prototype, `system_prompt_v1.md`, 20 test cases |
| 4 | Mốc 4 | Backend kết nối CSDL, data flow diagram, API contract, video demo |
| 5 | MVP | Ứng dụng MVP, Git repo, README |
| 6 | Test | 30+ test cases, `system_prompt_v2.md`, báo cáo test |
| 7 | Mở rộng | RAG hoặc tối ưu SQL, báo cáo so sánh |
| 7 | Bảo mật | Security checklist, cost estimation, rate limit test |
| 8 | Deploy | Docker/Cloud, regression test, video demo |
| 10 | Demo & Bảo vệ | Git tag, slide, video demo, báo cáo cuối |

---

## 6. Công Nghệ & Công Cụ (Tech Stack)

| Layer | Công nghệ | Lý do chọn |
|-------|-----------|------------|
| Frontend | React 19 + TypeScript + Vite + Tailwind + Zustand | Hiện đại, type-safe, dev nhanh |
| Backend | Node.js + Express + Prisma ORM | Type-safe, type-safe DB access |
| Database | SQLite (dev) / PostgreSQL (prod) | Dev nhẹ, prod chuẩn production |
| AI | OpenAI API (GPT-4o-mini) | Chi phí thấp, nhanh, Structured Output |
| Auth | JWT + bcrypt (10 rounds) | Chuẩn, bảo mật |
| Deploy | Docker + Docker Compose | Tái lập môi trường dễ dàng |

---

## 7. Rủi Ro & Giảm Thiểu

| Rủi ro | Mức độ | Hành động giảm thiểu |
|--------|--------|---------------------|
| API Key bị lộ | Cao | Chỉ lưu trong `.env` backend, không commit, rotate key định kỳ |
| Hallucination AI | Cao | System prompt v2 cấm suy diễn, fallback rule-based, test 30+ cases |
| Dữ liệu sản phẩm thiếu | Trung bình | Seed 193+ sản phẩm từ file Excel thực tế |
| Hết quota OpenAI | Thấp | Fallback rule-based, cache response, monitor usage |
| Không deploy được | Thấp | Docker Compose, hướng dẫn README chi tiết |

---

## 8. Tiêu Chí Thành Công (Success Criteria)

| Tiêu chí | Đạt chuẩn | Vượt trội |
|----------|-----------|-----------|
| Chatbot đúng dữ liệu | ≥ 85% test case PASS | ≥ 95% |
| Tỷ lệ từ chối đúng khi thiếu dữ liệu | ≥ 90% | 100% |
| API response time | < 500ms (chat) | < 200ms |
| Build/Deploy | 0 lỗi | 0 warning |
| Test coverage | ≥ 30 test cases | ≥ 40 cases |
| Bảo mật | 0 critical vulnerability | 0 high/medium |

---

## 9. Phân Bổ Ngân Sách (Ước Tính)

| hạng mục | Chi phí ước tính |
|----------|------------------|
| OpenAI API (1000 req/test) | ~$10-20 |
| Domain + Hosting (1 tháng) | $5-10 |
| Khác (domain, SSL) | $5 |
| **Tổng** | **~$20-35** |

---

## 10. Cam Kết Nhóm

Chúng em cam kết:
1. Hoàn thành đúng hạn 10 tuần theo kế hoạch
2. Mỗi tuần có commit ý nghĩa, commit message rõ ràng
3. Code review lẫn nhau trước khi merge
4. Viết test cho mọi tính năng mới
5. Document rõ ràng, README hướng dẫn cài đặt đầy đủ
6. Sẵn sàng trình bày, bảo vệ sản phẩm tuần 10

---

**Ngày lập**: [Ngày tháng năm]  
**Chữ ký nhóm**: [Chữ ký các thành viên]  
**Ý kiến giảng viên**: [Duyệt / Yêu cầu chỉnh sửa]