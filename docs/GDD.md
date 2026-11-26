# PicklePop! (Smash & Dink) — Game Design Document (GDD)

## 1. Tổng Quan Dự Án (Project Overview)
- **Tên dự án:** PicklePop! (Smash & Dink)
- **Thể loại:** Casual Sports / Arcade Action (Thể thao giải trí nhịp độ nhanh)
- **Nền tảng mục tiêu:** Web-first (chơi ngay trên trình duyệt Mobile/PC), tối ưu màn hình dọc (Portrait 9:16), sẵn sàng đóng gói Mobile App (Capacitor) hoặc port sang Unity URP.
- **Định hướng hình ảnh (Art Direction):** 3D Stylized / Chibi (tỷ lệ đầu ~1:3.5, tay chân gọn gàng phóng đại nhẹ) kết hợp màu sắc tươi sáng (Pastel pha Neon nhẹ), tham chiếu *Brawl Stars*, *Animal Crossing*, *Mario Tennis Aces*.
- **Đối tượng người chơi:** Mọi độ tuổi (E - Everyone). Dễ tiếp cận với trẻ em và người lớn tuổi, có chiều sâu chiến thuật cho người chơi cạnh tranh.

---

## 2. Vòng Lặp Cốt Lõi & Cơ Chế Gameplay (Core Loop & Mechanics)
Triết lý thiết kế: **"Easy to learn, hard to master"**.

### Cơ chế điều khiển (Hybrid Control)
- **Di chuyển (Auto-Assist Movement):** Nhân vật tự động di chuyển về phía điểm rơi dự kiến khi đối phương đánh sang. Người chơi có thể giữ & kéo ở nửa dưới màn hình (Virtual Joystick ẩn) hoặc dùng `W/A/S/D` / phím mũi tên để ép lưới (vùng Kitchen) hoặc lùi sâu phòng thủ.
- **Đánh bóng (Swipe & Release + Timing):**
  - **Dink (Bỏ nhỏ):** Vuốt nhẹ và ngắn về phía trước (`1`). Bóng cầu vồng thấp, rơi sát lưới trong vùng Kitchen.
  - **Drive (Đánh thẳng):** Vuốt thẳng nhanh lên trên (`2`). Bóng bay căng, thấp sát mép lưới.
  - **Lob (Lốp bóng):** Vuốt cong chữ U hoặc chậm dài lên cao (`3`). Bóng bổng sâu về cuối sân.
  - **Smash (Đập bóng):** Chạm/vuốt mạnh xuống khi có chỉ báo `"!"` (`Space`). Bóng lao xuống sân đối phương tốc độ cực đại.
- **Vòng tròn Timing:** Thu nhỏ dưới chân nhân vật khi bóng tới gần. Đánh trúng **Perfect Timing** (vàng/xanh lá) bóng bay cắm, tốc độ tối đa, tích năng lượng Ultimate gấp đôi.

### Luật chơi biến tấu (Arcade Rules)
- **Luật 2 Lần Nảy (Double-Bounce Rule):** 2 lượt chạm bóng đầu tiên mỗi pha (giao bóng & trả giao bóng) bắt buộc phải để bóng nảy 1 lần mới được đánh. Hệ thống tự động bật khiên khóa Volley ở 2 lượt đầu để người mới không phạm luật.
- **Vùng Kitchen (Non-Volley Zone):** Khu vực 2.13m sát lưới. Khi đứng trong Kitchen, nhân vật tự động chờ bóng nảy hoặc đánh Dink, tránh Smash phạm luật.
- **Chạm 7 điểm thắng:** Nhịp độ trận đấu 1.5–2.5 phút.
- **Game Juice:** Góc nhìn Dynamic Top-Down 3/4, Hit-Stop 0.08s + Screen Shake khi Smash/Ultimate, Target Ring hiển thị điểm rơi, tiếng `"Póc!"` đanh đặc trưng của Pickleball.

---

## 3. Dàn 6 Nhân Vật Khởi Đầu (Launch Roster)

