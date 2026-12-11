# Kế hoạch: “LUMEN — Mê Cung Hư Không” (game mê cung 3D, website tĩnh)

> **Dành cho Hermes:** thực thi từng task theo kế hoạch này bằng skill `subagent-driven-development` (hoặc tự thực thi tuần tự).

**Mục tiêu:** Xây một game mê cung 3D góc nhìn thứ nhất, chạy hoàn toàn tĩnh (không backend), đồ hoạ đẹp bằng three.js + hậu kỳ bloom, mê cung sinh thủ tục nhiều thuật toán, âm thanh tổng hợp WebAudio (không cần file asset nhị phân), lưu tiến trình bằng localStorage, có PWA chơi offline.

**Kiến trúc:** Vite + JavaScript ES modules + three.js. Mê cung là lưới 2D sinh bằng thuật toán có seed → dựng hình 3D bằng InstancedMesh → va chạm 2D theo ô → camera FPS tự viết (pointer lock) → EffectComposer (bloom + FXAA + OutputPass). Âm thanh và texture đều sinh bằng code (canvas/oscillator) nên repo không có asset nhị phân.

**Tech stack:** Vite 7, three.js (r18x), three/addons (EffectComposer, UnrealBloomPass, OutputPass, FXAAShader), vitest (test logic thuần), vite-plugin-pwa (offline). Không cần framework UI (vanilla DOM + CSS lo phần menu/HUD).

---

## 1. Bối cảnh & nghiên cứu (đã khảo sát trên mạng)

Các dạng game mê cung phổ biến trên web:

| Thể loại                            | Ví dụ tiêu biểu            | Điểm học được                                                                          |
| ----------------------------------- | -------------------------- | -------------------------------------------------------------------------------------- |
| Mê cung 3D góc nhìn thứ ba (lăn bi) | Maze 3D (Coolmath), Astray | Cảm giác không gian + vật lý bi lăn; Astray dùng three.js + Box2D, mê cung mở rộng dần |
| Mê cung 3D “ống” đa diện            | Pipe Maze 3D               | Mê cung thật sự 3 chiều trên mặt hộp/cầu/mặt nón                                       |
| Mê cung nhiều tầng, khoá & chìa     | Randomaze                  | Growing Tree cải tiến, thêm cửa khoá, kiểm tra luôn giải được, không thể kẹt           |
| Mê cung ánh sáng, giải đố nhẹ nhàng | Maze: Path of Light        | Tông tối, ánh sáng dẫn đường, cảm giác thư giãn                                        |
| Mê cung 2D kinh điển                | Mazegenerator.org, Mazely  | So sánh thuật toán sinh (độ dài hành lang, dead-end %)                                 |

Thuật toán sinh mê cung đáng dùng (từ tổng hợp của Jamis Buck, mazegenerator.org, emrezorlu):

| Thuật toán                    | Đặc điểm                                                       | Dùng trong game ở đâu         |
| ----------------------------- | -------------------------------------------------------------- | ----------------------------- |
| Recursive Backtracker         | Hành lang dài, ít ngã cụt, lời giải dài uốn lượn (“river” cao) | Màn đầu — dễ định hướng       |
| Randomized Prim               | Nhiều nhánh ngắn, nhiều ngã cụt, cảm giác “rối”                | Màn giữa — gây lạc hướng      |
| Kruskal                       | Kết cấu đều, ngẫu nhiên đồng nhất                              | Biến thể                      |
| Recursive Division            | Phòng lớn + tường dài, nhiều “đại sảnh”                        | Màn cuối — cảm giác kiến trúc |
| Growing Tree (tham số chọn ô) | Pha trộn backtracker ↔ Prim tuỳ chiến lược chọn                | Sinh màn “hỗn hợp” theo seed  |
| Braiding (mở ngã cụt)         | Tạo vòng lặp, giảm cảm giác đường cụt                          | Tuỳ chọn độ khó               |

