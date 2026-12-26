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

export function validate(state) {
  const errors = [];
  for (const [label, items] of [['Household', state.house], ['Car', state.cars]]) {
    items.forEach((item, index) => {
      if (!segments(item.start, item.end) || !nonNegative(item.kwh)) {
        errors.push(`${label} ${index + 1} needs valid times and a non-negative kWh value.`);
      }
    });
  }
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
  const usage = [...state.house, ...state.cars];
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
