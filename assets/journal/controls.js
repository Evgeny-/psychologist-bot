import { escape } from './ui.js';
import { t } from './i18n.js';

const icons = {
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  voice: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M6 11v1a6 6 0 0 0 12 0v-1m-6 7v3"/>',
  text: '<path d="M6 4h8l4 4v12H6zM9 12h6m-6 4h6m-1-12v4h4"/>',
  moon: '<path d="M20.9 13.35A9 9 0 1 1 10.65 3.1a7 7 0 0 0 10.25 10.25Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  sunrise: '<path d="M3 17h18M7 21h10M7.5 17a4.5 4.5 0 0 1 9 0ZM12 5v3M5 9l2 2m12-2-2 2"/><path fill="currentColor" stroke="none" d="M9 16a3 3 0 0 1 6 0Z"/>',
  daylight: '<circle cx="12" cy="12" r="4.3" fill="currentColor" stroke="none"/><path d="M12 2.7v2.1m0 14.4v2.1M2.7 12h2.1m14.4 0h2.1M5.4 5.4l1.5 1.5m10.2 10.2 1.5 1.5m0-13.2-1.5 1.5M6.9 17.1l-1.5 1.5"/>',
  sunset: '<path d="M3 19h18M6 22h12M13 16H5a4 4 0 0 1 8 0Z" fill="currentColor"/><path d="M17 3.5v6m-3-3h6m-3.1 6.3h.2"/>',
  midnight: '<path d="M18 16A7.5 7.5 0 1 1 8 6a6.1 6.1 0 0 0 10 10Z" fill="currentColor" stroke="none"/><path d="M17 3v6m-3-3h6m0 6h.1"/>',
  'mood-low': '<circle cx="12" cy="12" r="8.5"/><path d="M8.8 15.5a3.7 3.7 0 0 1 6.4 0M9 9.5h.1m5.8 0h.1"/>',
  'mood-mid': '<circle cx="12" cy="12" r="8.5"/><path d="M9.3 14.5h5.4M9 9.5h.1m5.8 0h.1"/>',
  'mood-high': '<circle cx="12" cy="12" r="8.5"/><path d="M8.8 13.2a3.7 3.7 0 0 0 6.4 0M9 9.5h.1m5.8 0h.1"/>',
  sliders: '<path d="M4 7h6m4 0h6M4 17h10m4 0h2"/><circle cx="12" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>',
  logout: '<path d="M10 5H5v14h5m5-12 5 5-5 5m5-5H9"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  back: '<path d="m13 5-7 7 7 7m-7-7h13"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M4 10h16M8.5 3.5v4m7-4v4"/>',
};

export function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
}

export function tabs(id, label, options, selected, panel) {
  return `<div class="segmented" id="${id}" role="tablist" aria-label="${escape(label)}">${options.map(([key, title]) =>
    `<button id="${id}-${key}" role="tab" data-tab-value="${key}" aria-controls="${panel}"
      aria-selected="${key === selected}" tabindex="${key === selected ? 0 : -1}">${escape(title)}</button>`
  ).join('')}</div>`;
}

export function updateIndicator(container) {
  const active = container.querySelector('[aria-selected="true"], [aria-current="page"]');
  if (!active) return;
  const previous = container.style.getPropertyValue('--indicator-w');
  if (!previous) container.classList.remove('animate-indicator');
  container.style.setProperty('--indicator-x', active.offsetLeft + 'px');
  container.style.setProperty('--indicator-w', active.offsetWidth + 'px');
  if (!previous) requestAnimationFrame(() => container.classList.add('animate-indicator'));
}

export function bindTabs(container, change) {
  const buttons = [...container.querySelectorAll('[role="tab"]')];
  function choose(button, focus) {
    if (focus) button.focus();
    if (button.getAttribute('aria-selected') === 'true') return;
    for (const other of buttons) {
      other.setAttribute('aria-selected', String(other === button));
      other.tabIndex = other === button ? 0 : -1;
    }
    updateIndicator(container);
    change(button.dataset.tabValue, button.id);
  }
  for (const [index, button] of buttons.entries()) {
    button.addEventListener('click', () => choose(button, false));
    button.addEventListener('keydown', event => {
      const match = { ArrowLeft:(index - 1 + buttons.length) % buttons.length,
        ArrowRight:(index + 1) % buttons.length, Home:0, End:buttons.length - 1 }[event.key];
      if (match === undefined) return;
      event.preventDefault();
      choose(buttons[match], true);
    });
  }
  updateIndicator(container);
  document.fonts?.ready.then(() => updateIndicator(container));
}

