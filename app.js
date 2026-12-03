'use strict';

function parseCSV(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (!quoted && (ch === '\n' || ch === '\r')) {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      rows.push([...row, field.trim()]);
      row = [];
      field = '';
    } else field += ch;
  }
  if (!quoted && (field || row.length)) rows.push([...row, field.trim()]);
  return rows;
}

const byId = id => document.getElementById(id);
const query = byId('query'), industry = byId('industry'), discount = byId('discount'), sort = byId('sort');
let members = [];
const fold = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const number = new Intl.NumberFormat('en-HK');

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function card([name, service, rate, deal, pitch, sector]) {
  const article = element('article');
  const money = element('div', '', 'money');
  const price = element('div');
  price.append(element('small', 'AVERAGE RATE'), element('b', 'HK$' + number.format(Number(rate))));
  money.append(price, element('span', deal + ' member discount', 'deal'));
  article.append(element('span', sector, 'badge'), element('h3', name), element('p', service, 'service'), element('p', pitch, 'pitch'), money);
  return article;
}

function render() {
  const terms = fold(query.value.trim()).split(/\s+/);
  const matches = members.filter(row => {
    const text = fold([row[0], row[1], row[4], row[5]].join(' '));
    return (!industry.value || industry.value === row[5]) &&
      (!discount.value || discount.value === row[3]) && terms.every(term => text.includes(term));
  });
  if (sort.value === 'name') matches.sort((a,b) => a[0].localeCompare(b[0], 'en'));
  if (sort.value === 'rate') matches.sort((a,b) => Number(a[2]) - Number(b[2]));
  byId('cards').replaceChildren(...matches.map(card));
  byId('count').textContent = matches.length + (matches.length === 1 ? ' member' : ' members');
  byId('empty').hidden = matches.length > 0;
}

async function start() {
  try {
    const response = await fetch('./Members_data.csv');
    if (!response.ok) throw Error('CSV unavailable');
    const [header, ...rows] = parseCSV(await response.text());
    if (header?.length !== 8) throw Error('Invalid directory');
    members = rows.filter(row => row.length === 8 && row.every(Boolean) && Number.isFinite(Number(row[2])));
    if (!members.length) throw Error('No directory records');
    const industries = [...new Set(members.map(row => row[5]))].sort();
    const discounts = [...new Set(members.map(row => row[3]))].sort((a,b) => parseFloat(a) - parseFloat(b));
    industries.forEach(value => industry.add(new Option(value,value)));
    discounts.forEach(value => discount.add(new Option(value,value)));
    query.addEventListener('input',render);
    [industry,discount,sort].forEach(control => control.addEventListener('change',render));
    byId('reset').addEventListener('click', () => {
      query.value = industry.value = discount.value = '';
      sort.value = 'directory';
      render();
      query.focus();
    });
    render();
  } catch {
    byId('count').textContent = 'Directory unavailable. Reload the page to try again.';
  }
}
start();
