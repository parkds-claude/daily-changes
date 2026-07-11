#!/usr/bin/env python3
"""64괘 비니(Vienni·문어 소시지) 일러스트 생성 (Gemini text-to-image, D11).

사용법:
  GEMINI_API_KEY=... python3 tools/gen_cats.py [시작 [끝]]

- 프롬프트 템플릿은 사용자 지정 클레이 3D 아이콘 스타일 (2026-07-11)
- 결과: assets/cats/NN.png (512px, 이미 있으면 건너뜀 — 재실행 안전)
- 표준 라이브러리 + PIL만 사용
"""
import base64
import io
import json
import os
import sys
import time
import urllib.request

try:
    from PIL import Image
except ImportError:
    sys.exit("PIL 필요: pip3 install pillow")

MODEL = "gemini-2.5-flash-image"
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "mascot")
SUBJECT = ("plump fried octopus-shaped sausage character (Korean lunchbox tako wiener), "
           "glossy reddish-orange body with the bottom cut into eight small curled octopus legs, "
           "big sparkling dark round eyes, tiny happy smile")
COLORS = ("reddish-orange", "electric cyan", "warm cream")

# 괘별 [동작, 감정·무드] — 각 괘의 핵심 의미를 고양이의 몸짓·표정으로
ACTIONS = {
    1:  ("leaping energetically toward the sky with front paws stretched", "bold unstoppable drive"),
    2:  ("lying flat on its belly, hugging the warm ground", "serene all-accepting devotion"),
    3:  ("pushing a tiny sprout up through hard soil with its front legs", "gritty hopeful struggle"),
    4:  ("tilting its whole body with one curled leg raised, a small question mark floating above", "innocent curious puzzlement"),
    5:  ("sitting calmly beside a steaming teacup, front legs folded neatly", "patient contented waiting"),
    6:  ("sitting with crossed arms and turned head, a huff of air from its nose", "stubborn standoffish protest"),
    7:  ("standing upright holding a tiny flag like a general", "disciplined protective leadership"),
    8:  ("hugging a big warm rice ball tightly with closed eyes", "affectionate sense of belonging"),
    9:  ("holding a tiny umbrella under one small rain cloud", "patient humble preparation"),
    10: ("tiptoeing carefully across stepping stones, legs spread for balance", "cautious focused delicacy"),
    11: ("stretching out blissfully in a warm patch of sunlight", "peaceful open-hearted harmony"),
    12: ("sitting inside an empty lunchbox facing the wall", "sulky blocked stillness"),
    13: ("waving one curled leg in a big friendly greeting", "warm open-hearted fellowship"),
    14: ("sitting proudly on top of a small pile of golden fish cookies", "generous sunny abundance"),
    15: ("bowing politely with front legs together", "humble gentle modesty"),
    16: ("dancing on hind legs shaking a tiny tambourine", "bubbling joyful enthusiasm"),
    17: ("happily trotting after a fluttering butterfly", "easygoing trusting delight"),
    18: ("patching a cracked flower pot with tiny tools and focused tongue out", "diligent careful repairing"),
    19: ("leaning forward with legs open wide to welcome someone", "warm attentive approach"),
    20: ("standing on a lookout rock, one curled leg shading its wide eyes", "quiet far-seeing contemplation"),
    21: ("chomping decisively through an oversized cracker", "resolute problem-crunching bite"),
    22: ("polishing its glossy body wearing a tiny ribbon, glancing at a hand mirror", "elegant playful self-care"),
    23: ("holding the very last leaf on a bare branch", "enduring watchful patience"),
    24: ("cradling a tiny green sprout in its front legs at sunrise", "tender hopeful new beginning"),
    25: ("strolling naturally with eyes closed and a light smile", "sincere unaffected innocence"),
    26: ("flexing tiny arms while carrying a mountain-shaped backpack", "packed restrained power"),
    27: ("mindfully eating from a small rice bowl with chopsticks", "mindful nourishing care"),
    28: ("staggering under one comically oversized log", "overloaded but determined effort"),
    29: ("paddling steadily through wavy water with chin up", "brave steady focus amid danger"),
    30: ("warming its legs beside a small bright flame", "radiant devoted attachment"),
    31: ("blushing with a floating heart, one leg tip on its cheek", "shy first-spark affection"),
    32: ("walking a long road with a tiny walking stick, steady pace", "constant unhurried endurance"),
    33: ("gracefully backing under a lunchbox lid with a knowing look", "smart composed retreat"),
    34: ("standing in a superhero pose with cape fluttering", "mighty confident strength"),
    35: ("climbing stairs toward a rising sun, one paw pointing up", "bright optimistic advance"),
    36: ("shielding a tiny candle flame in the dark with two legs", "quiet guarded hope"),
    37: ("stirring a family pot while wearing an apron", "warm homey caretaking"),
    38: ("squinting sideways at a mirror cat making a different face", "wary curious disagreement"),
    39: ("pausing before a big rock in the path, one leg tip on its chin", "thoughtful pause before obstacles"),
    40: ("bursting free from a tangled net with legs wide", "fresh relieved liberation"),
    41: ("offering one of its two fish to the side with a soft smile", "light generous letting-go"),
    42: ("watering a fast-growing bean plant with a tiny can", "nurturing generous growth"),
    43: ("doing a karate chop that cracks a small wall", "decisive breakthrough energy"),
    44: ("knocked sideways by a sudden gust, legs flailing, eyes wide", "startled alert encounter"),
    45: ("gathering many little rice balls into one lunchbox", "festive collecting togetherness"),
    46: ("stretching tall as it sprouts up through soil like a seedling", "steady rising growth"),
    47: ("squeezed inside a too-small glass jar, calm eyes", "weary but unbroken composure"),
    48: ("drawing a bucket of water from a stone well", "dependable quiet nourishing"),
    49: ("shedding an old gray coat to reveal a shiny new one", "bold transformative renewal"),
    50: ("stirring a big three-legged cauldron with a long ladle", "masterful nourishing alchemy"),
    51: ("jumping straight up with all eight legs splayed, startled by a lightning bolt", "electric startled alertness"),
    52: ("meditating in perfect zazen stillness, eyes closed", "immovable serene stillness"),
    53: ("climbing wide steps one careful leg at a time", "gradual patient progress"),
    54: ("hesitating mid-step with an uneasy small smile", "cautious about rushing in"),
    55: ("standing under falling confetti at high noon", "peak festival abundance"),
    56: ("walking with a tiny backpack and an unfolded map", "polite careful wandering"),
    57: ("legs swaying gently in a soft breeze, eyes gently closed", "gentle pervasive calm"),
    58: ("laughing brightly mid-chat with a sparkle by its cheek", "cheerful contagious delight"),
    59: ("blowing dandelion seeds so they scatter softly", "releasing softening relief"),
    60: ("measuring kibble into small equal bowls", "disciplined balanced restraint"),
    61: ("two leg tips pressed over its heart, sincere round eyes", "trusting heartfelt truth"),
    62: ("flying low like a small bird, close to the grass", "careful modest lightness"),
    63: ("placing the last puzzle piece but still glancing around", "satisfied yet vigilant completion"),
    64: ("one step before a finish-line ribbon, leaning forward", "hopeful almost-there thrill"),
}

