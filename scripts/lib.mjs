export const LANG_NAMES = {
  javascript: 'JavaScript', typescript: 'TypeScript', coffeescript: 'CoffeeScript',
  python: 'Python', ruby: 'Ruby', java: 'Java', kotlin: 'Kotlin', scala: 'Scala',
  groovy: 'Groovy', csharp: 'C#', fsharp: 'F#', vb: 'VB.NET', cpp: 'C++', c: 'C',
  objc: 'Objective-C', swift: 'Swift', go: 'Go', rust: 'Rust', php: 'PHP',
  perl: 'Perl', haskell: 'Haskell', elixir: 'Elixir', erlang: 'Erlang',
  clojure: 'Clojure', ocaml: 'OCaml', racket: 'Racket', lua: 'Lua', dart: 'Dart',
  julia: 'Julia', r: 'R', sql: 'SQL', shell: 'Shell', bf: 'Brainf**k',
  nasm: 'NASM', crystal: 'Crystal', nim: 'Nim', d: 'D', elm: 'Elm',
  purescript: 'PureScript', reason: 'Reason', fortran: 'Fortran', cobol: 'COBOL',
  powershell: 'PowerShell', solidity: 'Solidity', lean: 'Lean', coq: 'Coq',
  idris: 'Idris', agda: 'Agda', factor: 'Factor', forth: 'Forth', prolog: 'Prolog',
  pascal: 'Pascal', haxe: 'Haxe', cfml: 'CFML', raku: 'Raku', commonlisp: 'Common Lisp', vba: 'VBA',
};

// Codewars language id -> devicon icon name (https://devicon.dev)
export const DEVICON = {
  javascript: 'javascript', typescript: 'typescript', coffeescript: 'coffeescript',
  python: 'python', ruby: 'ruby', java: 'java', kotlin: 'kotlin', scala: 'scala',
  groovy: 'groovy', csharp: 'csharp', fsharp: 'fsharp', vb: 'visualbasic', cpp: 'cplusplus',
  c: 'c', objc: 'objectivec', swift: 'swift', go: 'go', rust: 'rust', php: 'php',
  perl: 'perl', haskell: 'haskell', elixir: 'elixir', erlang: 'erlang',
  clojure: 'clojure', ocaml: 'ocaml', racket: 'racket', lua: 'lua', dart: 'dart',
  julia: 'julia', r: 'r', sql: 'azuresqldatabase', shell: 'bash', crystal: 'crystal',
  nim: 'nim', elm: 'elm', purescript: 'purescript', reason: 'reasonml',
  fortran: 'fortran', cobol: 'cobol', powershell: 'powershell', solidity: 'solidity',
  haxe: 'haxe', prolog: 'prolog', raku: 'raku', commonlisp: 'commonlisp',
  nasm: 'nasm', vba: 'visualbasic', pascal: 'delphi', coq: 'coq', idris: 'idris',
  lean: 'lean', agda: 'agda',
};

// Icons drawn here instead of taken from devicon.
// C: the C++ hexagon logo without the pluses (devicon's own C icon is a plain letter).
export const CUSTOM_ICONS = {
  c: `<svg viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
  <path fill="#00599c" d="M118.766 95.82c.89-1.543 1.441-3.28 1.441-4.843V36.78c0-1.558-.55-3.297-1.441-4.84l-55.32 31.94Zm0 0"/>
  <path fill="#004482" d="m68.36 126.586 46.933-27.094c1.352-.781 2.582-2.129 3.473-3.672l-55.32-31.94L8.12 95.82c.89 1.543 2.121 2.89 3.473 3.672l46.933 27.094c2.703 1.562 7.13 1.562 9.832 0Zm0 0"/>
  <path fill="#659ad2" d="M118.766 31.941c-.891-1.546-2.121-2.894-3.473-3.671L68.359 1.172c-2.703-1.563-7.129-1.563-9.832 0L11.594 28.27C8.89 29.828 6.68 33.66 6.68 36.78v54.196c0 1.562.55 3.3 1.441 4.843L63.445 63.88Zm0 0"/>
  <path fill="#fff" d="M63.445 26.035c-20.867 0-37.843 16.977-37.843 37.844s16.976 37.844 37.843 37.844c13.465 0 26.024-7.247 32.77-18.91L79.84 73.335c-3.38 5.84-9.66 9.465-16.395 9.465-10.433 0-18.922-8.488-18.922-18.922 0-10.434 8.49-18.922 18.922-18.922 6.73 0 13.017 3.629 16.39 9.465l16.38-9.477c-6.75-11.664-19.305-18.91-32.77-18.91z"/>
</svg>`,
};

