#!/usr/bin/env python3
"""메뉴바 템플릿 아이콘 생성 — 易(바꿀 역) 한 글자 (설계 D18, 2026-12-11).

易 는 주역(周易)의 '역'이고 '바뀜'이라는 뜻이다. 앱 이름 DailyChanges 와 같다.
macOS 템플릿 이미지 규칙: 검정 + 알파만 쓴다(다크/라이트 자동 반전).

글꼴: Noto Sans CJK KR Bold (SIL Open Font License 1.1). 그린 그림만 저장소에 넣고 글꼴 파일은 넣지 않는다.
필요: Pillow (`pip install pillow`), 글꼴 설치(아래 FONT_CANDIDATES 중 하나).
실행: python3 tools/make_tray_icon.py → assets/tray.png (18px) · assets/tray@2x.png (36px)

예전 비니 실루엣(D14)은 git 기록에 있다: `git show afd0fc2:tools/make_tray_icon.py`
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

GLYPH = "易"
BOX = 18.0          # 메뉴바 아이콘 칸 (pt)
INK_SIZE = 16.0     # 글자 먹의 폭 · 높이 중 큰 쪽 (pt). 칸 네 변에 1pt 씩 남긴다
SS = 32             # 1pt 를 32px 로 그린 뒤 줄인다

FONT_CANDIDATES = [
    os.path.expanduser("~/Library/Fonts/NotoSansCJKkr-Bold.otf"),
    "/Library/Fonts/NotoSansCJKkr-Bold.otf",
]  # KR 판 otf 만 쓴다. 묶음(ttc)은 첫 글꼴이 JP 판이라 자형이 달라질 수 있다


def find_font():
    for p in FONT_CANDIDATES:
        if os.path.exists(p):
            return p
    sys.exit("글꼴 없음: Noto Sans CJK KR Bold 를 설치하세요 (https://github.com/notofonts/noto-cjk)")


def glyph_mask(font_path):
    """BOX × BOX pt 칸 가운데에 먹 크기 INK_SIZE 로 그린 알파 그림 (SS 배)."""
    n = int(BOX * SS)
    probe = ImageFont.truetype(font_path, 1000)
    l, t, r, b = probe.getbbox(GLYPH)
    size = int(1000 * INK_SIZE * SS / max(r - l, b - t))
    font = ImageFont.truetype(font_path, size)
    l, t, r, b = font.getbbox(GLYPH)
    im = Image.new("L", (n, n), 0)
    ImageDraw.Draw(im).text(((n - (r - l)) / 2 - l, (n - (b - t)) / 2 - t), GLYPH, font=font, fill=255)
    return im


def save_template(mask, px, path):
    alpha = mask.resize((px, px), Image.LANCZOS)
    out = Image.new("RGBA", (px, px), (0, 0, 0, 0))
    out.putalpha(alpha)
    out.save(path, optimize=True)
    print(f"OK: {path} ({px}x{px})")


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    assets = os.path.join(here, "..", "assets")
    mask = glyph_mask(find_font())
    save_template(mask, 18, os.path.join(assets, "tray.png"))
    save_template(mask, 36, os.path.join(assets, "tray@2x.png"))


if __name__ == "__main__":
    main()