Hậu kỳ three.js (từ tài liệu chính thức và các bài tổng hợp): `RenderPass → UnrealBloomPass → FXAA → OutputPass`, `ACESFilmicToneMapping`, ngưỡng bloom ~1.0 để chỉ các bề mặt phát sáng (tinh thể, đèn lồng, cổng thoát) rực lên trong khi tường đá vẫn tối. Triển khai tĩnh: `vite build` → `dist/` → GitHub Pages / Netlify / Cloudflare Pages; bảng xếp hạng tuỳ chọn có thể dùng dịch vụ “leaderboard cho game tĩnh” (vd. Unbase) sau khi ra MVP.

---

## 2. Ý tưởng sáng tạo: “LUMEN — Mê Cung Hư Không”

**Chủ đề:** Di tích đá trôi trong sương mù. Người chơi cầm đèn dầu (ánh sáng có bán kính hữu hạn, bình dầu giảm dần theo thời gian). Nhiệm vụ mỗi màn: nhặt đủ **3 mảnh tinh thể** để mở **cổng thoát**, sau đó tìm cổng mà ra.

**Điểm tạo khác biệt so với các game mê cung thông thường:**

1. **Bình dầu = đồng hồ đếm ngược mềm:** ánh sáng nhỏ dần khi bình dầu cạn → tăng áp lực mà không cần “đồng hồ khô khan”. Nhặt bình dầu nằm rải rác để hồi.
2. **Sương mù động + bụi lơ lửng:** tầm nhìn ngắn biến mê cung thành trải nghiệm trí nhớ không gian (như Astray) nhưng có đèn lồng.
3. **Sinh thủ tục theo seed, nhiều “thuật toán” cho mỗi màn:** cùng một màn chơi có thể tái lập từ seed → chia sẻ seed cho nhau.
4. **Không asset nhị phân:** texture đá gạch sinh bằng canvas + noise; âm thanh bằng WebAudio (drone nền, dế mèn sinh động theo độ sâu, tiếng bước chân, chuông khi nhặt tinh thể).
5. **Bản đồ sương mù (tuỳ chọn bật bằng Tab):** chỉ hiện ô đã đi qua, không phá độ khó.
6. **Chế độ “Hành trình” 8 màn + “Vô tận” theo seed** + thử thách “hàng ngày” (seed = ngày tháng).

**Bảng màu theo màn (theme):** mỗi màn đổi bảng màu sương/đèn/tường: Lam đá cổ → Xanh rêu → Tím huyền → Đỏ son → Vàng hổ phách → Trắng băng → Đen huyền bí → “Hư không” (final).

---

## 3. Cấu trúc dự án & file dự kiến

```
me-cung-3d/
├── index.html                  # shell: canvas, HUD, menu overlay
├── package.json
├── vite.config.js              # base './', PWA plugin, build target esnext
├── public/
│   └── icons/                  # icon PNG/SVG sinh bằng script (không asset ngoài)
├── src/
│   ├── main.js                 # bootstrap, loop chính, chuyển scene/menu
│   ├── config.js               # hằng số gameplay, theme màn chơi, settings mặc định
│   ├── core/
│   │   ├── rng.js              # mulberry32 + seedToInt
│   │   ├── events.js           # event bus nhỏ
│   │   └── storage.js          # localStorage an toàn (try/catch), schema phiên bản
│   ├── maze/
│   │   ├── grid.js             # Grid: cells, walls, neighbors, toWallMap()
│   │   ├── generators.js       # backtracker, prim, kruskal, recursive division, growing tree
│   │   ├── braid.js            # mở ngã cụt (tham số)
│   │   ├── solve.js            # BFS đường đi, khoảng cách, chọn vị trí chìa/cổng
│   │   └── decorate.js         # đặt đèn, cột, phòng nhỏ, hốc tường (dữ liệu 2D)
│   ├── render/
│   │   ├── renderer.js         # WebGLRenderer, composer, resize, quality preset
│   │   ├── scene.js            # dựng level: floor, walls (InstancedMesh), trần sương
│   │   ├── materials.js        # texture đá sinh canvas, material đá/ẩm ướt
│   │   ├── props.js            # đèn lồng, tinh thể, cổng thoát, bình dầu
│   │   ├── particles.js        # bụi lơ lửng + đom đóm (Points shader đơn giản)
│   │   └── postfx.js           # bloom, FXAA, vignette tuỳ chỉnh
│   ├── player/
│   │   ├── controller.js       # pointer lock, WASD, chạy, head-bob
│   │   ├── collision.js        # va chạm vòng tròn vs tường ô, trượt theo tường
│   │   └── touch.js            # joystick ảo cho mobile
│   ├── audio/
│   │   ├── audio.js            # AudioContext, bus, mute
│   │   ├── ambient.js          # drone sinh bằng oscillator + filter
│   │   └── sfx.js              # bước chân, chuông, cổng mở
│   ├── game/
│   │   ├── game.js             # trạng thái màn: tinh thể, dầu, cổng, thắng/thua
│   │   ├── levels.js           # cấu hình 8 màn + endless
│   │   └── hud.js              # DOM HUD: dầu, tinh thể, màn, gợi ý
│   └── ui/
│       ├── menu.js             # màn hình chính, settings, chọn màn
│       └── styles.css
├── tests/
│   ├── grid.test.js
│   ├── generators.test.js      # mọi mê cung: liên thông, không vòng (perfect), kích thước
│   ├── solve.test.js
│   └── collision.test.js
└── .github/workflows/deploy.yml # (tuỳ chọn) deploy GitHub Pages
```

