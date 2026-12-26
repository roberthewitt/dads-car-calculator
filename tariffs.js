// Dated snapshots, not a live feed. Missing quote-specific values are deliberately blank.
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
    label: 'E.ON Next Drive Smart — quote needed',
    source: 'https://www.eonnext.com/tariffs/next-drive/smart',
    sourceLabel: 'E.ON Next Drive Smart',
    detail: 'Overnight rate checked 26 December 2026. Enter your quoted daytime rate and standing charge. Compatible EV or charger, smart meter and Direct Debit required. Additional smart-charging periods and bill credits are not included.',
    tariff: { name: 'E.ON Next Drive Smart', standing: '', periods: [{ start: '00:00', end: '06:00', rate: '6.5' }, { start: '06:00', end: '00:00', rate: '' }] }
  },
  {
    id: 'edf-goelectric',
    label: 'EDF GoElectric — quote needed',
    source: 'https://www.edfenergy.com/electric-cars/ev-tariffs/goelectric',
    sourceLabel: 'EDF GoElectric',
    detail: 'Overnight rate checked 26 December 2026. Enter your quoted daytime rate and standing charge. An EV charged at home and a compatible smart meter are required; exit fees may apply.',
    tariff: { name: 'EDF GoElectric', standing: '', periods: [{ start: '23:00', end: '06:00', rate: '6.66' }, { start: '06:00', end: '23:00', rate: '' }] }
  },
  {
    id: 'british-gas-ev-power',
    label: 'British Gas EV Power — quote needed',
    source: 'https://www.britishgas.co.uk/energy/ev-tariff.html',
    sourceLabel: 'British Gas EV Power',
    detail: 'Overnight rate checked 26 December 2026. Enter your quoted daytime rate and standing charge. An EV charged at home, smart meter and Direct Debit are required.',
    tariff: { name: 'British Gas EV Power', standing: '', periods: [{ start: '00:00', end: '05:00', rate: '9.5' }, { start: '05:00', end: '00:00', rate: '' }] }
  }
];

export function initialiseTariffChoices(state) {
  if (!Array.isArray(state.tariffChoices) || state.tariffChoices.length !== state.tariffs.length) {
    state.tariffChoices = state.tariffs.map(() => ({ selected: 'custom', drafts: {} }));
  }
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
