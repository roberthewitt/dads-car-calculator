import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calculator.js';
import { initialiseTariffChoices, isModifiedTariff, selectTariff, tariffPresets } from './tariffs.js';

const state = () => ({
  houseAnnualKwh: '3650',
  house: [{ start: '00:00', end: '00:00', share: '100' }],
  cars: [],
  tariffs: [
    { name: 'My tariff', standing: '25', periods: [{ start: '00:00', end: '00:00', rate: '20' }] },
    { name: 'Other', standing: '30', periods: [{ start: '00:00', end: '00:00', rate: '30' }] }
  ]
});

test('switching tariffs preserves independent custom and published drafts', () => {
  const data = state();
  initialiseTariffChoices(data);
  assert.equal(selectTariff(data, 0, 'octopus-go'), true);
  const preset = tariffPresets.find(item => item.id === 'octopus-go');
  assert.equal(isModifiedTariff(data.tariffs[0], preset), false);
  data.tariffs[0].standing = '42';
  assert.equal(isModifiedTariff(data.tariffs[0], preset), true);
  selectTariff(data, 0, 'custom');
  assert.equal(data.tariffs[0].standing, '25');
  assert.equal(data.tariffs[1].standing, '30');
  selectTariff(data, 0, 'octopus-go');
  assert.equal(data.tariffs[0].standing, '42');
  assert.equal(selectTariff(data, 0, 'unknown'), false);
  assert.equal(data.tariffs[0].standing, '42');
});

test('Best Chargers examples produce estimates using the published average rates', () => {
  const data = state();
  initialiseTariffChoices(data);
  for (const [id, standing, night, day, hours] of [
    ['eon-next-drive-smart', 57, 6.5, 35.19, 6],
    ['edf-goelectric', 60, 6.66, 35.21, 7],
    ['british-gas-ev-power', 54, 9.5, 36.9, 5]
  ]) {
    selectTariff(data, 0, id);
    const result = calculate(data);
    assert.deepEqual(result.errors, []);
    const expected = (10 * (hours * night + (24 - hours) * day) / 24 + standing) / 100;
    assert.ok(Math.abs(result.tariffs[0].daily - expected) < 1e-10);
  }
});

test('upgrades untouched incomplete presets without overwriting edited tariffs or drafts', () => {
  const data = state();
  const oldEdf = { name: 'EDF GoElectric', standing: '', periods: [{ start: '23:00', end: '06:00', rate: '6.66' }, { start: '06:00', end: '23:00', rate: '' }] };
  const oldEon = { name: 'E.ON Next Drive Smart', standing: '', periods: [{ start: '00:00', end: '06:00', rate: '6.5' }, { start: '06:00', end: '00:00', rate: '' }] };
  data.tariffs[0] = structuredClone(oldEdf);
  data.tariffs[1] = structuredClone(oldEon);
  data.tariffs[1].standing = '49';
  data.tariffChoices = [
    { selected: 'edf-goelectric', drafts: { 'eon-next-drive-smart': structuredClone(oldEon) } },
    { selected: 'eon-next-drive-smart', drafts: { 'edf-goelectric': structuredClone(oldEdf) } }
  ];
  data.tariffChoices[1].drafts['edf-goelectric'].periods[1].rate = '31';
  initialiseTariffChoices(data);
  assert.equal(data.tariffs[0].standing, '60');
  assert.equal(data.tariffChoices[0].drafts['eon-next-drive-smart'].standing, '57');
  assert.equal(data.tariffs[1].standing, '49');
  assert.equal(data.tariffChoices[1].drafts['edf-goelectric'].periods[1].rate, '31');
  selectTariff(data, 0, 'eon-next-drive-smart');
  assert.equal(data.tariffs[0].periods[1].rate, '35.19');
});

test('Octopus Go snapshot has a complete day and known Yorkshire rates', () => {
  const data = state();
  initialiseTariffChoices(data);
  selectTariff(data, 0, 'octopus-go');
  const result = calculate(data);
  assert.deepEqual(result.errors, []);
  const expected = (10 * (5 * 9.4 + 19 * 33.0565) / 24 + 60.8578) / 100;
  assert.ok(Math.abs(result.tariffs[0].daily - expected) < 1e-10);
});
