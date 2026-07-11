#!/usr/bin/env python3
"""메뉴바 템플릿 아이콘 생성 — 고양이 두상 실루엣 (마스코트와 일관).

macOS 템플릿 이미지 규칙: 검정 + 알파만 사용(다크/라이트 자동 반전).
외부 라이브러리 없이 PNG를 직접 쓴다. 18px과 36px(@2x)을 생성.
품질: 6배 슈퍼샘플링으로 안티앨리어싱.
"""
import os, struct, zlib

SS = 6  # supersample


def in_tri(px, py, a, b, c):
    def sign(p1, p2, p3):
        return (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1])
    d1, d2, d3 = sign((px, py), a, b), sign((px, py), b, c), sign((px, py), c, a)
    neg = (d1 < 0) or (d2 < 0) or (d3 < 0)
    pos = (d1 > 0) or (d2 > 0) or (d3 > 0)
    return not (neg and pos)


def alpha_at(x, y):
    """18px 좌표계 기준 — 고양이 두상: 머리 원 + 귀 2개 - 눈 2개."""
    # 머리
    hx, hy, hr = 9.0, 11.0, 6.6
    inside = (x - hx) ** 2 + (y - hy) ** 2 <= hr ** 2
    # 귀 (삼각형)
    if not inside:
        inside = in_tri(x, y, (3.0, 8.0), (4.6, 1.6), (8.6, 5.6)) or \
                 in_tri(x, y, (15.0, 8.0), (13.4, 1.6), (9.4, 5.6))
    if not inside:
        return 0
    # 눈 (뚫린 구멍 — 실루엣에 표정을 준다)
    for ex in (6.5, 11.5):
        if (x - ex) ** 2 + (y - 10.6) ** 2 <= 1.25 ** 2:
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
            a = round(255 * hits / (SS * SS))
            row += bytes([0, 0, 0, a])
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
