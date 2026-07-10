#!/usr/bin/env python3
"""메뉴바 템플릿 아이콘 생성 — 엽전(둥근 동전 + 네모 구멍) 모양.

macOS 템플릿 이미지 규칙: 검정 + 알파만 사용(다크/라이트 자동 반전).
외부 라이브러리 없이 PNG를 직접 쓴다. 36x36(@2x용)과 18x18을 함께 생성.
"""
import os, struct, zlib

def make_png(size, path):
    cx = cy = (size - 1) / 2
    r_out = size * 0.46      # 바깥 원 반지름
    r_in = size * 0.34       # 안쪽 원(테두리 두께 결정)
    hole = size * 0.14       # 네모 구멍 절반 크기

    rows = []
    for y in range(size):
        row = bytearray([0])  # 필터 타입 0
        for x in range(size):
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
            in_ring = r_in <= d <= r_out
            in_hole_frame = (abs(x - cx) <= hole and abs(y - cy) <= hole
                             and not (abs(x - cx) <= hole * 0.55 and abs(y - cy) <= hole * 0.55))
            # 안티앨리어싱: 경계 1px 부드럽게
            alpha = 0
            if in_ring:
                edge = min(d - r_in, r_out - d)
                alpha = int(255 * min(1.0, edge + 0.6))
            elif in_hole_frame and d < r_in:
                alpha = 255
            row += bytes([0, 0, 0, max(0, min(255, alpha))])  # RGBA (검정 + 알파)
        rows.append(bytes(row))

    raw = b"".join(rows)
    def chunk(tag, data):
        c = tag + data
        return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c))
    png = (b"\x89PNG\r\n\x1a\n"
           + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
           + chunk(b"IDAT", zlib.compress(raw, 9))
           + chunk(b"IEND", b""))
    with open(path, "wb") as f:
        f.write(png)
    print(f"OK: {path} ({size}x{size})")

here = os.path.dirname(os.path.abspath(__file__))
assets = os.path.join(here, "..", "assets")
os.makedirs(assets, exist_ok=True)
make_png(18, os.path.join(assets, "tray.png"))
make_png(36, os.path.join(assets, "tray@2x.png"))
