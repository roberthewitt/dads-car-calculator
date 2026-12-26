// Dated snapshots, not a live feed.
export const tariffPresets = [
  {
    id: 'octopus-go',
    label: 'Octopus Go',
    source: 'https://api.octopus.energy/v1/products/GO-VAR-22-10-14/?tariffs_active_at=2026-12-26T17%3A00%3A00Z',
    sourceLabel: 'Octopus product and Yorkshire rates',
    detail: 'Yorkshire (region M), monthly Direct Debit. Checked 26 December 2026. The API reports identical inclusive and exclusive VAT values; confirm VAT with Octopus. A compatible smart meter and EV are required. Rates may change.',
    tariff: { name: 'Octopus Go', standing: '60.8578', periods: [{ start: '00:30', end: '05:30', rate: '9.4' }, { start: '05:30', end: '00:30', rate: '33.0565' }] }
  },
  {
    id: 'flexible-octopus',
    label: 'Flexible Octopus',
    source: 'https://api.octopus.energy/v1/products/VAR-22-11-01/?tariffs_active_at=2026-12-26T17%3A00%3A00Z',
    sourceLabel: 'Flexible Octopus product and Yorkshire rates',
    detail: 'Yorkshire (region M), Direct Debit. Rates checked 26 December 2026; the API lists a change on 1 January 2027. Its inclusive and exclusive VAT values match; confirm VAT with Octopus.',
    tariff: { name: 'Flexible Octopus', standing: '60.8903', periods: [{ start: '00:00', end: '00:00', rate: '25.6028' }] }
  },
  {
    id: 'eon-next-drive-smart',
    label: 'E.ON Next Drive Smart — national estimate',
    source: 'https://www.bestchargers.co.uk/ev-tariffs/',
    sourceLabel: 'Best Chargers EV tariff comparison',
    detail: 'Best Chargers snapshot, checked 26 December 2026. Day rate and standing charge are national Direct Debit averages, not Yorkshire quotes. Confirm all rates and VAT with E.ON. Compatible EV or charger, smart meter and Direct Debit required. Extra smart-charging periods and bill credits are not included.',
    tariff: { name: 'E.ON Next Drive Smart', standing: '57', periods: [{ start: '00:00', end: '06:00', rate: '6.5' }, { start: '06:00', end: '00:00', rate: '35.19' }] }
  },
  {
    id: 'edf-goelectric',
    label: 'EDF GoElectric — national estimate',
    source: 'https://www.bestchargers.co.uk/ev-tariffs/',
    sourceLabel: 'Best Chargers EV tariff comparison',
    detail: 'Best Chargers snapshot, checked 26 December 2026. Day rate and standing charge are national Direct Debit averages, not Yorkshire quotes. Confirm all rates and VAT with EDF. An EV charged at home and a compatible smart meter are required; exit fees may apply.',
    tariff: { name: 'EDF GoElectric', standing: '60', periods: [{ start: '23:00', end: '06:00', rate: '6.66' }, { start: '06:00', end: '23:00', rate: '35.21' }] }
  },
  {
    id: 'british-gas-ev-power',
    label: 'British Gas EV Power — national estimate',
    source: 'https://www.bestchargers.co.uk/ev-tariffs/',
    sourceLabel: 'Best Chargers EV tariff comparison',
    detail: 'Best Chargers snapshot, checked 26 December 2026. Day rate and standing charge are national Direct Debit averages, not Yorkshire quotes. Confirm all rates and VAT with British Gas. An EV charged at home, smart meter and Direct Debit are required. Hive discounts are not included.',
    tariff: { name: 'British Gas EV Power', standing: '54', periods: [{ start: '00:00', end: '05:00', rate: '9.5' }, { start: '05:00', end: '00:00', rate: '36.90' }] }
  }
];

const previousIncompletePresets = {
  'eon-next-drive-smart': { name: 'E.ON Next Drive Smart', standing: '', periods: [{ start: '00:00', end: '06:00', rate: '6.5' }, { start: '06:00', end: '00:00', rate: '' }] },
  'edf-goelectric': { name: 'EDF GoElectric', standing: '', periods: [{ start: '23:00', end: '06:00', rate: '6.66' }, { start: '06:00', end: '23:00', rate: '' }] },
  'british-gas-ev-power': { name: 'British Gas EV Power', standing: '', periods: [{ start: '00:00', end: '05:00', rate: '9.5' }, { start: '05:00', end: '00:00', rate: '' }] }
};

export function initialiseTariffChoices(state) {
  if (!Array.isArray(state.tariffChoices) || state.tariffChoices.length !== state.tariffs.length) {
    state.tariffChoices = state.tariffs.map(() => ({ selected: 'custom', drafts: {} }));
  }
  state.tariffChoices.forEach((choice, index) => {
    for (const [id, previous] of Object.entries(previousIncompletePresets)) {
      const preset = tariffPresets.find(item => item.id === id);
      if (choice.selected === id && JSON.stringify(state.tariffs[index]) === JSON.stringify(previous)) {
        state.tariffs[index] = structuredClone(preset.tariff);
      }
      if (choice.drafts && JSON.stringify(choice.drafts[id]) === JSON.stringify(previous)) {
        choice.drafts[id] = structuredClone(preset.tariff);
      }
    }
  });
}

export function selectTariff(state, index, id) {
  const preset = tariffPresets.find(item => item.id === id);
  if (id !== 'custom' && !preset) return false;
  const choice = state.tariffChoices[index];
  if (!choice) return false;
  choice.drafts[choice.selected] = structuredClone(state.tariffs[index]);
  const fallback = preset ? preset.tariff : { name: 'Custom tariff', standing: '', periods: [{ start: '00:00', end: '00:00', rate: '' }] };
  state.tariffs[index] = structuredClone(choice.drafts[id] || fallback);
  choice.selected = id;
  return true;
}

export function isModifiedTariff(tariff, preset) {
  return JSON.stringify(tariff) !== JSON.stringify(preset.tariff);
}
