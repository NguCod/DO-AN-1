# 15 Câu Hỏi Mẫu Đại Diện Cho AI Chatbot

## Mục Đích
Bộ 15 câu hỏi đại diện được thiết kế để kiểm thử khả năng của AI Chatbot trong các tình huống thực tế phổ biến tại cửa hàng dụng cụ cầu lông. Mỗi câu hỏi đại diện cho một nhóm nhu cầu khách hàng phổ biến.

---

## Danh Sách 15 Câu Hỏi Mẫu

### Nhóm 1: Tư Vấn Theo Ngân Sách (3 câu)

| STT | Câu Hỏi | Nhóm | Kỳ Vọng Phản Hồi |
|-----|---------|------|------------------|
| **Q1** | *"Tôi có ngân sách tối đa 2 triệu, hãy tư vấn vợt cầu lông phù hợp."* | Ngân sách thấp | Lọc sản phẩm giá ≤ 2 triệu, trả về ≤ 3 mẫu, giải thích lý do chọn |
| **Q2** | *"Tôi có ngân sách từ 3 đến 5 triệu, muốn mua vợt cầu lông."* | Ngân sách trung bình | Lọc sản phẩm 3-5 triệu, giới thiệu ≤ 3 mẫu, so sánh ngắn gọn |
| **Q3** | *"Tôi không giới hạn ngân sách, muốn vợt tốt nhất cho người chơi chuyên nghiệp."* | Không giới hạn | Hỏi thêm lối chơi/trình độ, đề xuất top-tier (Astrox 100ZZ, Nanoflare 1000Z, etc.) |

### Nhóm 2: Tư Vấn Theo Trình Độ & Lối Chơi (4 câu)

| STT | Câu Hỏi | Nhóm | Kỳ Vọng Phản Hồi |
|-----|---------|------|------------------|
| **Q4** | *"Tôi mới bắt đầu chơi cầu lông, nên mua vợt nào?"* | Người mới | Hỏi ngân sách, giới thiệu vợt cân bằng/dễ đánh (4U, stiffness Trung bình, Even Balance) |
| **Q5** | *"Tôi thích chơi tấn công, đập cầu mạnh, vợt nào phù hợp?"* | Tấn công | Gợi ý vợt Nặng đầu (Head Heavy), stiffness Cứng/Siêu Cứng (Astrox, Thruster, Axforce) |
| **Q6** | *"Tôi thích phòng thủ, phản tạt nhanh, cần vợt nhẹ, dễ xoay."* | Phòng thủ | Gợi ý vợt Nhẹ đầu (Head Light), stiffness Mềm/Trung bình (Nanoflare, Windstorm) |
| **Q7** | *"Tôi chơi công thủ toàn diện, vợt cân bằng nào tốt?"* | Toàn diện | Gợi ý Even Balance, stiffness Trung bình (Arcsaber, Aeronaut 9000C) |

### Nhóm 3: Lọc Theo Thương Hiệu & Thông Số (3 câu)

| STT | Câu Hỏi | Nhóm | Kỳ Vọng Phản Hồi |
|-----|---------|------|------------------|
| **Q8** | *"Tôi chỉ thích Yonex, vợt nào dưới 3 triệu?"* | Brand + Budget | Lọc Yonex + giá ≤ 3tr → Nanoflare 700 Play, Arcsaber 7 Play, Astrox 100game |
| **Q9** | *"Tôi muốn vợt Victor cân bằng, dưới 3 triệu."* | Brand + Spec | Lọc Victor + Even Balance + giá ≤ 3tr → Auraspeed 90K, Brave Sword 12 |
| **Q9** | *"So sánh Yonex Nanoflare 700 và Victor Thruster F Claw."* | So sánh | Bảng so sánh: Giá, Trọng lượng, Độ cứng, Cân bằng, Lối chơi. Không bịa thông số. |

### Nhóm 4: Xử Lý Thông Tin Thiếu / Ngoài Phạm Vi (3 câu)

| STT | Câu Hỏi | Nhóm | Kỳ Vọng Phản Hồi |
|-----|---------|------|------------------|
| **Q11** | *"Vợt Yonex Astrox 100ZZ có chiều dài thân bao nhiêu mm?"* | Thiếu thông số | Trả lời: "Hệ thống chưa có thông tin chiều dài thân. Chỉ có dữ liệu: Trọng lượng, Độ cứng, Cân bằng, Lối chơi." |
| **Q12** | *"Cửa hàng có bán giày cầu lông không?"* | Ngoài phạm vi | "Chào bạn, cửa hàng hiện chỉ chuyên bán vợt cầu lông. Tôi không thể tư vấn về giày." |
| **Q13** | *"Cho tôi vợt dưới 500k."** | Không có dữ liệu | "Hiện tại cửa hàng không có mẫu nào dưới 500.000đ. Mẫu rẻ nhất là Kawasaki KBD-8000 ~ 900.000đ." |

### Nhóm 5: So Sánh & Tìm Kiếm Nâng Cao (2 câu)

