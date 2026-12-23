# Hellolnwza

หน้าเว็บ Landing Page สไตล์ **Neubrutalism** โทนสีสว่างที่ออกแบบให้มีลูกเล่นตลอดทั้งหน้า ไม่นิ่ง และเล่นได้จริงทุกชิ้น!

## จุดเด่นดีไซน์
- **Neubrutalism Specs**: ขอบดำคม `3px solid #000`, เงาดำทึบเลื่อน `4px 4px 0 #000`, มุมเหลี่ยม `0px`, โทนสีสว่างจัดจ้าน
- **Hero Sticker Board**: สติกเกอร์ที่สามารถลากย้ายเล่นได้จริงบนหน้าแรก พร้อมปุ่มจัดเรียงใหม่
- **Buttons UI V2 (6 สไตล์)**:
  - `LAUNCH` — Tile Sparks Canvas
  - `LET'S COLLABORATE` — Magnetic Ink Goo Canvas
  - `CREATE` — Particle Pixel Dots Canvas
  - `BONK ME!` — ปุ่มปั๊มสติกเกอร์ + พลุกระดาษ
  - `Hold to Charge` — ปุ่มกดค้างชาร์จพลังงาน 0 → 100%
  - `จับให้ได้สิ!` — ปุ่มขี้เล่นหนีเมาส์ (เปิด/ปิดโหมดได้)
- **Delete Animation UI**: กดลบการ์ดความน่าเบื่อแล้วปลิวขยำลงถังขยะขอบดำ พร้อมฝาเปิด-สั่น และกู้คืนได้
- **Pixel Canvas Switch**: สวิตช์พิกเซลพระอาทิตย์แตกตัวประกอบใหม่เป็นพระจันทร์ สลับโหมด `Calm Bright ↔ Hyper Pop`
- **Live 3-Color Palette Switcher**: เปลี่ยนชุดสีทั้งหน้าได้ทันที (`Sunburst Pop`, `Mint Volt`, `Berry Pop`, `Sky Bang`) พร้อมปุ่มเปิด/ปิดสีเน้นที่ 3
- **Live Telemetry**: แสดง FPS แบบเรียลไทม์, ตัวนับจำนวนการเล่น (`plays`), Combo badge และปุ่มเปิด/ปิดเสียงเอฟเฟกต์ (`SFX: ON/OFF`)

## โครงสร้างไฟล์
- `index.html` — โครงสร้างหน้าเว็บ Semantic HTML5
- `styles.css` — ระบบ Design Tokens และสไตล์ Neubrutalism (Vanilla CSS)
- `app.js` — ระบบแอนิเมชัน Canvas 60fps, Web Audio SFX และ Micro-Interactions (Vanilla JS)

## วิธีเปิดใช้งาน
เปิดไฟล์ `index.html` ด้วยเบราว์เซอร์ได้ทันที หรือรันเซิร์ฟเวอร์ในเครื่อง เช่น:

```bash
python3 -m http.server 8000
```

แล้วเปิด `http://localhost:8000`