---

## 4. Thiết kế kỹ thuật chi tiết

### 4.1 Sinh mê cung (thuần logic, TDD được)

- `Grid(cols, rows)` lưu tường 4 hướng mỗi ô (`N/E/S/W`), và mảng ô.
- API sinh: `generate(algorithm, grid, rng, options)` → `Grid`.
- Mọi thuật toán phải trả về **perfect maze** (liên thông, không vòng) trừ khi `braid > 0`.
- `braid(grid, rng, probability)` mở một số ngã cụt để tạo vòng lặp.
- `solve(grid, start, end)` BFS → đường đi + trường khoảng cách.
- Bố trí màn: cổng ở ô xa nhất (max distance), tinh thể rải ở 3 ô ngẫu nhiên có khoảng cách ≥ 60% bán kính, bình dầu ở các ngã cụt.
- Seed: `seedToInt("lumen-2026-12-09")` → `mulberry32`.

### 4.2 Dựng hình 3D

- Ô kích thước `CELL = 3.2` m. Tường cao 3.2–4.2 m ngẫu nhiên theo ô (cột trụ cao hơn ở giao điểm).
- Tường = `InstancedMesh` (BoxGeometry đơn vị + matrix scale) → 1 draw call cho toàn bộ tường.
- Sàn = mặt phẳng lớn có texture đá lát; trần = “mái sương” (mặt phẳng tối, không cần chi tiết).
- Ánh sáng: `HemisphereLight` yếu (nền xanh đêm) + `PointLight` gắn đèn lồng (đi theo người chơi) + vài `PointLight` tĩnh ở tinh thể/cổng (giới hạn ≤ 6 đèn thật, còn lại giả bằng sprite phát sáng).
- Texture đá: vẽ canvas 256×256 (nhiễu value-noise + vết nứt + grain), dùng làm map + roughnessMap; `repeat` theo scale.
- Sương: `scene.fog = new THREE.FogExp2(color, density)` theo theme màn.

### 4.3 Hậu kỳ & chất lượng

- Composer: `RenderPass → UnrealBloomPass(strength 0.35–0.6, radius 0.4, threshold ~1.0) → ShaderPass(vignette+grain) → FXAA → OutputPass`.
- `renderer.toneMapping = ACESFilmicToneMapping`, `outputColorSpace = SRGBColorSpace`.
- Quality preset: Low (no bloom, DPR 1), Medium (bloom, DPR ≤1.5), High (bloom + particles + DPR ≤2).
- Vật phát sáng dùng `emissiveIntensity` đủ cao hoặc màu HDR (`multiplyScalar(3)`, `toneMapped:false`) để vượt ngưỡng bloom.