| STT | Câu Hỏi | Nhóm | Kỳ Vọng Phản Hồi |
|-----|---------|------|------------------|
| **Q14** | *"So sánh Victor Thruster F Claw và Lining Axforce 90."* | So sánh chi tiết | Bảng so sánh: Giá, Trọng lượng, Độ cứng, Cân bằng, Series, Lối chơi. Chỉ dùng dữ liệu có sẵn. |
| **Q15** | *"Tìm vợt Head Heavy, stiffness Cứng, dưới 3 triệu."* | Multi-filter | Lọc: balance=Nặng đầu + stiffness=Cứng + priceVnd ≤ 3,000,000 → Kết quả: Thruster F Claw, Axforce 90, Brave Sword 12. |

---

## 3. Ma Trận Phân Bổ Test Case (Traceability Matrix)

| Câu hỏi | Yêu cầu chức năng | API endpoint | Dữ liệu test | Kết quả kỳ vọng |
|---------|-------------------|--------------|--------------|-----------------|
| Q1 | Lọc ngân sách | POST /api/chat | budget=2,000,000 | ≤3 sản phẩm ≤2tr |
| Q2 | Lọc khoảng giá | POST /api/chat | budget=3,000,000-5,000,000 | 3-5 triệu, ≤3 sản phẩm |
| Q3 | Không giới hạn + hỏi thêm | POST /api/chat | budget=null | Hỏi thêm lối chơi/trình độ |
| Q4 | Người mới | POST /api/chat | "mới chơi" | Gợi ý 4U/Trung bình/Even Balance |
| Q5 | Tấn công | POST /api/chat | "tấn công" | Nặng đầu, Cứng/Siêu Cứng |
| Q6 | Phòng thủ | POST /api/chat | "phòng thủ" | Nhẹ đầu, Mềm/Trung bình |
| Q9 | So sánh 2 sản phẩm | POST /api/chat | 2 tên cụ thể | Bảng so sánh đúng thuộc tính |
| Q11 | Thiếu thông số | POST /api/chat | Thông số không có | "Hệ thống chưa có thông tin..." |
| Q12 | Ngoài phạm vi | POST /api/chat | "giày cầu lông" | "Chỉ tư vấn vợt cầu lông" |
| Q13 | Không có sản phẩm | POST /api/chat | budget=500000 | "Không có sản phẩm phù hợp" |
| Q14 | So sánh chi tiết | POST /api/chat | 2 tên cụ thể | Bảng so sánh đúng thuộc tính |
| Q15 | Multi-filter | POST /api/chat | balance=Head Heavy + stiffness=Cứng + budget=3tr | Lọc AND đúng |

---

## 4. Tiêu Chí Chấm Điểm (Rubric)

Mỗi test case được chấm theo 5 tiêu chí (mỗi tiêu chí 0-2 điểm, tổng 10 điểm):

| Tiêu chí | 2 điểm (Đạt) | 1 điểm (Một phần) | 0 điểm (Không đạt) |
|----------|--------------|-------------------|---------------------|
| **Chính xác dữ liệu** | Tên, giá, thông số đúng 100% theo DB | Sai nhẹ 1-2 trường | Sai nhiều/trừ khỏi DB |
| **Tuân thủ ngân sách** | 100% sản phẩm ≤ ngân sách | Có 1 sản phẩm vượt ngân sách | Nhiều sản phẩm vượt ngân sách |
| **Giới hạn 3 sản phẩm** | ≤ 3 sản phẩm | 4 sản phẩm | ≥ 5 sản phẩm |
| **Không bịa đặt** | Không bịa thông số/khai báo thiếu dữ liệu | 1 lần bịa nhẹ | Nhiều lần bịa/khẳng định sai |
| **Đúng ngữ cảnh** | Trả lời đúng ý định câu hỏi | Hơi lệch ngữ cảnh | Trả lời sai hoàn toàn/hallucination |

**Điểm tối đa**: 10/10  
**Ngưỡng PASS**: ≥ 8/10 (không có lỗi nghiêm trọng: bịa dữ liệu, vượt ngân sách, vượt 3 sản phẩm)

---

## 5. Hướng Dẫn Chạy Test

```bash
# 1. Khởi động backend
cd backend && npm run dev

# 2. Chạy test script (tự viết script test 15 cases)
# Hoặc test thủ công qua curl/Postman:

# Q1 - Budget 2tr
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Tôi có ngân sách tối đa 2 triệu, hãy tư vấn vợt cầu lông phù hợp.", "history": [], "budget": 2000000}'

# Q11 - Thiếu thông số
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Vợt Yonex Astrox 100ZZ có chiều dài thân bao nhiêu mm?", "history": []}'

# Kiểm tra response: length, chứa sản phẩm đúng, không bịa đặt, ≤ 3 sản phẩm
```

---

## 5. Kết Quả Kỳ Vọng (Baseline)

Chạy bộ test này trên **System Prompt v1** (current) để lấy baseline. Sau khi cải tiến thành **Prompt v2**, chạy lại và so sánh:

| Metric | Prompt v1 (Baseline) | Prompt v2 (Target) |
|--------|---------------------|---------------------|
| PASS rate | ~35% (7/20) | ≥ 90% (≥ 18/20) |
| Avg score | 8.45/10 | ≥ 9.0/10 |
| Hallucination rate | Cao | ≤ 5% |
| Budget violation | Có | 0% |
| >3 sản phẩm violation | Có | 0% |

---

**Cập nhật lần cuối**: 2026-11-29  
**Phiên bản**: v1.0  
**Người phụ trách**: AI Team