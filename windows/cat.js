// 고양이 마스코트 SVG (D10) — 창들이 공유하는 단일 소스
// 사용: catSVG(scale) 문자열을 컨테이너에 삽입, 뽑을 때 컨테이너에 .drawing 클래스
'use strict';

function catSVG() {
  return `
<svg class="cat" viewBox="0 0 220 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="furG" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F2F4F9"/>
      <stop offset=".55" stop-color="#BEC4D4"/>
      <stop offset="1" stop-color="#8F96AB"/>
    </linearGradient>
    <linearGradient id="furD" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#C9CEDD"/>
      <stop offset="1" stop-color="#7E8599"/>
    </linearGradient>
  </defs>

  <!-- 꼬리 -->
  <path class="tail" d="M58 176 C 26 172 22 138 46 132"
        fill="none" stroke="#9AA1B5" stroke-width="15" stroke-linecap="round"/>

  <!-- 몸통 -->
  <ellipse cx="112" cy="148" rx="60" ry="46" fill="url(#furG)"/>

  <!-- 귀 -->
  <path d="M74 60 L62 22 L100 44 Z" fill="url(#furD)"/>
  <path d="M150 60 L162 22 L124 44 Z" fill="url(#furD)"/>
  <path d="M77 53 L70 32 L92 45 Z" fill="#565D73"/>
  <path d="M147 53 L154 32 L132 45 Z" fill="#565D73"/>

  <!-- 머리 -->
  <circle cx="112" cy="86" r="49" fill="url(#furG)"/>

  <!-- 눈 (깜빡임) -->
  <g class="eyes">
    <g>
      <circle cx="90" cy="88" r="13.5" fill="rgba(125,249,255,.22)"/>
      <circle cx="90" cy="88" r="10.5" fill="#7DF9FF"/>
      <circle cx="90" cy="89.5" r="4.6" fill="#0B2C30"/>
      <circle cx="86.8" cy="84.8" r="2.6" fill="#FFFFFF"/>
    </g>
    <g>
      <circle cx="134" cy="88" r="13.5" fill="rgba(125,249,255,.22)"/>
      <circle cx="134" cy="88" r="10.5" fill="#7DF9FF"/>
      <circle cx="134" cy="89.5" r="4.6" fill="#0B2C30"/>
      <circle cx="130.8" cy="84.8" r="2.6" fill="#FFFFFF"/>
    </g>
  </g>

  <!-- 코·입 -->
  <path d="M108 99 L116 99 L112 104 Z" fill="#565D73"/>
  <path d="M104 108 Q108 112 112 108 M112 108 Q116 112 120 108"
        fill="none" stroke="#565D73" stroke-width="1.8" stroke-linecap="round"/>

  <!-- 볼 -->
  <ellipse cx="74" cy="103" rx="7" ry="3.6" fill="rgba(125,249,255,.16)"/>
  <ellipse cx="150" cy="103" rx="7" ry="3.6" fill="rgba(125,249,255,.16)"/>

  <!-- 수염 -->
  <g stroke="#8B90A3" stroke-width="1.4" stroke-linecap="round" opacity=".8">
    <path d="M66 94 L40 90"/><path d="M66 100 L42 104"/>
    <path d="M158 94 L184 90"/><path d="M158 100 L182 104"/>
  </g>

  <!-- 앞발 -->
  <ellipse cx="94" cy="186" rx="13" ry="8.5" fill="#CBD0DE"/>
  <ellipse cx="130" cy="186" rx="13" ry="8.5" fill="#CBD0DE"/>

  <!-- 드는 앞발 (뽑기 모션) -->
  <g class="paw">
    <ellipse cx="163" cy="132" rx="12" ry="9.5" fill="#D5D9E5" transform="rotate(-28 163 132)"/>
  </g>

  <!-- 뽑기 반짝임 -->
  <g class="sparks" fill="#7DF9FF">
    <path class="s1" d="M193 78 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z"/>
    <path class="s2" d="M30 60 l2 4.8 4.8 2 -4.8 2 -2 4.8 -2 -4.8 -4.8 -2 4.8 -2 Z"/>
    <path class="s3" d="M186 158 l1.8 4.3 4.3 1.8 -4.3 1.8 -1.8 4.3 -1.8 -4.3 -4.3 -1.8 4.3 -1.8 Z"/>
  </g>
</svg>`;
}

const catCSS = `
  .cat-stage { display: grid; place-items: center; position: relative; }
  .cat-img {
    width: 100%; display: block;
    border-radius: 22%;
    border: 1px solid var(--line, rgba(255,255,255,.1));
  }
  .cat-stage .cat-img { animation: catBob 3.4s ease-in-out infinite; }
  .cat-stage.drawing .cat-img { animation: catWiggle .6s ease-in-out infinite; }
  @keyframes catWiggle {
    0%, 100% { transform: rotate(0deg) translateY(0); }
    25% { transform: rotate(-2.5deg) translateY(-3px); }
    75% { transform: rotate(2.5deg) translateY(-3px); }
  }
  .cat-stage.img-mode::before, .cat-stage.img-mode::after {
    content: "✦"; position: absolute; color: #7DF9FF;
    opacity: 0; pointer-events: none; font-size: 18px;
  }
  .cat-stage.img-mode::before { top: 2%; right: -4%; }
  .cat-stage.img-mode::after { bottom: 8%; left: -6%; font-size: 13px; }
  .cat-stage.img-mode.drawing::before { opacity: 1; animation: spark .9s ease-in-out infinite; }
  .cat-stage.img-mode.drawing::after { opacity: 1; animation: spark .9s ease-in-out .35s infinite; }
  .cat { width: 100%; height: auto; display: block; }
  .cat-stage .cat { animation: catBob 3.4s ease-in-out infinite; }
  @keyframes catBob {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-5px); }
  }
  .cat .eyes { transform-origin: 112px 88px; animation: blink 4.6s infinite; }
  @keyframes blink {
    0%, 93%, 100% { transform: scaleY(1); }
    95.5% { transform: scaleY(.07); }
  }
  .cat .paw { transform-origin: 152px 148px; }
  .cat-stage.drawing .cat .paw { animation: pawWave .55s ease-in-out infinite; }
  @keyframes pawWave {
    0%, 100% { transform: rotate(0deg); }
    50% { transform: rotate(-26deg); }
  }
  .cat .sparks { opacity: 0; }
  .cat-stage.drawing .cat .sparks { opacity: 1; }
  .cat-stage.drawing .cat .sparks path { animation: spark 0.9s ease-in-out infinite; }
  .cat-stage.drawing .cat .sparks .s2 { animation-delay: .3s; }
  .cat-stage.drawing .cat .sparks .s3 { animation-delay: .6s; }
  @keyframes spark {
    0%, 100% { opacity: .15; transform: scale(.8); }
    50% { opacity: 1; transform: scale(1.12); }
  }
  @media (prefers-reduced-motion: reduce) {
    .cat-stage .cat, .cat .eyes, .cat-stage.drawing .cat .paw,
    .cat-stage.drawing .cat .sparks path { animation: none; }
  }
`;

function mountCat(container, imgSrc) {
  const style = document.createElement('style');
  style.textContent = catCSS;
  document.head.appendChild(style);
  container.classList.add('cat-stage');
  if (imgSrc) {
    container.classList.add('img-mode');
    const img = new Image();
    img.src = imgSrc;
    img.className = 'cat-img';
    img.alt = '';
    container.appendChild(img);
  } else {
    container.innerHTML = catSVG(); // 생성 이미지가 없을 때의 벡터 폴백
  }
}
