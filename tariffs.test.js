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

test('quote-dependent presets cannot produce estimates until missing rates are filled', () => {
  const data = state();
  initialiseTariffChoices(data);
  selectTariff(data, 0, 'edf-goelectric');
  assert.match(calculate(data).errors.join(' '), /standing charge/);
  assert.match(calculate(data).errors.join(' '), /non-negative rates/);
  data.tariffs[0].standing = '50';
  data.tariffs[0].periods[1].rate = '30';
  assert.deepEqual(calculate(data).errors, []);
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