export function select(id, name, options, selected, compact = false) {
  const value = String(selected);
  const active = options.find(([key]) => String(key) === value);
  const label = active?.[2] ?? active?.[1] ?? '';
  const menu = id + '-options';
  if (!HTMLElement.prototype.showPopover) {
    return `<select class="select-trigger select-native" id="${id}" aria-label="${escape(name)}">${options.map(([key,text]) =>
      `<option value="${escape(key)}" ${String(key) === value ? 'selected' : ''}>${escape(text)}</option>`).join('')}</select>`;
  }
  return `<journal-select class="select-control${compact ? ' select-compact' : ''}" id="${id}" value="${escape(value)}">
    <button class="select-trigger" id="${id}-button" type="button" role="combobox" aria-label="${escape(name)}"
      aria-haspopup="listbox" aria-expanded="false" aria-controls="${menu}"><span>${escape(label)}</span>${icon('down')}</button>
    <div class="select-menu" id="${menu}" role="listbox" aria-label="${escape(name)}" popover="auto">
      ${options.map(([key, text, label], index) => `<div class="select-option" id="${menu}-${index}" role="option"
        aria-selected="${String(key) === value}" data-value="${escape(key)}" data-label="${escape(label ?? text)}"><span>${escape(text)}</span>${icon('check')}</div>`).join('')}
    </div>
  </journal-select>`;
}

class JournalSelect extends HTMLElement {
  get value() { return this.getAttribute('value') ?? ''; }

  focus(options) { this.trigger?.focus(options); }

  connectedCallback() {
    // When parsing markup, child nodes may arrive after connectedCallback.
    queueMicrotask(() => { if (this.isConnected && !this.trigger) this.bind(); });
  }

  bind() {
    this.trigger = this.querySelector('.select-trigger');
    this.menu = this.querySelector('.select-menu');
    this.options = [...this.menu.querySelectorAll('[role="option"]')];
    this.buttonText = this.trigger.querySelector('span');
    this.trigger.addEventListener('click', () => this.open ? this.close() : this.show());
    this.trigger.addEventListener('keydown', event => this.handleKey(event));
    this.menu.addEventListener('pointermove', event => {
      const row = event.target.closest('[role="option"]');
      const index = this.options.indexOf(row);
      if (index >= 0) this.highlight(index, false);
    });
    this.menu.addEventListener('click', event => {
      const row = event.target.closest('[role="option"]');
      if (row) this.choose(row);
    });
    this.menu.addEventListener('toggle', event => {
      if (event.newState === 'closed') this.updateExpanded(false);
    });
  }

  get open() { return this.trigger?.getAttribute('aria-expanded') === 'true'; }

  get selectedIndex() { return Math.max(0, this.options.findIndex(row => row.dataset.value === this.value)); }

  updateExpanded(open) {
    this.trigger.setAttribute('aria-expanded', String(open));
    if (!open) this.trigger.removeAttribute('aria-activedescendant');
  }

  show(index = this.selectedIndex) {
    if (!this.options.length || this.open) return;
    this.menu.showPopover();
    this.updateExpanded(true);
    this.place();
    this.highlight(index);
  }

  close() {
    if (this.menu.matches(':popover-open')) this.menu.hidePopover();
    this.updateExpanded(false);
  }

  place() {
    const rect = this.trigger.getBoundingClientRect();
    const menuWidth = Math.min(innerWidth - 24, Math.max(rect.width, this.menu.scrollWidth));
    const maxHeight = Math.min(256, Math.max(innerHeight - rect.bottom - 12, rect.top - 12));
    this.menu.style.width = menuWidth + 'px';
    this.menu.style.maxHeight = maxHeight + 'px';
    const below = innerHeight - rect.bottom >= Math.min(this.menu.scrollHeight + 10, maxHeight);
    this.menu.style.top = (below ? rect.bottom + 5 : Math.max(8, rect.top - this.menu.offsetHeight - 5)) + 'px';
    this.menu.style.left = Math.max(8, Math.min(rect.left, innerWidth - menuWidth - 8)) + 'px';
  }

  highlight(index, scroll = true) {
    this.active = Math.max(0, Math.min(this.options.length - 1, index));
    const target = this.options[this.active];
    if (!target) return;
    this.trigger.setAttribute('aria-activedescendant', target.id);
    for (const option of this.options) option.classList.toggle('highlighted', option === target);
    if (scroll) {
      const row = target.getBoundingClientRect();
      const bounds = this.menu.getBoundingClientRect();
      if (row.top < bounds.top) this.menu.scrollTop -= bounds.top - row.top + 6;
      if (row.bottom > bounds.bottom) this.menu.scrollTop += row.bottom - bounds.bottom + 6;
    }
  }

