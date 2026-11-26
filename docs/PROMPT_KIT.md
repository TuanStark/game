# PicklePop! — Master AI Prompt Kit

Bộ prompt chuẩn hóa từ GDD giúp tạo tài sản đồ họa, mô hình 3D, âm thanh và mã nguồn Unity C# đồng nhất phong cách.

---

## 1. Prompt Tạo Hình Ảnh & Concept 2D (Midjourney v6 / Leonardo.ai / Flux)

**Style Anchor dùng chung (giữ cố định ở cuối prompt):**
> `Brawl Stars and Animal Crossing 3D art style, cute chibi proportions, soft cel-shading, vibrant pastel and neon colors, clean studio lighting, Blender Cycles 3D render, smooth textures, family-friendly, high detail, 8k`

### A. Character Turnaround Sheets (A-Pose trên nền trắng để dựng 3D)
- **Bo:**
  `Full body A-pose character turnaround sheet of a cute 10-year-old boy wearing a bright yellow t-shirt, blue denim shorts, backward baseball cap, white sneakers, big cheerful smile, holding a simple blue pickleball paddle in right hand. Front view, isolated on pure solid white background, Brawl Stars and Animal Crossing 3D art style, cute chibi proportions, soft cel-shading, vibrant pastel colors, Blender Cycles 3D render, smooth textures --ar 1:1`
- **Mochi:**
  `Full body A-pose character turnaround sheet of a chubby cute orange tabby cat anthropomorphized standing on two legs, wearing a pink sweatband on head, cute pastel cyan sporty tank top, oversized white sneakers, big expressive eyes. Front view, isolated on pure solid white background, Brawl Stars and Animal Crossing 3D art style, cute chibi proportions, soft cel-shading, vibrant pastel colors, Blender Cycles 3D render, smooth textures --ar 1:1`
- **Bác Gấu Barnaby:**
  `Full body A-pose character turnaround sheet of a big friendly round brown bear anthropomorphized, wearing a retro blue-and-white striped tank top and red headband, gentle happy face, muscular yet chubby cartoon body. Front view, isolated on pure solid white background, Brawl Stars and Animal Crossing 3D art style, cute chibi proportions, soft cel-shading, vibrant pastel colors, Blender Cycles 3D render, smooth textures --ar 1:1`
- **Pip:**
  `Full body A-pose character turnaround sheet of a cute small round white and mint-green robot, glowing LED screen face showing happy digital eyes (^^), floating cute hands, stubby legs, futuristic toy aesthetic. Front view, isolated on pure solid white background, Brawl Stars and Animal Crossing 3D art style, cute chibi proportions, soft cel-shading, vibrant pastel colors, Blender Cycles 3D render, smooth textures --ar 1:1`

### B. Vợt & Vật Phẩm (Game Icons & Props)
- **Vợt Chảo Rán:**
  `3D game icon of a funny stylized cast-iron frying pan used as a pickleball paddle, cute cartoon proportions, slight metallic sheen, handle wrapped in red grip tape, isolated on solid white background, Brawl Stars 3D asset style, soft studio lighting, vibrant colors --ar 1:1`
- **Vợt Thú Bông Mèo:**
  `3D game icon of a cute pastel pink pickleball paddle shaped like a fluffy cat paw with soft white toe beans, glossy plastic and rubber texture, isolated on solid white background, Brawl Stars 3D asset style, soft studio lighting, vibrant colors --ar 1:1`
- **Hộp Quà Gacha (Pickle Capsule):**
  `3D game icon of a colorful gashapon toy capsule shaped like a giant yellow perforated pickleball with a glowing golden ribbon and star lock, glossy plastic material, isolated on solid white background, Brawl Stars 3D asset style, vibrant colors --ar 1:1`

### C. Sân Đấu & Giao Diện
- **Sân Đấu Công Viên:**
  `Mobile game level design concept, top-down 3/4 isometric perspective of a stylized pickleball court in a sunny colorful park, pastel mint-green and sky-blue court floor with crisp white lines, cute white net, surrounded by stylized round trees and benches, bright cheerful daylight, Nintendo Switch game aesthetic, clean view --ar 9:16`
- **Bộ Nút Bấm UI:**
  `Mobile casual game UI kit sheet, glossy rounded buttons in vibrant green, orange, and sky blue, cute cartoon trophy icon, golden coin icon, gem icon, treasure chest icon, bubbly typography style, clean white background, Supercell UI design style --ar 16:9`

---

## 2. Prompt Dựng Mô Hình 3D & Animation (Meshy.ai / Tripo3D / Mixamo)
- **Quy trình:** Ảnh 2D (A-Pose) → Meshy.ai / Tripo3D (Image-to-3D) → Xuất `.fbx` → Adobe Mixamo (Auto-Rig & Animation).
- **Prompt Texture Meshy.ai:**
  `Stylized 3D game character, clean hand-painted diffuse texture, smooth matte plastic and fabric finish, bright vibrant colors, no realistic skin pores, no noise, mobile game ready low-poly PBR texture`
- **Từ khóa Mixamo:**
  - Chờ giao bóng: `Idle Athletic` / `Happy Idle`
  - Chạy đón bóng: `Fast Run` / `Jogging`
  - Đánh thuận tay (Drive): `Tennis Forehand` / `Baseball Swing`
  - Đập bóng (Smash): `Jump Attack` / `Overhead Throw`
  - Ăn mừng: `Victory Jump` / `Cheering`

---

## 3. Prompt Tạo Âm Thanh & Nhạc Nền (Suno AI / ElevenLabs SFX)
- **Nhạc nền Sảnh chính (Suno AI - Instrumental):**
  `Upbeat cheerful lo-fi pop, bouncy funky bassline, marimba and cute synth melodies, sunny weekend sports vibe, casual mobile game lobby music, Nintendo Switch aesthetic, energetic yet relaxing, 118 BPM, loopable`
- **Tiếng vợt chạm bóng (ElevenLabs SFX):**
  `Crisp hollow plastic ball hit by a wooden paddle, sharp percussive pop sound, clean sports game sound effect, dry acoustic, no echo`
- **Tiếng Smash:**
  `Powerful arcade sports smash hit, crisp plastic pop combined with a deep cartoon bass boom and wind whoosh, mobile game SFX`
- **Tiếng mở hộp quà Gacha:**
  `Magical cheerful chime fanfare, sparkling bell glissando, cute mobile game reward unlock sound effect`

---

## 4. Mega-Prompt Lập Trình Unity C# (Khi port sang Unity URP)
> "Bạn là một Senior Unity Developer chuyên về game Mobile Casual 3D (phong cách Brawl Stars). Tôi đang phát triển một game Pickleball màn hình dọc (Portrait) trên Unity URP. Viết code C# sạch, tối ưu mobile, có `[SerializeField]` dễ tinh chỉnh trong Inspector và hướng dẫn gắn Script / Collider / Rigidbody."

4 Script cốt lõi theo lộ trình:
1. `PickleballController.cs` (Quỹ đạo parabol, nảy bóng, lưới, TargetIndicator)
2. `SwipeInputHandler.cs` (Vuốt Drive / Dink / Lob / Smash + hỗ trợ chuột)
3. `PlayerMovementController.cs` (Auto-Assist + Virtual Joystick + khóa qua lưới)
4. `GameMatchManager.cs` (1v1 chạm 7 điểm, Out, Double-Bounce Rule)