# 화면 공용 마스코트 (괘 무관)
EXTRAS = {
    "default": ("standing upright waving one curled leg in greeting", "bright cheerful charm"),
    "knock": ("doing a big happy morning stretch beside a tiny rising sun", "fresh cozy morning energy"),
}

TEMPLATE = (
    "Cute 3D render of a {subject}, matte surface, kneaded clay icon style, "
    "simple stylized design, {action}, {mood}, rounded proportions, "
    "soft sculpted details, playful body language, vibrant {c1}, {c2}, and {c3} accents, "
    "clean white background, minimal composition, soft ambient lighting, subtle shadow, "
    "charming character design, high-resolution, polished toy-like aesthetic"
)


def gen_one(key: str, num: int) -> bytes:
    action, mood = ACTIONS[num]
    prompt = TEMPLATE.format(subject=SUBJECT, action=action, mood=mood,
                             c1=COLORS[0], c2=COLORS[1], c3=COLORS[2])
    url = (f"https://generativelanguage.googleapis.com/v1beta/models/"
           f"{MODEL}:generateContent")
    body = {"contents": [{"parts": [{"text": prompt}]}]}
    req = urllib.request.Request(
        url, data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "x-goog-api-key": key})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = json.loads(r.read())
    parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
    for p in parts:
        if "inlineData" in p:
            return base64.b64decode(p["inlineData"]["data"])
    raise RuntimeError("no image: " + " ".join(p.get("text", "") for p in parts)[:150])


def main():
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        sys.exit("GEMINI_API_KEY 환경변수가 필요합니다")
    os.makedirs(OUT_DIR, exist_ok=True)
    if len(sys.argv) > 1 and sys.argv[1] == "extras":
        for name, (action, mood) in EXTRAS.items():
            out = os.path.join(OUT_DIR, f"{name}.png")
            if os.path.exists(out):
                continue
            ACTIONS[name] = (action, mood)
            raw = gen_one(key, name)
            img = Image.open(io.BytesIO(raw)).convert("RGB")
            img.thumbnail((512, 512))
            img.save(out, format="PNG", optimize=True)
            print(f"OK {name} ({img.size[0]}px)")
            time.sleep(1)
        return
    start = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    end = int(sys.argv[2]) if len(sys.argv) > 2 else 64
    done = skip = fail = 0
    for num in range(start, end + 1):
        out = os.path.join(OUT_DIR, f"{num:02d}.png")
        if os.path.exists(out):
            skip += 1
            continue
        for attempt in (1, 2, 3):
            try:
                raw = gen_one(key, num)
                img = Image.open(io.BytesIO(raw)).convert("RGB")
                img.thumbnail((512, 512))
                img.save(out, format="PNG", optimize=True)
                print(f"OK #{num:02d} ({img.size[0]}px)")
                done += 1
                break
            except Exception as e:
                print(f"재시도 {attempt} #{num:02d}: {str(e)[:100]}", file=sys.stderr)
                time.sleep(3 * attempt)
        else:
            fail += 1
        time.sleep(4)  # 레이트리밋 예방
    print(f"\n생성 {done} / 건너뜀 {skip} / 실패 {fail}")
    sys.exit(1 if fail else 0)


if __name__ == "__main__":
    main()