  choose(row) {
    const value = row.dataset.value;
    const changed = this.value !== value;
    this.setAttribute('value', value);
    this.buttonText.textContent = row.dataset.label;
    for (const option of this.options) option.setAttribute('aria-selected', String(option === row));
    this.close();
    this.trigger.focus({ preventScroll:true });
    if (changed) this.dispatchEvent(new Event('change', { bubbles:true }));
  }

  handleKey(event) {
    const key = event.key;
    if (key === 'Escape' || key === 'Tab') {
      if (this.open) {
        this.close();
        if (key === 'Escape') event.preventDefault();
      }
      return;
    }
    const last = this.options.length - 1;
    const offset = { ArrowDown:1, ArrowUp:-1 }[key];
    if (offset || key === 'Home' || key === 'End') {
      event.preventDefault();
      const index = key === 'Home' ? 0 : key === 'End' ? last : this.open ? this.active + offset : this.selectedIndex + offset;
      if (this.open) this.highlight(index); else this.show(index);
    } else if (this.open && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      this.choose(this.options[this.active]);
    } else if (key.length === 1 && key !== ' ' && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const time = performance.now();
      this.typed = (time - (this.typedAt || 0) < 650 ? this.typed : '') + key.toLocaleLowerCase();
      this.typedAt = time;
      const match = this.options.findIndex(row => row.textContent.trim().toLocaleLowerCase().startsWith(this.typed));
      if (match >= 0) {
        if (this.open) this.highlight(match); else this.show(match);
      }
    }
  }
}

customElements.define('journal-select', JournalSelect);

export function checkbox(id, label, checked) {
  return `<label class="check-control" for="${id}">
    <input id="${id}" type="checkbox" ${checked ? 'checked' : ''}>
    <span class="check-box" aria-hidden="true">${icon('check')}</span><span>${escape(label)}</span>
  </label>`;
}

export function navigationLink(href, text, attributes = '') {
  return `<a class="route-action" href="${escape(href)}" ${attributes}><span>${escape(text)}</span>${icon('chevron')}</a>`;
}

export function bindLanguage(slot, lang, label, onChange) {
  slot.innerHTML = select('language', label, [['en','English','EN'],['ru','Русский','RU']], lang, true);
  slot.querySelector('#language').addEventListener('change', event => onChange(event.target.value));
}

export function bindPreferences(trigger, panel) {
  let motion;
  function show(open) {
    if (open === (trigger.getAttribute('aria-expanded') === 'true')) return;
    trigger.setAttribute('aria-expanded', String(open));
    panel.inert = !open;
    motion?.cancel();
    if (open) panel.hidden = false;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panel.hidden = !open;
      return;
    }
    const closed = { opacity:0, transform:'translateY(-5px) scale(.96)' };
    const shown = { opacity:1, transform:'translateY(0) scale(1)' };
    motion = panel.animate(open ? [closed, shown] : [shown, closed], {
      duration:open ? 190 : 130, easing:'cubic-bezier(.2,.8,.2,1)', fill:'both',
    });
    motion.onfinish = () => { if (!open) panel.hidden = true; };
  }
  const isOpen = () => trigger.getAttribute('aria-expanded') === 'true';
  trigger.innerHTML = icon('sliders');
  panel.querySelector('#signout').insertAdjacentHTML('beforeend', icon('logout'));
  trigger.addEventListener('click', () => show(!isOpen()));
  document.addEventListener('pointerdown', event => {
    if (isOpen() && !panel.contains(event.target) && !trigger.contains(event.target)) show(false);
  });
  document.addEventListener('focusin', event => {
    if (isOpen() && !panel.contains(event.target) && event.target !== trigger) show(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || !isOpen()) return;
    show(false);
    trigger.focus();
  });
}

export function bindTheme(button, onChange = () => {}) {
  function sync() {
    const dark = document.documentElement.dataset.theme === 'dark';
    const label = t(dark ? 'Switch to light appearance' : 'Switch to dark appearance');
    const text = button.classList.contains('preferences-action') ? `<span>${escape(t(dark ? 'Light appearance' : 'Dark appearance'))}</span>` : '';
    button.innerHTML = text + icon(dark ? 'sun' : 'moon');
    button.setAttribute('aria-label', label);
    button.title = label;
  }

  button.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('journal-appearance', theme); } catch { /* Optional preference. */ }
    document.documentElement.dataset.theme = theme;
    sync();
    onChange();
  });
  sync();
  return sync;
}
