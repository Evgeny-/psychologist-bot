import { bindLanguage, bindTheme } from './controls.js';
import { currentLanguage, setLanguage, t } from './i18n.js';

const status = new URLSearchParams(location.search).get('login');
const messages = {
  setup:'Telegram sign-in is being configured.',
  expired:'The sign-in link expired. Try again.',
  denied:'This Telegram account does not have access to this journal.',
  failed:'Telegram sign-in could not finish. Try again.',
};

const syncTheme = bindTheme(document.querySelector('#theme'));

function render() {
  syncTheme();
  bindLanguage(document.querySelector('#language-slot'), currentLanguage(), t('Language'), next => {
    setLanguage(next);
    render();
    document.querySelector('#language').focus();
  });
  const message = messages[status];
  if (message) {
    const node = document.querySelector('#login-message');
    node.textContent = t(message);
    node.hidden = false;
  }
}
render();
