import snowball from 'snowball-stemmers';

export type VocabularyLanguage = 'ru' | 'en';

const stemmers = { ru: snowball.newStemmer('russian'), en: snowball.newStemmer('english') };
const scripts = {
  ru: /^[а-я]+(?:[-'][а-я]+)*$/,
  en: /^[a-z]+(?:[-'][a-z]+)*$/,
};

export function wordForm(value: string) {
  return value.normalize('NFC').toLowerCase().replace(/’/g, "'").replace(/[‐‑]/g, '-');
}

export function wordLanguage(form: string): VocabularyLanguage | undefined {
  if (form.length > 50) return;
  if (scripts.ru.test(form.replace(/ё/g, 'е'))) return 'ru';
  if (scripts.en.test(form)) return 'en';
}

export function wordKey(form: string, language: VocabularyLanguage) {
  const normalized = form.replace(/ё/g, 'е');
  return normalized.includes('-') ? normalized : stemmers[language].stem(normalized);
}
