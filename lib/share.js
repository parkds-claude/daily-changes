// 공유 글 만들기 — 결과 화면의 "공유하기" (설계 D16 · D17)
// buildShareText: 긴 글 ("글 복사"). buildShareCaption: 공유 카드 그림에 붙이는 짧은 글 ("보내기").
// 입력: main.js buildReadingPayload() 가 만든 객체(화면에 보이는 언어), opts.link = 설치 안내 주소(package.json homepage).
// 출력: 보낼 글 한 덩어리. 글 복사로 붙여 넣어도 링크가 따라가도록 주소를 글 끝에 넣는다.
// 던질 때의 질문은 넣지 않는다 (사적인 글일 수 있다).
'use strict';

function section(title, ...rows) {
  const body = rows.filter((r) => r != null && String(r).trim() !== '');
  return body.length ? [`[${title}]`, ...body] : [];
}

// 첫 두 줄: "䷰ 49번째 괘 · 택화혁 澤火革" + 한 줄 요약
function headLines(p) {
  if (!p || !p.primary || !p.strings) throw new Error('share: payload 없음');
  const h = p.primary;
  const name = p.lang === 'ko' ? `${h.name_ko} ${h.name_hanja}` : `${h.name_en} · ${h.name_hanja}`;
  return [`${h.unicode} ${p.strings.result.hex_no.replace('{n}', h.num)} · ${name}`, h.tagline];
}

function installLine(p, link) {
  return link ? [p.strings.result.share_install.replace('{url}', link)] : [];
}

// 짧은 글: 해설은 카드 그림에 있으므로 이름 · 요약 · 설치 안내만
function buildShareCaption(p, opts = {}) {
  return [...headLines(p), ...installLine(p, opts.link)].join('\n');
}

function buildShareText(p, opts = {}) {
  const head = headLines(p);
  const s = p.strings;
  const r = s.result;
  const h = p.primary;
  const ko = p.lang === 'ko';

  const gwasa = section(
    r.gwasa_title,
    h.gwasa.hanmun,
    ko && h.gwasa.eumdok ? `(${h.gwasa.eumdok})` : null,
    h.gwasa_translation,
  );

  const core = section(r.core_title, h.core);

  // 변효: 효사 한문 + 번역 (풀이는 길어서 뺀다)
  const lines = (p.moving || []).flatMap((i) => {
    const src = h.lines_hanmun && h.lines_hanmun[i];
    const label = r.moving_line_label.replace('{name}', s.throw.line_names[i]);
    return ['', ...section(label, src && src.hanmun, h.lines[i] && h.lines[i].translation)];
  });

  const t = p.transformed;
  const transformed = t
    ? ['', ...section(r.transformed_title,
      `${t.unicode} ${ko ? `${t.name_ko} ${t.name_hanja}` : `${t.name_en} · ${t.name_hanja}`}`,
      t.tagline)]
    : [];

  return [
    ...head, '',
    ...gwasa, '',
    ...core,
    ...lines,
    ...transformed,
    '', `${s.app_name} · ${s.tagline}`,
    ...installLine(p, opts.link),
  ].join('\n');
}

module.exports = { buildShareText, buildShareCaption };