### 4.4 Người chơi & va chạm

- Pointer lock; WASD/di chuyển, Shift chạy (tốn dầu hơn).
- Va chạm: người chơi là hình tròn bán kính 0.35 m trên mặt phẳng XZ; với từng ô kề, chặn theo tường bằng AABB mở rộng theo hướng di chuyển (axis-separated: thử X rồi Z để trượt).
- Head-bob nhẹ + nghiêng khi đi; tắt được trong cài đặt (chống say chuyển động).
- Mobile: joystick trái di chuyển, vùng phải kéo để xoay camera.

### 4.5 Gameplay

- Mỗi màn: 3 tinh thể → cổng sáng lên → tìm cổng ra. Bình dầu: 100 giây, chạy nhanh tốn gấp 2.5 lần; dầu cạn → ánh sáng còn ~1.5 m (vẫn thấy đường, nhưng rất khó) chứ không “chết ngay” (thân thiện).
- Thống kê cuối màn: thời gian, số bước, % bản đồ khám phá → điểm sao (1–3).
- Lưu: `localStorage['lumen-save-v1'] = { unlockedLevel, stars: {}, bestTimes: {}, settings: {...} }`.

### 4.6 Âm thanh sinh (không asset)

- Drone nền: 2 oscillator (sine/tam giác) lệch tần số + lowpass filter, gain thay đổi theo độ sâu mê cung.
- Bước chân: noise burst ngắn qua bandpass + envelope.
- Nhặt tinh thể: chuông 3 nốt (oscillator + delay).
- Cổng mở: sweep tần số thấp → cao.
- Tất cả qua master gain; mute trong settings.

---

## 5. Kế hoạch thi công theo task (mỗi task 2–5 phút tập trung)

### Giai đoạn A — Khung dự án

**Task A1: Khởi tạo project**

- Chạy: `npm create vite@latest me-cung-3d -- --template vanilla`
- `cd me-cung-3d && npm i three && npm i -D vitest vite-plugin-pwa`
- Sửa `vite.config.js`: `base: './'`, `server.open: true`.
- Kiểm chứng: `npm run dev` mở trang trắng mặc định.

**Task A2: Cấu hình test & cấu trúc thư mục**

- Tạo `src/core`, `src/maze`, `src/render`, `src/player`, `src/audio`, `src/game`, `src/ui`, `tests`.
- `package.json`: `"test": "vitest run"`.
- Kiểm chứng: `npm test` chạy (0 test) không lỗi.

**Task A3: `rng.js` + test**

```js
export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function seedToInt(str) {
  let h = 2166136261;
  for (const c of str) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
```

- Test: cùng seed → cùng dãy; khác seed → khác dãy; giá trị trong [0,1).
- Kiểm chứng: `npx vitest run tests/rng.test.js`.

**Task A4: `storage.js`**

- `loadSave()`, `saveGame()`, `defaultSave()` với try/catch và schema version.

### Giai đoạn B — Lõi mê cung (TDD)

**Task B1: `Grid` + test**

```js
export class Grid {
  constructor(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this.cells = [];
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) this.cells.push({ x, y, links: new Set() });
  }
  at(x, y) {
    return x < 0 || y < 0 || x >= this.cols || y >= this.rows
      ? null
      : this.cells[y * this.cols + x];
  }
  link(a, b) {
    a.links.add(b);
    b.links.add(a);
  }
  neighbors(c) {
    return [
      this.at(c.x, c.y - 1),
      this.at(c.x + 1, c.y),
      this.at(c.x, c.y + 1),
      this.at(c.x - 1, c.y),
    ].filter(Boolean);
  }
  hasWall(c, dir) {
    /* dir 'N','E','S','W' → true nếu ô kề không được link */
  }
}
```

- Test: link 2 ô → `hasWall` sai ở hướng tương ứng cả hai phía; biên ngoài luôn có tường.

**Task B2: `recursiveBacktracker(grid, rng)` + test**

