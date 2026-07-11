#!/usr/bin/env python3
"""메뉴바 템플릿 아이콘 생성 — 비니(문어 소시지) 실루엣.

macOS 템플릿 이미지 규칙: 검정 + 알파만 사용(다크/라이트 자동 반전).
소시지 돔 몸통 + 아래 다리 4갈래 + 눈 2개(구멍). 6배 슈퍼샘플링.
"""
import os, struct, zlib

SS = 6


def alpha_at(x, y):
    """18px 좌표계 — 비니 실루엣."""
    # 몸통: 캡슐 (x 4..14, 위 반원 중심 (9,7) r5, 몸통 사각 y 7..12.5)
    body = False
    if 4.0 <= x <= 14.0 and 7.0 <= y <= 12.5:
        body = True
    elif (x - 9.0) ** 2 + (y - 7.0) ** 2 <= 5.0 ** 2 and y <= 7.0:
        body = True
    # 다리 4갈래: 몸통 아래 y 12.5..16, 폭 1.7의 프롱
    if not body and 12.5 <= y <= 16.0:
        for cx in (5.2, 7.7, 10.3, 12.8):
            if abs(x - cx) <= 0.85:
                body = True
                break
    if not body:
        return 0
    # 눈 구멍 2개
    for ex in (6.9, 11.1):
        if (x - ex) ** 2 + (y - 7.2) ** 2 <= 1.15 ** 2:
            return 0
    return 1


def make_png(size, path):
    scale = size / 18.0
    rows = []
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            hits = 0
            for sy in range(SS):
                for sx in range(SS):
                    px = (x + (sx + 0.5) / SS) / scale
                    py = (y + (sy + 0.5) / SS) / scale
                    hits += alpha_at(px, py)
            row += bytes([0, 0, 0, round(255 * hits / (SS * SS))])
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
make_png(18, os.path.join(assets, "tray.png"))
make_png(36, os.path.join(assets, "tray@2x.png"))
