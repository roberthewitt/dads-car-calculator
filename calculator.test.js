import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, migrateHousehold, segments, validate } from './calculator.js';

const tariff = (name, periods, standing = '0') => ({ name, standing, periods });
const flat = rate => [{ start: '00:00', end: '00:00', rate }];
const base = () => ({ houseAnnualKwh: '0', house: [{ start: '00:00', end: '00:00', share: '100' }], cars: [], tariffs: [tariff('A', flat('20')), tariff('B', flat('30'))] });

test('flat rates include usage and daily standing charge', () => {
  const state = base();
  state.houseAnnualKwh = '3650';
  state.tariffs[0].standing = '50';
  const result = calculate(state);
  assert.equal(result.dailyKwh, 10);
  assert.equal(result.tariffs[0].daily, 2.5);
  assert.equal(result.tariffs[0].yearly, 912.5);
  assert.equal(result.tariffs[1].daily, 3);
});

test('splits overnight household and car consumption across tariff periods', () => {
  const state = base();
  state.houseAnnualKwh = '1460';
  state.house = [{ start: '23:00', end: '01:00', share: '100' }];
  state.cars.push({ start: '00:00', end: '04:00', kwh: '8' });
  state.tariffs[0].periods = [{ start: '00:00', end: '02:00', rate: '10' }, { start: '02:00', end: '00:00', rate: '30' }];
  assert.ok(Math.abs(calculate(state).tariffs[0].daily - 2.4) < 1e-10);
});

test('rejects gaps, overlaps, invalid times, and invalid amounts', () => {
  const state = base();
  state.tariffs[0].periods = [{ start: '00:00', end: '12:00', rate: '10' }];
  assert.match(validate(state).join(' '), /exactly once/);
  state.tariffs[0].periods.push({ start: '11:00', end: '00:00', rate: '10' });
  assert.match(validate(state).join(' '), /exactly once/);
  state.house.push({ start: '25:00', end: '00:00', share: '-1' });
  assert.match(validate(state).join(' '), /Household period 2/);
  assert.equal(segments('00:00', '00:00')[0][1], 1440);
});

test('annual usage is allocated by percentage and invalid totals are rejected', () => {
  const state = base();
  state.houseAnnualKwh = '3650';
  state.house = [
    { start: '00:00', end: '12:00', share: '25' },
    { start: '12:00', end: '00:00', share: '75' }
  ];
  state.tariffs[0].periods = [{ start: '00:00', end: '12:00', rate: '10' }, { start: '12:00', end: '00:00', rate: '30' }];
  assert.equal(calculate(state).tariffs[0].daily, 2.5);
  state.house[0].share = '20';
  assert.match(validate(state).join(' '), /percentages must add up to 100%/);
  state.houseAnnualKwh = '';
  assert.match(validate(state).join(' '), /annual household/);
});

test('migrates saved daily household usage without losing other inputs', () => {
  const previous = {
    house: [{ start: '00:00', end: '07:00', kwh: '2' }, { start: '07:00', end: '00:00', kwh: '10' }],
    cars: [{ name: 'Car', start: '00:00', end: '05:00', kwh: '8' }],
    tariffs: base().tariffs
  };
  const migrated = migrateHousehold(previous);
  assert.equal(Number(migrated.houseAnnualKwh), 4380);
  assert.deepEqual(migrated.house.map(item => item.share), ['16.6667', '83.3333']);
  assert.equal(migrated.house.reduce((sum, item) => sum + Number(item.share), 0), 100);
  assert.deepEqual(migrated.cars, previous.cars);
  assert.equal(calculate(migrated).dailyKwh, 20);
  const empty = migrateHousehold({ ...previous, house: [] });
  assert.equal(calculate(empty).dailyKwh, 8);
});
