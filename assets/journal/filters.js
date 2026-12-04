import { icon, select } from './controls.js';
import { locale, t } from './i18n.js';
import { api, escape } from './ui.js';

export const defaultFilters = {
  source:'all', format:'all', moodOp:'any', moodValue:'', topic:'', emotion:'', gratitude:'any',
};

export function filterCount(values) {
  return ['source','format','moodOp','topic','emotion','gratitude']
    .filter(key => values[key] !== defaultFilters[key]).length;
}

const choices = {
  source:[['all','All sources'],['live','Telegram'],['archive','Imported']],
  format:[['all','All entry types'],['voice','Voice'],['text','Text']],
  moodOp:[['any','Any score'],['gt','Above'],['gte','At least'],['eq','Exactly'],['lte','At most'],['lt','Below']],
  gratitude:[['any','Any entry'],['with','Has gratitude'],['without','No recorded gratitude']],
};
let labelsRequest;

export function archiveFilters(values) {
  return `<details class="archive-filters">
    <summary class="quiet-button">${icon('sliders')}<span>${t('Filters')}</span><span class="filter-count" hidden></span></summary>
    <form class="filter-fields">
      <div class="filter-grid"></div>
      <div class="filter-actions"><button class="primary" type="submit">${t('Apply filters')}</button>
        <button class="quiet-button" type="button" data-reset-filters ${filterCount(values) ? '' : 'hidden'}>${t('Clear filters')}</button></div>
    </form>
  </details>`;
}

export function bindArchiveFilters(panel, initial, apply) {
  const form = panel.querySelector('form');
  const grid = panel.querySelector('.filter-grid');
  const counter = panel.querySelector('.filter-count');
  const reset = panel.querySelector('[data-reset-filters]');
  let labels;

  function field(key, label, value) {
    const id = 'filter-' + key;
    const button = HTMLElement.prototype.showPopover ? id + '-button' : id;
    const options = choices[key].map(([value, name]) => [value,t(name)]);
    return `<label for="${button}">${t(label)}</label>${select(id,t(label),options,value)}`;
  }

  function fillSuggestions() {
    if (!labels) return;
    for (const [field, values] of Object.entries(labels)) {
      const sorted = [...values].sort((a,b) => a.localeCompare(b, locale()));
      grid.querySelector('#filter-' + field).innerHTML = sorted.map(value => `<option value="${escape(value)}"></option>`).join('');
    }
  }

  function updateMood() {
    const value = grid.querySelector('#filter-moodValue');
    value.required = !(value.disabled = grid.querySelector('#filter-moodOp').value === 'any');
  }

  function updateCounter(values) {
    const count = filterCount(values);
    counter.hidden = reset.hidden = !count;
    counter.textContent = count;
  }

  function showFields(values) {
    grid.innerHTML = `
      <div class="archive-field">${field('source','Entry source',values.source)}</div>
      <div class="archive-field">${field('format','Entry type',values.format)}</div>
      <div class="archive-field"><div class="mood-fields">${field('moodOp','Mood',values.moodOp)}
        <input id="filter-moodValue" type="number" min="0" max="10" step="any" inputmode="decimal"
          value="${escape(values.moodValue)}" aria-label="${t('Mood score')}" placeholder="0–10"></div></div>
      ${[['topic','topics','Topic'],['emotion','emotions','Emotion']].map(([key,list,label]) =>
        `<div class="archive-field"><label for="filter-${key}">${t(label)}</label>
          <input id="filter-${key}" type="text" list="filter-${list}" value="${escape(values[key])}" maxlength="200" placeholder="${t('Any')}">
          <datalist id="filter-${list}"></datalist></div>`).join('')}
      <div class="archive-field">${field('gratitude','Gratitude',values.gratitude)}</div>`;
    fillSuggestions();
    updateMood();
    updateCounter(values);
  }

  showFields(initial);
  panel.addEventListener('toggle', async () => {
    if (!panel.open || labels) return;
    try {
      labelsRequest ??= api('entry-filters').catch(error => { labelsRequest = undefined; throw error; });
      labels = await labelsRequest;
      if (panel.isConnected) fillSuggestions();
    } catch { /* Saved labels are optional suggestions. */ }
  });
  form.addEventListener('change', event => { if (event.target.id === 'filter-moodOp') updateMood(); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries(Object.keys(defaultFilters).map(key => [key, grid.querySelector('#filter-' + key).value.trim()]));
    if (values.moodOp === 'any') values.moodValue = '';
    updateCounter(values);
    panel.open = false;
    panel.querySelector('summary').focus();
    apply(values);
  });
  reset.addEventListener('click', () => {
    showFields(defaultFilters);
    panel.querySelector('summary').focus();
    apply({ ...defaultFilters });
  });
}