| Nhân vật | Hình mẫu | Chỉ số (P / Spd / Ctrl / Spin) | Nội tại (Passive) | Kỹ năng đặc biệt (Ultimate) |
| :--- | :--- | :--- | :--- | :--- |
| **Bo** (Cậu Bé Năng Động) | Cân bằng | 3 / 3 / 4 / 3 | **Học Nhanh:** +15% tốc độ tích nộ khi đánh Perfect. | **Super Rally:** 2 lượt đánh tiếp theo tự động Perfect & +25% tốc độ bóng. |
| **Mochi** (Mèo Mướp Nhanh Nhẹn) | Tốc độ | 2 / 5 / 3 / 4 | **Bước Chân Mèo:** Đổi hướng tức thời không mất đà. | **Shadow Dash:** Biến thành vệt khói hồng lướt tới bóng & tung cú Dink cực hiểm. |
| **Bác Gấu Barnaby** | Sức mạnh | 5 / 2 / 3 / 2 | **Bức Tường Vững Chãi:** Miễn nhiễm đẩy lùi khi đỡ Smash. | **Meteor Smash:** Đập thiên thạch đẩy lùi đối thủ 1.5m về cuối sân. |
| **Pip** (Robot Biểu Cảm) | Kỹ thuật | 2 / 3 / 4 / 5 | **Tính Toán Quỹ Đạo:** Hiện đường bay dự kiến của bóng đối thủ. | **Glitch Ball:** Bóng tách làm 2 quả (1 thật, 1 ảo nhiễu sóng) khi qua lưới. |
| **Bà Nội Rose** | Chiến thuật | 3 / 2 / 5 / 4 | **Kinh Nghiệm Dày Dạn:** Các cú Dink luôn rơi cực sát mép lưới. | **Tea Time:** Lốp bóng tách trà tạo làn khói thơm làm chậm đối thủ 3 giây. |
| **Sunny** (Cún Corgi Siêu Quậy) | Áp sát lưới | 4 / 4 / 2 / 2 | **Săn Bóng:** +20% tốc độ di chuyển ở nửa sân trên gần lưới. | **Rocket Volley:** Lao lên lưới tung cú Volley tên lửa siêu tốc. |

### Nâng cấp nhân vật (Level 1 – 10)
- Tối đa **+15% chỉ số** ở cấp 10 để giữ công bằng (kỹ năng điều khiển vẫn quyết định thắng thua).
- **Cấp 3:** Mở khóa Biểu cảm (Emote) nhân vật.
- **Cấp 6:** Mở khóa Tư thế ăn mừng (Victory Pose).
- **Cấp 10:** Mở khóa Trang phục Vàng (Mastery Skin).

---

## 4. Phụ Kiện, Kinh Tế & Chế Độ Chơi

### Vợt Pickleball (Functional Gear — Perk nhẹ)
- **Vợt Gỗ Cổ Điển** (Thường): +5% độ rộng vùng Perfect Timing.
- **Vợt Carbon Pro** (Hiếm): +5% tốc độ bóng cú Drive.
- **Vợt Chảo Rán** (Sử Thi): +8% lực đập Smash, hiệu ứng âm thanh `"Keng!"`.
- **Vợt Thú Bông Mèo** (Sử Thi): +8% độ xoáy cú Dink, tiếng `"Meow!"`.
- **Vợt Bàn Phím Cơ** (Huyền Thoại): Giảm 10% yêu cầu hồi thanh Ultimate, tiếng clicky RGB.

### Thẩm mỹ & Gacha
- **Bóng:** Tiêu chuẩn có lỗ, Dưa hấu, Donut phủ cốm, Quả cầu Disco, Bóng len.
- **Vệt bóng:** Cầu vồng, Lửa xanh, Hoa anh đào, Sét điện, Bọt xà phòng.
- **Phụ kiện:** Kính râm, Vương miện, Đôi cánh thiên thần, Balo quả dứa.
- **Máy Gacha Hộp Quà Pickle:** Có **Pity System** (bảo hiểm Sử Thi+ mỗi 5 lượt) và **Chống trùng lặp** (tự quy đổi thành Mảnh Thiết Kế để chế tạo trực tiếp món đồ yêu thích).
- **Pickle Pass (Mùa 1: Kỳ Nghỉ Bãi Biển):** Nhiệm vụ ngày + 10 mốc thưởng.

### Sân đấu & Chế độ chơi
- **4 Sân đấu:** Công Viên Nắng Ấm, Bãi Biển, Sân Thượng Thành Phố Đêm, Sân Trong Rừng.
- **4 Chế độ:** 1v1 Đấu Đơn, 2v2 Đánh Đôi, Bóng Khổng Lồ (Weekend Mini-Game), Sân Băng Trơn Trượt (Weekend Mini-Game).

---

## 5. Checklist Prototype Sprint 1 (Đã hoàn thiện trên bản Web)
- [x] `DEV-01`: Sân đấu chuẩn tỷ lệ, lưới, vùng Kitchen, quỹ đạo parabol & Target Ring.
- [x] `DEV-02`: Di chuyển bán tự động (Auto-Assist + Joystick/WASD).
- [x] `DEV-03`: Nhận diện vuốt Drive / Dink / Lob / Smash + nút chạm nhanh.
- [x] `DEV-04`: Vòng tròn Timing Perfect.
- [x] `DEV-05`: Luật 2 lần nảy & khóa Volley trong Kitchen.
- [x] `DEV-06`: Bot AI đối thủ & đồng đội 2v2 chạm 7 điểm.

