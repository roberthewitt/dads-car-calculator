import { calculate, migrateHousehold } from './calculator.js';
import { initialiseTariffChoices, isModifiedTariff, selectTariff, tariffPresets } from './tariffs.js?v=best-chargers-20261226';

const storageKey = 'current-energy-comparison-v1';
const example = {
  houseAnnualKwh: '4380',
  house: [{ start: '00:00', end: '07:00', share: '25' }, { start: '07:00', end: '00:00', share: '75' }],
  cars: [{ name: 'Electric car', start: '00:00', end: '05:00', kwh: '8' }],
  tariffs: [
    structuredClone(tariffPresets.find(item => item.id === 'octopus-go').tariff),
    structuredClone(tariffPresets.find(item => item.id === 'flexible-octopus').tariff)
  ],
  tariffChoices: [{ selected: 'octopus-go', drafts: {} }, { selected: 'flexible-octopus', drafts: {} }]
};
const copy = value => structuredClone(value);
let state = copy(example);
let storageAvailable = true;
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed.house) && Array.isArray(parsed.cars) && Array.isArray(parsed.tariffs) &&
      parsed.tariffs.length === 2 && parsed.tariffs.every(t => typeof t.name === 'string' && Array.isArray(t.periods))) state = migrateHousehold(parsed);
  }
} catch {
  storageAvailable = false;
}
initialiseTariffChoices(state);

const $ = selector => document.querySelector(selector);
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const field = (label, path, value, type, extra = '') => `<label><span>${label}</span><input type="${type}" data-path="${path}" value="${escape(value)}" ${extra}></label>`;
const remove = (action, index, label, tariff = '') => `<button type="button" class="remove-button" data-action="${action}" data-index="${index}" ${tariff === '' ? '' : `data-tariff="${tariff}"`} aria-label="${label}">×</button>`;
const timeFields = (path, item, startLabel = 'From', endLabel = 'To') => `${field(startLabel, `${path}.start`, item.start, 'time', 'required')}${field(endLabel, `${path}.end`, item.end, 'time', 'required')}`;
const numberField = (label, path, value) => field(label, path, value, 'number', 'min="0" step="any" inputmode="decimal" required');
const displayShare = value => /\.\d*(?:0{8,}|9{8,})\d{0,3}$/.test(value) ? String(Number(Number(value).toPrecision(14))) : value;

function renderForms() {
  $('#house-annual').innerHTML = numberField('Household usage (kWh per year)', 'houseAnnualKwh', state.houseAnnualKwh);
  $('#house-periods').innerHTML = state.house.map((item, i) => `<div class="input-row usage-row">${timeFields(`house.${i}`, item)}${numberField('Share of usage · %', `house.${i}.share`, displayShare(item.share))}${remove('house', i, `Remove household period ${i + 1}`)}</div>`).join('');
  $('#cars').innerHTML = state.cars.length ? state.cars.map((item, i) => `<div class="input-row car-row">${field('Car name', `cars.${i}.name`, item.name, 'text', 'maxlength="50"')}${numberField('Car usage (kWh per day)', `cars.${i}.kwh`, item.kwh)}${timeFields(`cars.${i}`, item, 'Charging starts', 'Charging ends')}${remove('car', i, `Remove car ${i + 1}`)}</div>`).join('') : '<p class="empty">No cars added. Add one if you charge an electric car at home.</p>';
  $('#add-car').textContent = state.cars.length ? '+ Add another car' : '+ Add a car';
  $('#tariffs').innerHTML = state.tariffs.map((tariff, t) => {
    const choice = state.tariffChoices[t];
    const preset = tariffPresets.find(item => item.id === choice.selected);
    return `<div class="tariff">
    <label class="tariff-selector"><span>Choose tariff ${t === 0 ? 'A' : 'B'}</span><select data-select-tariff="${t}"><option value="custom"${choice.selected === 'custom' ? ' selected' : ''}>Custom tariff</option>${tariffPresets.map(item => `<option value="${item.id}"${choice.selected === item.id ? ' selected' : ''}>${escape(item.label)}</option>`).join('')}</select></label>
    ${preset ? `<div class="tariff-source"><strong>${isModifiedTariff(tariff, preset) ? 'Edited copy of a published example' : 'Published example'}</strong><p>${escape(preset.detail)}</p><a href="${preset.source}" target="_blank" rel="noopener noreferrer">${escape(preset.sourceLabel)} ↗</a></div>` : '<p class="tariff-source">Enter or edit your own rates below. Your custom tariff is saved in this browser.</p>'}
    <div class="tariff-head"><span class="tariff-letter">${t === 0 ? 'A' : 'B'}</span>${field('Provider name', `tariffs.${t}.name`, tariff.name, 'text', 'maxlength="50"')}${numberField('Standing charge · p/day', `tariffs.${t}.standing`, tariff.standing)}</div>
    <div class="rate-heading"><strong>Unit rates</strong><span>p / kWh</span></div>
    ${tariff.periods.map((period, i) => `<div class="input-row rate-row">${timeFields(`tariffs.${t}.periods.${i}`, period)}${numberField('Rate', `tariffs.${t}.periods.${i}.rate`, period.rate)}${remove('period', i, `Remove rate period ${i + 1}`, t)}</div>`).join('')}
    <button class="add-button" type="button" data-action="add-period" data-tariff="${t}">+ Add rate period</button>
  </div>`; }).join('');
}

