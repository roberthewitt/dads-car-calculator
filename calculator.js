export function timeToMinutes(value) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function segments(start, end) {
  const from = timeToMinutes(start);
  const to = timeToMinutes(end);
  if (from === null || to === null) return null;
  if (from === to) return [[0, 1440]];
  return from < to ? [[from, to]] : [[from, 1440], [0, to]];
}

function nonNegative(value) {
  return value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0;
}

export function migrateHousehold(state) {
  if ('houseAnnualKwh' in state) return state;
  const valid = state.house.every(item => nonNegative(item.kwh));
  const total = valid ? state.house.reduce((sum, item) => sum + Number(item.kwh), 0) : 0;
  let assigned = 0;
  const house = state.house.map((item, index) => {
    let share = '';
    if (valid) {
      share = total === 0 ? (index === 0 ? 100 : 0) :
        (index === state.house.length - 1 ? Math.round((100 - assigned) * 10000) / 10000 : Math.round(Number(item.kwh) / total * 1000000) / 10000);
      assigned += share;
    }
    return { start: item.start, end: item.end, share: String(share) };
  });
  if (!house.length) house.push({ start: '00:00', end: '00:00', share: '100' });
  return { ...state, houseAnnualKwh: valid ? String(total * 365) : '', house };
}

export function validate(state) {
  const errors = [];
  if (!nonNegative(state.houseAnnualKwh)) errors.push('Enter a non-negative annual household kWh value.');
  let validShares = true;
  for (const [index, item] of state.house.entries()) {
    if (!segments(item.start, item.end) || !nonNegative(item.share) || Number(item.share) > 100) {
      errors.push(`Household period ${index + 1} needs valid times and a percentage from 0 to 100.`);
      validShares = false;
    }
  }
  if (validShares && Math.abs(state.house.reduce((sum, item) => sum + Number(item.share), 0) - 100) > 0.000001) {
    errors.push('Household usage percentages must add up to 100%.');
  }
  state.cars.forEach((item, index) => {
    if (!segments(item.start, item.end) || !nonNegative(item.kwh)) {
      errors.push(`Car ${index + 1} needs valid times and a non-negative kWh value.`);
    }
  });
  state.tariffs.forEach((tariff, index) => {
    const name = tariff.name.trim() || `Tariff ${index + 1}`;
    if (!nonNegative(tariff.standing)) errors.push(`${name} needs a non-negative standing charge.`);
    const coverage = new Uint8Array(1440);
    let valid = true;
    for (const period of tariff.periods) {
      const ranges = segments(period.start, period.end);
      if (!ranges || !nonNegative(period.rate)) { valid = false; continue; }
      for (const [start, end] of ranges) {
        for (let minute = start; minute < end; minute++) coverage[minute]++;
      }
    }
    if (!valid) errors.push(`${name} needs valid times and non-negative rates.`);
    if (valid && coverage.some(count => count !== 1)) errors.push(`${name} rates must cover every minute of the day exactly once.`);
  });
  return errors;
}

export function calculate(state) {
  const errors = validate(state);
  if (errors.length) return { errors };
  const usage = [
    ...state.house.map(item => ({ ...item, kwh: Number(state.houseAnnualKwh) / 365 * Number(item.share) / 100 })),
    ...state.cars
  ];
  const dailyKwh = usage.reduce((sum, item) => sum + Number(item.kwh), 0);
  const tariffs = state.tariffs.map(tariff => {
    let energyPence = 0;
    for (const item of usage) {
      const usageSegments = segments(item.start, item.end);
      const duration = usageSegments.reduce((sum, [a, b]) => sum + b - a, 0);
      for (const period of tariff.periods) {
        for (const [a, b] of usageSegments) {
          for (const [c, d] of segments(period.start, period.end)) {
            energyPence += Math.max(0, Math.min(b, d) - Math.max(a, c)) / duration * Number(item.kwh) * Number(period.rate);
          }
        }
      }
    }
    const daily = (energyPence + Number(tariff.standing)) / 100;
    return { daily, yearly: daily * 365 };
  });
  return { errors, dailyKwh, tariffs };
}
