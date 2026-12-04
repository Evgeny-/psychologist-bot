import { translate } from './messages.js';

const forms = {
  en: {
    entries:{ one:'entry', other:'entries' }, days:{ one:'day', other:'days' },
    matches:{ one:'match', other:'matches' }, scored:{ one:'scored day', other:'scored days' },
  },
  ru: {
    entries:{ one:'запись', few:'записи', many:'записей', other:'записи' },
    days:{ one:'день', few:'дня', many:'дней', other:'дня' },
    matches:{ one:'совпадение', few:'совпадения', many:'совпадений', other:'совпадения' },
    scored:{ one:'день с оценками', few:'дня с оценками', many:'дней с оценками', other:'дня с оценками' },
  },
};

const cookieName = 'journal-language';
const supported = value => value === 'ru' || value === 'en';
let language = supported(document.documentElement.lang) ? document.documentElement.lang : 'en';
function saveLanguage(next) {
  const path = new URL('./', location.href).pathname;
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${cookieName}=${next}; Path=${path}; Max-Age=31536000; SameSite=Lax${secure}`;
}
if (!document.cookie.split(';').some(value => value.trim().startsWith(cookieName + '='))) {
  try {
    const preference = localStorage.getItem(cookieName);
    if (supported(preference)) {
      language = preference;
      saveLanguage(preference);
      localStorage.removeItem(cookieName);
    }
  } catch { /* Optional migration from the old setting. */ }
}

export function currentLanguage() { return language; }
export function locale() { return language === 'ru' ? 'ru-RU' : 'en-GB'; }

export function t(key, vars = {}) {
  return translate(language, key, vars);
}

export function count(key, n) {
  const noun = forms[language][key];
  const plural = new Intl.PluralRules(locale()).select(n);
  return n.toLocaleString(locale()) + ' ' + (noun[plural] || noun.other);
}

export function applyLanguage() {
  document.documentElement.lang = language;
  document.title = t('Journal name');
  for (const element of document.querySelectorAll('[data-i18n]')) element.textContent = t(element.dataset.i18n);
  for (const element of document.querySelectorAll('[data-i18n-label]')) element.setAttribute('aria-label', t(element.dataset.i18nLabel));
}

export function setLanguage(next) {
  if (!supported(next)) return;
  language = next;
  saveLanguage(language);
  applyLanguage();
}

applyLanguage();