const money = amount => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(amount);
function renderResults() {
  const result = calculate(state);
  const storageNotice = storageAvailable ? '' : '<p class="storage-warning">Browser storage is unavailable or could not be read. Changes may not be saved.</p>';
  if (result.errors.length) {
    $('#results').innerHTML = `<div class="result-error"><strong>Check your inputs to see the comparison</strong><ul>${result.errors.map(error => `<li>${escape(error)}</li>`).join('')}</ul></div>${storageNotice}`;
    return;
  }
  const [a, b] = result.tariffs;
  const difference = Math.abs(a.yearly - b.yearly);
  const winner = a.yearly < b.yearly ? state.tariffs[0].name : state.tariffs[1].name;
  const summary = difference < 0.005 ? 'These tariffs cost the same' : `${escape(winner || 'This tariff')} could save you <strong>${money(difference)}</strong> a year`;
  $('#results').innerHTML = `<div class="result-grid">
    ${result.tariffs.map((tariff, i) => `<div class="result-option"><span class="result-name"><span class="result-key key-${i}"></span>${escape(state.tariffs[i].name || `Provider ${i + 1}`)}</span><strong>${money(tariff.yearly)}<small> / year</small></strong><span>${money(tariff.daily)} per day</span></div>`).join('')}
    <div class="result-summary"><span>THE DIFFERENCE</span><p>${summary}</p><small>Based on ${result.dailyKwh.toLocaleString('en-GB', { maximumFractionDigits: 2 })} kWh per day</small></div>
  </div>${storageNotice}`;
}
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { storageAvailable = false; }
}
document.addEventListener('input', event => {
  const path = event.target.dataset.path;
  if (!path) return;
  const keys = path.split('.');
  let target = state;
  for (const key of keys.slice(0, -1)) target = target[key];
  target[keys.at(-1)] = event.target.value;
  if (keys[0] === 'tariffs') {
    const source = event.target.closest('.tariff')?.querySelector('.tariff-source strong');
    if (source) source.textContent = 'Edited copy of a published example';
  }
  save();
  renderResults();
});
document.addEventListener('change', event => {
  const index = event.target.dataset.selectTariff;
  if (index === undefined) return;
  if (!selectTariff(state, Number(index), event.target.value)) return;
  save();
  renderForms();
  renderResults();
});
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { action, index, tariff } = button.dataset;
  if (button.id === 'reset') {
    if (!confirm('Replace your current entries with the example data?')) return;
    state = copy(example);
    initialiseTariffChoices(state);
  } else if (button.id === 'add-house') state.house.push({ start: '00:00', end: '00:00', share: '0' });
  else if (button.id === 'add-car') state.cars.push({ name: `Car ${state.cars.length + 1}`, start: '00:00', end: '05:00', kwh: '0' });
  else if (action === 'house') state.house.splice(Number(index), 1);
  else if (action === 'car') state.cars.splice(Number(index), 1);
  else if (action === 'period') state.tariffs[tariff].periods.splice(Number(index), 1);
  else if (action === 'add-period') state.tariffs[tariff].periods.push({ start: '00:00', end: '00:00', rate: '0' });
  else return;
  save();
  renderForms();
  renderResults();
});
renderForms();
renderResults();
