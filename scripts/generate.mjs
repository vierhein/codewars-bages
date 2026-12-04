// Fetches Codewars language ranks and writes one SVG badge per language into ./dist/badges.
// Usage: CODEWARS_USER=yourname node scripts/generate.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { extractLanguages, renderBadge, DEVICON, CUSTOM_ICONS } from './lib.mjs';
import { restyleThmBadge } from './thm.mjs';

const username = process.env.CODEWARS_USER;
if (!username) {
  console.error('Set CODEWARS_USER');
  process.exit(1);
}

const res = await fetch(`https://www.codewars.com/api/v1/users/${encodeURIComponent(username)}`, {
  headers: { 'User-Agent': 'codewars-language-badges' },
});
if (!res.ok) {
  console.error(`Codewars API responded ${res.status} for user "${username}"`);
  process.exit(1);
}
const languages = extractLanguages(await res.json());

async function fetchIcon(id) {
  if (CUSTOM_ICONS[id]) return CUSTOM_ICONS[id];
  const name = DEVICON[id];
  if (!name) return null;
  for (const variant of ['original', 'plain']) {
    const r = await fetch(`https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${name}/${name}-${variant}.svg`);
    if (r.ok) return r.text();
  }
  return null;
}

await mkdir('dist/badges', { recursive: true });
await writeFile('dist/.nojekyll', '');

const base = `https://${process.env.GITHUB_REPOSITORY_OWNER ?? 'OWNER'}.github.io/${(process.env.GITHUB_REPOSITORY ?? '/codewars-bages').split('/')[1]}`;

// TryHackMe: mirror the public badge image (the live API is behind a bot check)
// and restyle it to match the Codewars badges.
const thmUser = process.env.THM_USER;
if (thmUser) {
  const r = await fetch(`https://tryhackme-badges.s3.amazonaws.com/${encodeURIComponent(thmUser)}.png`);
  if (!r.ok || !r.headers.get('content-type')?.startsWith('image/png')) {
    console.error(`TryHackMe badge for "${thmUser}" not found (HTTP ${r.status})`);
    process.exit(1);
  }
  await writeFile('dist/tryhackme.png', restyleThmBadge(Buffer.from(await r.arrayBuffer()), {
    pointsText: process.env.THM_POINTS_TEXT || undefined,
    rowTighten: 4,
  }));
  console.log(`TryHackMe badge (updated ${r.headers.get('last-modified')}): ${base}/tryhackme.png`);
}

for (const lang of languages) {
  const icon = await fetchIcon(lang.id);
  await writeFile(`dist/badges/${lang.id}.svg`, renderBadge(lang, icon));
  console.log(`${lang.name.padEnd(14)} ${lang.rankName.padEnd(6)} ${String(lang.score).padStart(6)}  ${icon ? '' : '(no icon) '}${base}/badges/${lang.id}.svg`);
}
