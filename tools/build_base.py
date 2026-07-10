#!/usr/bin/env python3
"""content/hexagrams.base.json 생성 (1회성 프로비넌스 도구).

소스:
- ~/coreink-64changes/content/base64gua.json  : num, name_ko, name_hanja, lines(아래→위)
- ~/coreink-64changes/content/hexagrams/*.json: 괘사·효사 한문 원문 + 음독, trigram_desc
- Wilhelm-Baynes 데이터셋 CSV (adamblvck/iching-wilhelm-dataset, MIT):
  영문 괘명(symbolic 필드) + binary 교차 검증

주의: 이 스크립트는 로컬 참조 저장소가 있어야 돌아간다. 결과물(hexagrams.base.json)은
저장소에 커밋되므로 일반 사용자는 실행할 필요 없음.
"""
import csv, glob, json, os, re, sys

HOME = os.path.expanduser("~")
COREINK = os.path.join(HOME, "coreink-64changes", "content")
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "content", "hexagrams.base.json")
WILHELM_CSV = sys.argv[1] if len(sys.argv) > 1 else None

# Wilhelm-Baynes 표준 영문 괘명 (Princeton/Bollingen 1950 — 명칭은 사실상 통용 표기)
# 데이터셋 symbolic 필드와 프로그램적으로 대조해 오타를 걸러낸다.
WILHELM_NAMES = {
    1: "The Creative", 2: "The Receptive", 3: "Difficulty at the Beginning",
    4: "Youthful Folly", 5: "Waiting", 6: "Conflict", 7: "The Army",
    8: "Holding Together", 9: "The Taming Power of the Small", 10: "Treading",
    11: "Peace", 12: "Standstill", 13: "Fellowship with Men",
    14: "Possession in Great Measure", 15: "Modesty", 16: "Enthusiasm",
    17: "Following", 18: "Work on What Has Been Spoiled", 19: "Approach",
    20: "Contemplation", 21: "Biting Through", 22: "Grace", 23: "Splitting Apart",
    24: "Return", 25: "Innocence", 26: "The Taming Power of the Great",
    27: "The Corners of the Mouth", 28: "Preponderance of the Great",
    29: "The Abysmal", 30: "The Clinging", 31: "Influence", 32: "Duration",
    33: "Retreat", 34: "The Power of the Great", 35: "Progress",
    36: "Darkening of the Light", 37: "The Family", 38: "Opposition",
    39: "Obstruction", 40: "Deliverance", 41: "Decrease", 42: "Increase",
    43: "Breakthrough", 44: "Coming to Meet", 45: "Gathering Together",
    46: "Pushing Upward", 47: "Oppression", 48: "The Well", 49: "Revolution",
    50: "The Cauldron", 51: "The Arousing", 52: "Keeping Still",
    53: "Development", 54: "The Marrying Maiden", 55: "Abundance",
    56: "The Wanderer", 57: "The Gentle", 58: "The Joyous", 59: "Dispersion",
    60: "Limitation", 61: "Inner Truth", 62: "Preponderance of the Small",
    63: "After Completion", 64: "Before Completion",
}

def load_wilhelm(path):
    """CSV(헤더 없음, 세미콜론)에서 num → (binary, 전체 텍스트, unicode_char) 추출.

    binary 열은 '위→아래' 방향에 앞자리 0이 잘린 정수형 표기(예: #24 지뢰복 = "1").
    괘명 검증은 괘사(judgment) 텍스트에 Wilhelm 괘명이 대문자로 등장하는 관례를 이용.
    """
    out = {}
    with open(path, newline="") as f:
        for row in csv.reader(f, delimiter=";"):
            if not row or not row[0].strip().isdigit():
                continue
            num = int(row[0])
            char = row[1].strip('"')
            binary = row[2].strip()
            out[num] = {"binary": binary, "fulltext": ";".join(row), "char": char}
    return out

def main():
    base = json.load(open(os.path.join(COREINK, "base64gua.json")))
    hexfiles = {}
    for p in glob.glob(os.path.join(COREINK, "hexagrams", "*.json")):
        d = json.load(open(p))
        hexfiles[d["num"]] = d

    wil = load_wilhelm(WILHELM_CSV) if WILHELM_CSV else {}
    result, errors = [], []

    for h in sorted(base, key=lambda x: x["num"]):
        num, lines = h["num"], h["lines"]
        src = hexfiles[num]
        assert src["lines"] == lines, f"lines mismatch #{num}"

        entry = {
            "num": num,
            "name_ko": h["name_ko"],
            "name_hanja": h["name_hanja"],
            "name_en": WILHELM_NAMES[num],
            "lines": lines,                      # 아래(초효) → 위(상효)
            "unicode": chr(0x4DC0 + num - 1),    # ䷀.. U+4DC0 블록은 King Wen 순서
            "trigram_desc": src["trigram_desc"],
            "gwasa": {"hanmun": src["gwasa"]["hanmun"], "eumdok": src["gwasa"]["eumdok"]},
            "lines_hanmun": [
                {"hanmun": lt["hanmun"], "eumdok": lt["eumdok"]} for lt in src["lines_text"]
            ],
        }

        if num in wil:
            w = wil[num]
            # 교차 검증 1: 유니코드 문자 일치 (U+4DC0 공식이 맞는지)
            if w["char"] and w["char"] != entry["unicode"]:
                errors.append(f"#{num} unicode mismatch: {w['char']} vs {entry['unicode']}")
            # 교차 검증 2: binary ↔ lines (위→아래 정수형이므로 int로 비교)
            b_top_down = "".join(str(x) for x in reversed(lines))
            if int(w["binary"]) != int(b_top_down):
                errors.append(f"#{num} binary mismatch: {w['binary']} vs {b_top_down}")
            # 교차 검증 3: Wilhelm 괘명이 원문 텍스트에 등장하는지 (느슨한 존재 검사)
            # 우리는 현대 철자를 채택 — 원전의 이형 표기는 별칭으로 대조
            variants = {43: "break-through", 50: "the caldron"}
            needle = variants.get(num, WILHELM_NAMES[num].lower())
            if needle not in w["fulltext"].lower():
                errors.append(f"#{num} name check: '{needle}' not found in dataset text")

        result.append(entry)

    if errors:
        print("교차 검증 실패:", file=sys.stderr)
        for e in errors:
            print(" -", e, file=sys.stderr)
        sys.exit(1)

    with open(OUT, "w") as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
    print(f"OK: {len(result)}괘 → {os.path.relpath(OUT)}")

if __name__ == "__main__":
    main()
