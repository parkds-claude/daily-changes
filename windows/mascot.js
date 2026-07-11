// 비니(Vienni) 마스코트 — 창들이 공유하는 단일 소스 (D14)
// 기본: assets/mascot/*.png (클레이 3D 렌더). 이미지가 없으면 아래 벡터 폴백.
// 사용: mountMascot(container, imgSrc?) — 뽑는 동안 컨테이너에 .drawing 클래스
'use strict';

function vienniSVG() {
  return `
<svg class="mascot" viewBox="0 0 220 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="skinG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FF8A5C"/>
      <stop offset=".7" stop-color="#EE6238"/>
      <stop offset="1" stop-color="#D9502B"/>
    </linearGradient>
  </defs>

  <!-- 몸통 (소시지 캡슐) -->
  <rect x="63" y="26" width="94" height="126" rx="47" fill="url(#skinG)"/>
  <!-- 꼭지 (소시지 매듭) -->
  <ellipse cx="110" cy="24" rx="10" ry="7" fill="#D9502B"/>

  <!-- 다리 (문어 칼집 — 바깥 2개는 웨이브 모션용) -->
  <g stroke="#E85A2F" stroke-width="13" stroke-linecap="round" fill="none">
    <path d="M84 148 C 82 172 66 178 58 168"/>
    <path d="M103 152 C 102 176 90 182 82 176"/>
    <path d="M117 152 C 118 176 130 182 138 176"/>
  </g>
  <g class="paw">
    <path d="M136 148 C 138 172 154 178 162 168" stroke="#E85A2F" stroke-width="13" stroke-linecap="round" fill="none"/>
  </g>

  <!-- 눈 (깜빡임) -->
  <g class="eyes">
    <g>
      <circle cx="92" cy="82" r="11" fill="#26211F"/>
      <circle cx="88.5" cy="78" r="3.4" fill="#FFFFFF"/>
      <circle cx="95.5" cy="86" r="1.7" fill="#FFFFFF" opacity=".8"/>
    </g>
    <g>
      <circle cx="128" cy="82" r="11" fill="#26211F"/>
      <circle cx="124.5" cy="78" r="3.4" fill="#FFFFFF"/>
      <circle cx="131.5" cy="86" r="1.7" fill="#FFFFFF" opacity=".8"/>
    </g>
  </g>

  <!-- 입·볼 -->
  <path d="M104 99 Q110 105 116 99" fill="none" stroke="#7A2E14" stroke-width="2.4" stroke-linecap="round"/>
  <ellipse cx="78" cy="95" rx="7" ry="4" fill="rgba(255,180,150,.55)"/>
  <ellipse cx="142" cy="95" rx="7" ry="4" fill="rgba(255,180,150,.55)"/>

  <!-- 뽑기 반짝임 -->
  <g class="sparks" fill="#7DF9FF">
    <path class="s1" d="M186 60 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z"/>
    <path class="s2" d="M30 78 l2 4.8 4.8 2 -4.8 2 -2 4.8 -2 -4.8 -4.8 -2 4.8 -2 Z"/>
    <path class="s3" d="M180 150 l1.8 4.3 4.3 1.8 -4.3 1.8 -1.8 4.3 -1.8 -4.3 -4.3 -1.8 4.3 -1.8 Z"/>
  </g>
</svg>`;
}

const mascotCSS = `
  .mascot-stage { display: grid; place-items: center; position: relative; }
  .mascot { width: 100%; height: auto; display: block; }
  .mascot-img {
    width: 100%; display: block;
    border-radius: 22%;
    border: 1px solid var(--line, rgba(255,255,255,.1));
  }
  .mascot-stage .mascot, .mascot-stage .mascot-img { animation: mascotBob 3.4s ease-in-out infinite; }
  @keyframes mascotBob {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-5px); }
  }
  .mascot-stage.drawing .mascot-img { animation: mascotWiggle .6s ease-in-out infinite; }
  @keyframes mascotWiggle {
    0%, 100% { transform: rotate(0deg) translateY(0); }
    25% { transform: rotate(-2.5deg) translateY(-3px); }
    75% { transform: rotate(2.5deg) translateY(-3px); }
  }
  .mascot .eyes { transform-origin: 110px 82px; animation: blink 4.6s infinite; }
  @keyframes blink {
    0%, 93%, 100% { transform: scaleY(1); }
    95.5% { transform: scaleY(.07); }
  }
  .mascot .paw { transform-origin: 136px 148px; }
  .mascot-stage.drawing .mascot .paw { animation: pawWave .55s ease-in-out infinite; }
  @keyframes pawWave {
    0%, 100% { transform: rotate(0deg); }
    50% { transform: rotate(-24deg); }
  }
  .mascot .sparks { opacity: 0; }
  .mascot-stage.drawing .mascot .sparks { opacity: 1; }
  .mascot-stage.drawing .mascot .sparks path { animation: spark 0.9s ease-in-out infinite; }
  .mascot-stage.drawing .mascot .sparks .s2 { animation-delay: .3s; }
  .mascot-stage.drawing .mascot .sparks .s3 { animation-delay: .6s; }
  .mascot-stage.img-mode::before, .mascot-stage.img-mode::after {
    content: "✦"; position: absolute; color: #7DF9FF;
    opacity: 0; pointer-events: none; font-size: 18px;
  }
  .mascot-stage.img-mode::before { top: 2%; right: -4%; }
  .mascot-stage.img-mode::after { bottom: 8%; left: -6%; font-size: 13px; }
  .mascot-stage.img-mode.drawing::before { opacity: 1; animation: spark .9s ease-in-out infinite; }
  .mascot-stage.img-mode.drawing::after { opacity: 1; animation: spark .9s ease-in-out .35s infinite; }
  @keyframes spark {
    0%, 100% { opacity: .15; transform: scale(.8); }
    50% { opacity: 1; transform: scale(1.12); }
  }
  @media (prefers-reduced-motion: reduce) {
    .mascot-stage .mascot, .mascot-stage .mascot-img, .mascot .eyes,
    .mascot-stage.drawing .mascot .paw, .mascot-stage.drawing .mascot .sparks path,
    .mascot-stage.img-mode.drawing::before, .mascot-stage.img-mode.drawing::after { animation: none; }
  }
`;

function mountMascot(container, imgSrc) {
  const style = document.createElement('style');
  style.textContent = mascotCSS;
  document.head.appendChild(style);
  container.classList.add('mascot-stage');
  if (imgSrc) {
    container.classList.add('img-mode');
    const img = new Image();
    img.src = imgSrc;
    img.className = 'mascot-img';
    img.alt = '';
    container.appendChild(img);
  } else {
    container.innerHTML = vienniSVG(); // 생성 이미지가 없을 때의 벡터 폴백
  }
}
