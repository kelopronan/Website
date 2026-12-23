import { found, moving } from '../lib.js';

const text = (selector) => [...document.querySelectorAll(selector)].map((el) => el.textContent.trim());
const names = text('.rows summary span'), answers = text('.rows details > p');
const TABLES = {
  tools: [['tool', 'what it does'], ['Tasks', 'A list of what to do'], ['Calendar', 'Dates and events'], ['Focus timer', 'Timed work sessions'], ['Notes', 'A quiet place to write'], ['GitHub activity', 'Recent work, pulled in'], ['Assistant', 'An AI chat inside the page']],
  stack: [['layer', 'choice'], ['First version', 'Node.js, Express, SQLite'], ['Now', 'A static site'], ['Interface', 'JavaScript, Tailwind CSS, Chart.js']],
  faq: [['question', 'answer'], ...names.map((q, i) => [q, answers[i]])],
  secrets: [['id', 'secret'], ['1', 'One command should never meet a real database.'], ['2', 'It starts with DROP.']],
};
const result = document.querySelector('#result'), box = document.querySelector('.query input');
const message = (words) => result.replaceChildren(Object.assign(document.createElement('p'), { textContent: words }));
const make = (tag, words) => Object.assign(document.createElement(tag), { textContent: words });
function run(sql) {
  const query = sql.trim().replace(/;$/, '');
  if (/^drop\s+(table|database)/i.test(query)) return drop();
  if (/^(delete|truncate|update|insert)/i.test(query)) return message('Read only. Like terms and conditions, but the opposite.');
  const m = query.match(/^select\s+(.+?)\s+from\s+(\w+)(?:\s+where\s+(.+?)\s+like\s+'%?(.*?)%?')?(?:\s+limit\s+(\d+))?$/i);
  if (!m) return message("I can read: SELECT * FROM tools. You can add WHERE tool LIKE '%timer%' or LIMIT 2.");
  const table = TABLES[m[2].toLowerCase()];
  if (!table) return message(`No table called ${m[2]}. Try tools, stack, faq or secrets.`);
  const wanted = m[1] === '*' ? table[0].map((_, i) => i) : m[1].split(',').map((c) => table[0].indexOf(c.trim().toLowerCase()));
  const where = m[3] ? table[0].indexOf(m[3].trim().toLowerCase()) : 0;
  if (wanted.includes(-1) || where < 0) return message(`Columns in ${m[2]}: ${table[0].join(', ')}.`);
  const rows = table.slice(1).filter((r) => !m[3] || r[where].toLowerCase().includes(m[4].toLowerCase())).slice(0, m[5] ? +m[5] : undefined);
  if (!rows.length) return message('No rows match. I know the feeling.');
  const head = document.createElement('tr'), body = document.createElement('tbody'), grid = document.createElement('table'), thead = document.createElement('thead');
  head.append(...wanted.map((i) => make('th', table[0][i])));
  thead.append(head);
  body.append(...rows.map((r, n) => { const tr = document.createElement('tr'); tr.style.setProperty('--i', n); tr.append(...wanted.map((i) => make('td', r[i]))); return tr; }));
  grid.append(thead, body);
  result.replaceChildren(grid);
}
document.querySelector('.query').addEventListener('submit', (e) => { e.preventDefault(); run(box.value); });
for (const b of document.querySelectorAll('.tries button')) b.addEventListener('click', () => { box.value = b.textContent; run(box.value); });
run(box.value);

// The formula bar in the header says which cell you are reading.
const bar = document.querySelector('.top'), cells = [...document.querySelectorAll('main > *')], NOTES = ['=HELLO(visitor)', '=ASK(anything)', '=IF(old, embarrassed, proud)', '=COUNT(regrets)', '=NEXT()'];
const cell = () => { const i = Math.max(0, cells.findLastIndex((c) => c.getBoundingClientRect().top < innerHeight * 0.45)); bar.dataset.cell = `A${i + 1}   ${NOTES[i] ?? '=NEXT()'}`; };
addEventListener('scroll', cell, { passive: true });
cell();

// Secret: drop the table and the page goes with it. Rollback puts it back.
function drop() {
  const card = document.querySelector('#rollback'), button = card.querySelector('button');
  document.querySelectorAll('main > *').forEach((el, i) => el.style.setProperty('--tilt', `${(i % 2 ? -1 : 1) * (3 + i * 2)}deg`));
  document.body.classList.add('dropped');
  found('dashboard', 'You dropped the table. Little Bobby Tables sends his regards.');
  setTimeout(() => { card.hidden = false; button.focus(); }, moving() ? 900 : 0);
  button.onclick = () => { card.hidden = true; document.body.classList.remove('dropped'); message('Rolled back. If only that worked on texts.'); box.focus(); };
}
