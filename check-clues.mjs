// Checks clues.txt against the format and against every answer already in the game.
// Run in the folder with index.html and clues.txt:  node check-clues.mjs
import { readFileSync } from 'node:fs';
const QUIZ = ['Science', 'World history', 'U.S. history', 'Geography', 'Literature', 'Arts and music', 'Myth and belief', 'Words and pop culture'];
const PUB = ['Movies', 'TV', 'Pop and rock', 'Sports and games', 'Food and drink', 'Animals and nature', 'Brands and inventions', 'Odds and ends', 'Disney', 'Big franchises'];
const AREAS = [...QUIZ, ...PUB];
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(the|a|an) /, '');
const errs = [], warns = [], cats = [], names = new Map(), answers = new Map(), facts = new Map();
function read(text, where) {
  let c = null;
  text.split('\n').forEach((raw, i) => {
    const l = raw.trim(), at = `${where} line ${i + 1}`; if (!l || l.startsWith('//')) return;
    if (l.startsWith('#')) {
      const p = l.replace(/^#\s*/, '').split(' | ').map(x => x.trim()); c = { name: p[0], area: p[1], added: p[2], pub: p[3] === 'pub', n: 0, at, extra: where === 'clues.txt' }; cats.push(c);
      if (!l.startsWith('# ')) errs.push(`${at}: category line must start with "# "`);
      if (!AREAS.includes(c.area)) errs.push(`${at}: unknown subject "${c.area}"`);
      if (PUB.includes(c.area) !== c.pub) errs.push(`${at}: "${c.area}" is a ${c.pub ? 'quiz show' : 'bar trivia'} subject; bar trivia lines end with | pub, quiz show lines do not`);
      if (c.extra && (!/^\d{4}-\d{2}-\d{2}$/.test(c.added || '') || Number.isNaN(Date.parse(c.added)))) errs.push(`${at}: needs a date added, YYYY-MM-DD`);
      const k = norm(c.name); if (names.has(k)) errs.push(`${at}: category "${c.name}" already exists (${names.get(k)})`); names.set(k, at); return;
    }
    if (!c) return errs.push(`${at}: answer before any category`);
    c.n++;
    const parts = l.split(' ! '); if (parts.length !== 2 || !parts[1].trim()) errs.push(`${at}: needs one " ! " before the memory hook`);
    const f = parts[0].split(' ~ ').map(x => x.trim()), a = f[0].split('; ').map(x => x.trim());
    if (f.length < 5 || f.length > 6) errs.push(`${at}: needs a clue and 3 or 4 facts, found ${f.length - 1} in all`);
    const words = (f[1] || '').split(/\s+/).length; const min = c.pub ? 8 : 18; if (words < min || words > 32) errs.push(`${at}: board clue has ${words} words, needs ${min} to 32: ${f[1]}`);
    if (c.pub !== /\?$/.test(f[1] || '')) errs.push(`${at}: bar trivia clues are questions ending in ?, quiz show clues are not: ${f[1]}`);
    const k = norm(a[0]); if (answers.has(k)) errs.push(`${at}: answer "${a[0]}" already used (${answers.get(k)})`); answers.set(k, at);
    for (const q of f.slice(1)) {
      const t = ` ${norm(q)} `;
      if (!q) errs.push(`${at}: empty clue`);
      if (q.length > 170) errs.push(`${at}: over 170 characters: ${q}`);
      if (/~|\s!\s|[<>]/.test(q)) errs.push(`${at}: stray ~ ! < or > in: ${q}`);
      if (t.includes(` ${k} `)) errs.push(`${at}: clue gives away "${a[0]}": ${q}`);
      if (c.extra) for (const w of [...k.split(' ').filter(w => w.length > 4), ...a.slice(1).map(norm)]) if (t.includes(` ${w} `)) warns.push(`${at}: clue contains "${w}", part of the answer: ${q}`);
      if (facts.has(t)) errs.push(`${at}: same clue as ${facts.get(t)}`); facts.set(t, at);
    }
  });
}
const bank = readFileSync('index.html', 'utf8').match(/<script type="text\/plain" id="bank">([\s\S]*?)<\/script>/);
if (!bank) { console.error('No clue bank found in index.html'); process.exit(1); }
/* special rounds: T statement, N closest number, L name three, F flag, E picture puzzle */
const special = readFileSync('index.html', 'utf8').match(/<script type="text\/plain" id="special">([\s\S]*?)<\/script>/), kinds = {}, spIds = new Set();
if (!special) errs.push('index.html: no special rounds block found');
else special[1].split('\n').forEach((raw, i) => {
  const l = raw.trim(), at = `special rounds line ${i + 1}`; if (!l) return;
  const f = l.split(/ ~(?= )/).map(x => x.trim()), t = f[0], need = { T: 4, N: 5, L: 4, F: 4, E: 5 }[t];
  if (!need) return errs.push(`${at}: must start with T, N, L, F or E: ${l}`);
  kinds[t] = (kinds[t] || 0) + 1;
  if (f.length !== need) return errs.push(`${at}: ${t} lines need ${need} parts, found ${f.length}: ${l}`);
  if (f.some((x, j) => !x && !(t === 'N' && j === 3))) errs.push(`${at}: empty part: ${l}`);
  if (/[<>]/.test(l)) errs.push(`${at}: stray < or >: ${l}`);
  if (f.at(-1).length > 170 || (!'FE'.includes(t) && f[1].length > 170)) errs.push(`${at}: over 170 characters: ${l}`);
  if (t === 'T' && !['True', 'False'].includes(f[2])) errs.push(`${at}: answer must be True or False: ${l}`);
  if (t === 'N' && (f[2] === '' || !Number.isFinite(+f[2]))) errs.push(`${at}: answer must be a plain number, no commas: ${l}`);
  if (t === 'L' && f[2].split(' / ').length < 3) errs.push(`${at}: needs at least three items split by " / ": ${l}`);
  if (t === 'F' && !/^[vhnpdrtxs] /.test(f[2])) errs.push(`${at}: flag recipe looks wrong: ${l}`);
  if (t === 'E' && !['Movie', 'Book', 'Saying', 'Song', 'Fairy tale', 'Book and movie'].includes(f[3])) errs.push(`${at}: unknown kind "${f[3]}"`);
  const id = t + norm(t === 'F' ? f[1].split('; ')[0] : t === 'E' ? f[2].split('; ')[0] : f[1]); if (spIds.has(id)) errs.push(`${at}: repeated: ${l}`); spIds.add(id);
});
read(bank[1], 'index.html bank'); read(readFileSync('clues.txt', 'utf8'), 'clues.txt');
for (const c of cats) if (c.n !== 5) errs.push(`${c.at}: "${c.name}" has ${c.n} answers, needs 5`);
const count = Object.fromEntries(AREAS.map(a => [a, cats.filter(c => c.area === a).length]));
if (process.argv.includes('--list')) { console.log('Quiz show categories:', cats.filter(c => !c.pub).map(c => c.name).join(', ')); console.log('Bar trivia categories:', cats.filter(c => c.pub).map(c => c.name).join(', ')); console.log('Answers:', [...answers.keys()].join(', ')); }
warns.forEach(w => console.log('Check by eye:', w)); errs.forEach(e => console.log('Error:', e));
console.log(`${cats.length} categories, ${answers.size} answers, ${facts.size} clues. By subject:`, count);
console.log('Special round questions:', kinds);
console.log(errs.length ? `${errs.length} errors to fix.` : 'All good.'); process.exit(errs.length ? 1 : 0);
