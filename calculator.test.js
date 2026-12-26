import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, segments, validate } from './calculator.js';

const tariff = (name, periods, standing = '0') => ({ name, standing, periods });
const flat = rate => [{ start: '00:00', end: '00:00', rate }];
const base = () => ({ house: [], cars: [], tariffs: [tariff('A', flat('20')), tariff('B', flat('30'))] });

test('flat rates include usage and daily standing charge', () => {
  const state = base();
  state.house.push({ start: '00:00', end: '00:00', kwh: '10' });
  state.tariffs[0].standing = '50';
  const result = calculate(state);
  assert.equal(result.dailyKwh, 10);
  assert.equal(result.tariffs[0].daily, 2.5);
  assert.equal(result.tariffs[0].yearly, 912.5);
  assert.equal(result.tariffs[1].daily, 3);
});

test('splits overnight household and car consumption across tariff periods', () => {
  const state = base();
  state.house.push({ start: '23:00', end: '01:00', kwh: '4' });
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
  state.house.push({ start: '25:00', end: '00:00', kwh: '-1' });
  assert.match(validate(state).join(' '), /Household 1/);
  assert.equal(segments('00:00', '00:00')[0][1], 1440);
});
