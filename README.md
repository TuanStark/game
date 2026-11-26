# PicklePop! — Game Pickleball & Cầu Lông 3D Trên Trình Duyệt

Tựa game thể thao giải trí 3D phong cách **Cozy Vinyl-Toy** lấy cảm hứng từ **Birdie Bash**, tối ưu chạy mượt trực tiếp trên trình duyệt (PC & Mobile).

## Cách chạy (Dev & Production)

### 1. Chạy phát triển (Frontend + Backend WebSocket)
```bash
npm install
npm run dev:all
```
- Frontend Vite chạy ở `http://localhost:5173` (tự động proxy `/ws` sang Backend `:3001`).

### 2. Chạy Production (1 server phục vụ cả FE lẫn BE)
```bash
npm run build
npm start
```
- Mở `http://localhost:3001` (có thể deploy thẳng lên Render, Railway, Fly.io hoặc VPS).
- Nếu tách riêng FE lên Vercel/Cloudflare Pages và BE lên Railway/Render, chỉ cần đặt biến môi trường `VITE_WS_URL=wss://your-server-domain/ws` khi build FE.

## Điều khiển

### Bàn phím (PC)
- **Di chuyển:** `←` `↑` `↓` `→` (giữ hướng khi đánh để ngắm góc sân)
- **Lob / Clear (Bổng sâu):** `A` hoặc `Z` (Giao bóng sâu)
- **Soft / Dink (Bỏ nhỏ):** `S` hoặc `X` (Giao bóng ngắn)
- **Hard / Drive / Smash:** `D` hoặc `C`
- **Nhảy (Jump Smash / Split Step):** `Space`
- **Bay người cứu bóng (Dive):** `F`
- **Ultimate:** `Q` hoặc `E`
- **Emote nhanh:** `1` – `6` · **Tạm dừng:** `Esc` hoặc `P`

### Điện thoại (Cảm ứng)
- Cần điều khiển ảo bên trái + các nút **Lob / Soft / Hard / Nhảy / Bay / Ult** bên phải (có thể bật/tắt trong *Cài đặt*).

## Cấu trúc source code

```text
src/
├── core/        # EventBus, GameConfig (Pickleball & Badminton), StorageStore
├── data/        # 12 nhân vật, 5 sân đấu, vợt/bóng/vệt/emote, bảng xếp hạng
├── audio/       # SoundEngine (Web Audio API tổng hợp SFX & BGM)
├── engine/      # SceneManager, VenueBuilder, CharacterBuilder, ProjectilePhysics, BotBrain, InputController, MatchController
├── ui/          # HomeOverlay, SetupOverlay, MatchHUD, Modals, AppUI
└── styles/      # tokens.css & app.css
```
