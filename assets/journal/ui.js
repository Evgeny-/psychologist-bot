const icons = {
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  voice: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M6 11v1a6 6 0 0 0 12 0v-1m-6 7v3"/>',
  text: '<path d="M6 4h8l4 4v12H6zM9 12h6m-6 4h6m-1-12v4h4"/>',
  moon: '<path d="M20 15.6A8.2 8.2 0 1 1 8.4 4 8.2 8.2 0 0 0 20 15.6Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  back: '<path d="m13 5-7 7 7 7m-7-7h13"/>',
};

export function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
}

export function escape(text) {
  return String(text).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
}

const dateFormat = new Map();
export const dateFrom = iso => new Date(iso + 'T12:00:00Z');
export const isoFrom = date => date.toISOString().slice(0, 10);
export function plusDays(date, days) {
  return isoFrom(new Date(dateFrom(date).getTime() + days * 86_400_000));
}

export function fmt(date, options = { day:'numeric', month:'short', year:'numeric' }) {
  const key = JSON.stringify(options);
  if (!dateFormat.has(key)) dateFormat.set(key, new Intl.DateTimeFormat('en-GB', { ...options, timeZone:'UTC' }));
  return dateFormat.get(key).format(dateFrom(date));
}

export function dateSpan(start, end) {
  if (start === end) return fmt(start);
  const a = start.slice(0, 4) === end.slice(0, 4) ? fmt(start, { day:'numeric', month:'short' }) : fmt(start);
  return a + ' – ' + fmt(end);
}

export function timeStamp(value) {
  if (!value) return '';
  const date = new Date(value.replace(' ', 'T') + 'Z');
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('en-GB', {
    day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit',
  }).format(date);
}

export function head(title, subtitle = '') {
  return `<header class="page-head"><div><h1>${escape(title)}</h1>${subtitle ? `<p class="subtitle">${escape(subtitle)}</p>` : ''}</div></header>`;
}

export function select(id, name, options, selected) {
  return `<span class="select-wrap"><select id="${id}" aria-label="${escape(name)}">${options.map(([value, label]) =>
    `<option value="${escape(value)}"${String(value) === String(selected) ? ' selected' : ''}>${escape(label)}</option>`
  ).join('')}</select></span>`;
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

export function enter(element) {
  element.getAnimations().forEach(animation => animation.cancel());
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    element.animate([{ opacity:0, transform:'translateY(4px)' }, { opacity:1, transform:'translateY(0)' }], {
      duration:170, easing:'cubic-bezier(.22,.67,.29,1)', fill:'none',
    });
  }
}

export function plain(text) {
  return `<div class="prose plain">${escape(text)}</div>`;
}

/** Display the subset the bot uses for headings, quotes, and emphasis. */
export function formatted(text) {
  const blocks = String(text).trim().split(/\n\s*\n/);
  const inline = value => escape(value).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  return '<div class="prose">' + blocks.filter(Boolean).map(block => {
    const lines = block.split('\n').map(line => line.trimEnd());
    const heading = lines[0].match(/^#{1,6}\s+(.+)$/);
    const title = heading ? `<h3>${inline(heading[1])}</h3>` : '';
    if (heading) lines.shift();
    if (!lines.length) return title;
    if (lines.every(line => /^>\s?/.test(line))) {
      return title + `<blockquote>${lines.map(line => inline(line.replace(/^>\s?/, ''))).join('<br>')}</blockquote>`;
    }
    return title + `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('') + '</div>';
}

export async function api(path, body) {
  const init = body ? { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body) } : undefined;
  const response = await fetch('./api/' + path, init);
  if (response.status === 401) {
    location.replace(new URL('./', location.href));
    throw new Error('Your session expired.');
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error || 'The journal could not load this view.');
  }
  return response.json();
}

export function applyTheme() {
  let preference;
  try { preference = localStorage.getItem('journal-appearance'); } catch { /* Private browser mode. */ }
  if (preference !== 'light' && preference !== 'dark') preference = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = preference;
  return preference;
}

applyTheme();
const loginMessage = document.querySelector('#login-message');
if (loginMessage) {
  const status = new URLSearchParams(location.search).get('login');
  const message = {
    setup:'Telegram sign-in is being configured.',
    expired:'The sign-in link expired. Try again.',
    denied:'This Telegram account does not have access to this journal.',
    failed:'Telegram sign-in could not finish. Try again.',
  }[status];
  if (message) {
    loginMessage.textContent = message;
    loginMessage.hidden = false;
  }
}