// Codewars rank colours: [background, text]
export const RANK_COLORS = {
  white:  ['#e6e6e6', '#222'],
  yellow: ['#ecb613', '#222'],
  blue:   ['#3c7ebb', '#fff'],
  purple: ['#866cc7', '#fff'],
  black:  ['#555555', '#fff'],
  red:    ['#be3a3a', '#fff'],
};

export const langName = (id) =>
  LANG_NAMES[id] ?? id.charAt(0).toUpperCase() + id.slice(1);

export const escapeXml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

export function extractLanguages(user) {
  return Object.entries(user?.ranks?.languages ?? {})
    .map(([id, r]) => ({ id, name: langName(id), rankName: r.name, color: r.color, score: r.score }))
    .sort((a, b) => b.score - a.score);
}

/** Turn a standalone SVG file into a nested <svg> placed at x,y with given size. */
export function nestIcon(svgText, x, y, size) {
  const viewBox = svgText.match(/viewBox="([^"]+)"/)?.[1] ?? '0 0 128 128';
  const inner = svgText
    .replace(/<\?xml[^>]*>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '');
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${viewBox}">${inner}</svg>`;
}

function fallbackIcon(name, x, y, size) {
  const letters = name.replace(/[^A-Za-z0-9#+]/g, '').slice(0, 2);
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="8" fill="#b1361e"/>
  <text x="${x + size / 2}" y="${y + size / 2 + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${escapeXml(letters)}</text>`;
}

/** Card for one language: logo, name, rank pill and score. */
export function renderBadge(lang, iconSvg) {
  const [rankBg, rankFg] = RANK_COLORS[lang.color] ?? ['#777', '#fff'];
  const score = lang.score.toLocaleString('en-US');

  const iconSize = 36, pad = 12, textX = pad + iconSize + 12;
  const nameW = lang.name.length * 8.2;
  const pillW = Math.round(lang.rankName.length * 6.8 + 14);
  const scoreLabel = `Score: ${score}`;
  const line2W = pillW + 8 + scoreLabel.length * 6.6;
  const width = Math.round(textX + Math.max(nameW, line2W) + pad + 4);
  const height = 58; // same as the TryHackMe badge

  const icon = iconSvg
    ? nestIcon(iconSvg, pad, (height - iconSize) / 2, iconSize)
    : fallbackIcon(lang.name, pad, (height - iconSize) / 2, iconSize);

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(lang.name)}: ${escapeXml(lang.rankName)}, score ${score}">
  <title>${escapeXml(lang.name)}: ${escapeXml(lang.rankName)}, score ${score}</title>
  <g font-family="'Segoe UI', Ubuntu, 'Helvetica Neue', Arial, sans-serif">
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="8" fill="#ffffff" stroke="#e4e2e0"/>
  ${icon}
  <text x="${textX}" y="24" font-size="14" font-weight="700" fill="#333">${escapeXml(lang.name)}</text>
  <rect x="${textX}" y="31" width="${pillW}" height="17" rx="8.5" fill="${rankBg}"/>
  <text x="${textX + pillW / 2}" y="43.5" font-size="11" font-weight="700" fill="${rankFg}" text-anchor="middle">${escapeXml(lang.rankName)}</text>
  <text x="${textX + pillW + 8}" y="44" font-size="12" fill="#777">Score: <tspan font-weight="700" fill="#333">${score}</tspan></text>
  </g>
</svg>
`;
}