- Thuật toán: stack DFS, chọn hàng xóm chưa thăm ngẫu nhiên, link, push; cạn thì pop.
- Test tính chất: mọi ô được thăm; số cạnh = cols*rows − 1 (perfect); liên thông bằng BFS.

**Task B3: `prim(grid, rng)` + test** — frontier set, chọn ngẫu nhiên, nối vào vùng đã có.

**Task B4: `kruskal(grid, rng)` + test** — danh sách cạnh xáo trộn + union-find.

**Task B5: `recursiveDivision(grid, rng)` + test** — bắt đầu mở toàn bộ, chia đệ quy, chừa lỗ ngẫu nhiên.

**Task B6: `growingTree(grid, rng, strategy)` + test** — danh sách ô hoạt động, strategy `'newest' | 'random' | 'oldest' | 'mix'`.

**Task B7: `braid(grid, rng, p)` + test** — duyệt ngã cụt, với xác suất p mở thêm một tường sang ô kề.

**Task B8: `solve.js` + test** — BFS: `path(grid, a, b)`, `distances(grid, a)`; test trên mê cung nhỏ biết trước.

**Task B9: `decorate.js`** — trả về dữ liệu trang trí 2D (đèn ở ngã ba, cột ở giao điểm, “hốc” 1 ô) — test: không đè lên ô tinh thể/cổng.

### Giai đoạn C — Hiển thị 3D

**Task C1: `renderer.js`** — khởi tạo `WebGLRenderer({antialias:true})`, camera FPS (fov 70, near 0.1, far 60), resize handler, quality preset, `setAnimationLoop`.

- Kiểm chứng thủ công: khung cảnh test có hộp quay.

**Task C2: `materials.js`** — sinh texture đá bằng canvas:

```js
function stoneTexture(size = 256, rng) {
  /* vẽ nền xám đậm + nhiễu value + vệt nứt */
}
```

- Kiểm chứng thủ công: render 1 mặt phẳng texture đá.

**Task C3: `scene.js`** — dựng tường InstancedMesh từ `grid.hasWall`, sàn, trần sương; fog theo theme; trả về `{ scene, wallInstances, dispose() }`.

- Kiểm chứng: màn 15×15 render được, FPS ≥ 60 trên máy dev.

**Task C4: `props.js`** — đèn lồng (mesh + PointLight gắn player), tinh thể (octahedron emissive + xoay), cổng thoát (vòng torus + shader pulse đơn giản), bình dầu.

- Kiểm chứng: tinh thể “bloom” đúng khi bật composer.

**Task C5: `postfx.js`** — composer bloom + vignette + FXAA + OutputPass; API `setQuality(level)`.

- Kiểm chứng: so sánh ảnh Low vs High, bloom chỉ ăn vào vật phát sáng.

**Task C6: `particles.js`** — `THREE.Points` bụi (200–400 hạt) trôi chậm; đom đóm phát sáng nhấp nháy.

- Kiểm chứng: tắt/bật được theo quality.

### Giai đoạn D — Người chơi

**Task D1: `controller.js`** — pointer lock, WASD, chuột xoay (pitch clamp ±85°), head-bob.

- Kiểm chứng thủ công: đi vòng trong màn test.

**Task D2: `collision.js` + test** — `resolveMove(pos, delta, radius, grid, cellSize)`:

- Với mỗi trục X/Z: di chuyển, nếu hình tròn chạm tường ô kề → đẩy về sát tường.
- Test: đi thẳng vào tường bị chặn; đi sát tường trượt được; không xuyên góc.

**Task D3: `touch.js`** — joystick ảo trái, vùng kéo phải; ẩn joystick khi pointer lock khả dụng.

### Giai đoạn E — Âm thanh

**Task E1: `audio.js`** — AudioContext lazy (khởi tạo sau click đầu tiên), master gain, mute.
**Task E2: `ambient.js`** — drone 2 oscillator + filter, điều chỉnh theo độ sâu.
**Task E3: `sfx.js`** — footsteps, pickup, gate, oil.

### Giai đoạn F — Gameplay & UI

**Task F1: `levels.js`** — 8 màn:

```js
export const LEVELS = [
  { cols: 15, rows: 15, algo: 'backtracker', braid: 0.0, theme: 'da-co', oil: 120, crystals: 3 },
  { cols: 17, rows: 17, algo: 'prim', braid: 0.1, theme: 'reuc', oil: 115, crystals: 3 },
  // ... tăng dần; màn 8: 33×33, division, braid 0.2
];
```

**Task F2: `game.js`** — state machine: `idle → playing → won → lost`; đếm dầu, tinh thể, mở cổng, va cổng → thắng.
**Task F3: `hud.js`** — DOM: thanh dầu, 3 icon tinh thể, tên màn, nút tạm dừng; CSS kính mờ.
**Task F4: `menu.js`** — màn hình chính (Play / Chọn màn / Cài đặt / Credit), settings (âm lượng, độ nhạy, chất lượng đồ hoạ, tắt head-bob), chọn màn đã mở.
**Task F5: `main.js`** — nối tất cả: menu → load màn → loop → thắng → lưu → màn tiếp.

- Kiểm chứng: chơi xong màn 1, reload vẫn giữ mở khoá.

### Giai đoạn G — Đánh bóng & phát hành

**Task G1: `vite.config.js` PWA** — `VitePWA({ registerType:'autoUpdate', manifest:{ name:'Lumen', theme_color:'#0b0e14', icons } })`.
**Task G2: `npm run build && npm run preview`** — kiểm tra `dist/` chạy offline (DevTools → Offline) sau lần tải đầu.
**Task G3: Workflow GitHub Pages** (`.github/workflows/deploy.yml`, `base: './'` để chạy được cả ở subpath).
**Task G4: README** — hướng dẫn chơi, seed, ảnh chụp.

---

## 6. Kiểm thử & tiêu chí nghiệm thu

- `npm test`: tất cả test xanh, đặc biệt các test tính chất mê cung (liên thông, perfect, kích thước) chạy trên ≥ 50 seed ngẫu nhiên cho mỗi thuật toán.
- `npm run build` không warning đáng kể; bundle chính + three < ~1.3 MB (gốc) / ~400 KB gzip.
- Hiệu năng: 60 FPS ở preset Medium trên máy dev; draw calls < 80 cho màn 25×25 (`renderer.info.render.calls`).
- Thủ công: hoàn thành màn 1 → 3; thử mobile (DevTools device mode) với joystick; thử dầu cạn; thử reload giữ save; thử offline.
- Đồ hoạ: bloom chỉ tác động tinh thể/cổng/đèn; không “cháy trắng” toàn màn hình.

---

## 7. Rủi ro & giảm thiểu

| Rủi ro                                               | Giảm thiểu                                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Bloom + nhiều đèn làm tụt FPS máy yếu                | Quality preset Low (tắt bloom, giảm DPR), giới hạn đèn thật ≤ 6, dùng InstancedMesh   |
| Pointer lock không có trên mobile                    | Joystick ảo + vùng xoay camera; phát hiện `matchMedia('(pointer: coarse)')`           |
| Say chuyển động (head-bob, FOV)                      | Toggle tắt head-bob, slider FOV, tắt rung màn hình                                    |
| Không có asset âm thanh/ảnh                          | Toàn bộ texture bằng canvas, âm thanh WebAudio; icon SVG tự vẽ                        |
| Mê cung sinh ra “không công bằng” (chìa quá xa cổng) | `solve.js` kiểm tra khoảng cách tối thiểu giữa các mục tiêu; regenerate nếu không đạt |
| Lưu trữ bị chặn (private mode)                       | `storage.js` fallback bộ nhớ trong phiên, không văng lỗi                              |

---

## 8. Mở rộng sau MVP

- Bảng xếp hạng tĩnh (Unbase hoặc Supabase free tier) cho chế độ thử thách hàng ngày.
- Seed sharing + “mã màn” (chia sẻ màn tự tạo).
- Chế độ 2 người “đua tìm cổng” cùng seed.
- Bộ sưu tập “di vật” mở khoá skin đèn lồng.
