import { t } from './i18n.js';
import { navigationLink } from './controls.js';
import { api, enter, escape, fmt, formatted, pageTitle, timeStamp } from './ui.js';

let draft;

// The bot writes section markers like "== ПАТТЕРНЫ ==". Show them as headings when reading.
function sectionHeadings(text) {
  return text.replace(/^==\s*(.+?)\s*==\s*$/gm, (_match, title) => '## ' + title.charAt(0) + title.slice(1).toLocaleLowerCase());
}

export async function renderMemory(region, openDailySummaries) {
  region.innerHTML = pageTitle(t('Memory')) + `
    <p class="status-text" role="status">${t('Loading memory…')}</p>`;
  let state;
  try {
    state = await api('memory');
  } catch (error) {
    if (region.isConnected) region.querySelector('[role="status"]').textContent = error.message;
    return;
  }
  if (!region.isConnected) return;

  region.innerHTML = pageTitle(t('Memory')) + `
    <section class="text-panel" aria-labelledby="memory-title">
      <div class="section-head memory-head"><h2 id="memory-title">${t('Long-term memory')}</h2></div>
      <p class="memory-notice" role="status" hidden></p>
      <div class="memory-body"></div>
    </section>
    <section class="text-panel"><h2>${t('Latest daily recap')}</h2>
      ${state.recent ? `<p class="meta">${fmt(state.recent.date)}</p>${formatted(state.recent.summary)}
        ${navigationLink('#summaries',t('Open daily summaries'),'id="daily-summaries"')}` :
          `<p class="status-text">${t('No daily recap has been saved.')}</p>`}
    </section>`;
  region.querySelector('#daily-summaries')?.addEventListener('click', openDailySummaries);
  const head = region.querySelector('.memory-head');
  const body = region.querySelector('.memory-body');
  const notice = region.querySelector('.memory-notice');

  function showNotice(message) {
    notice.hidden = !message;
    notice.textContent = message;
  }

  function viewMemory(focus = false) {
    head.insertAdjacentHTML('beforeend', `<button class="quiet-button" type="button" data-edit-memory>${t('Edit')}</button>`);
    const edit = head.querySelector('[data-edit-memory]');
    edit.addEventListener('click', () => {
      draft = { content:state.longTerm.content, revision:state.longTerm.revision };
      editMemory(true);
    });
    const { longTerm, history } = state;
    body.innerHTML = `${longTerm.updatedAt ? `<p class="meta">${escape(t('Updated {date}', {date:timeStamp(longTerm.updatedAt)}))}</p>` : ''}
      ${longTerm.content ? formatted(sectionHeadings(longTerm.content)) : `<p class="status-text">${t('Long-term memory is empty.')}</p>`}
      ${history.length ? `<details class="memory-history"><summary>${t('Version history')}</summary>
        <ul>${history.map(version => `<li><button class="quiet-button" type="button" data-revision="${version.revision}">
          ${escape(t('Edit version from {date}', {date:timeStamp(version.updatedAt)}))}</button></li>`).join('')}</ul></details>` : ''}`;
    body.querySelector('.memory-history')?.addEventListener('click', async event => {
      const versionButton = event.target.closest('[data-revision]');
      if (!versionButton) return;
      versionButton.disabled = true;
      try {
        const version = await api('memory/history/' + versionButton.dataset.revision);
        if (!versionButton.isConnected) return;
        draft = { content:version.content, revision:state.longTerm.revision };
        editMemory(true);
      } catch (error) {
        if (versionButton.isConnected) showNotice(error.message);
      } finally {
        versionButton.disabled = false;
      }
    });
    if (focus) edit.focus();
  }

  function editMemory(focus = false) {
    head.querySelector('[data-edit-memory]')?.remove();
    showNotice('');
    body.innerHTML = `<form class="memory-form">
      <label class="visually-hidden" for="memory-content">${t('Edit long-term memory')}</label>
      <textarea id="memory-content" rows="12" maxlength="${state.maxLength}"></textarea>
      <div class="memory-conflict" role="status" hidden></div>
      <div class="memory-actions"><button class="primary" type="submit">${t('Save changes')}</button>
        <button class="quiet-button" type="button" data-cancel-memory>${t('Cancel')}</button></div>
    </form>`;
    const form = body.querySelector('form');
    const field = form.querySelector('textarea');
    const save = form.querySelector('[type="submit"]');
    const cancel = form.querySelector('[data-cancel-memory]');
    const conflict = form.querySelector('.memory-conflict');
    const currentDraft = draft;
    field.value = currentDraft.content;
    field.addEventListener('input', () => { currentDraft.content = field.value; });
    cancel.addEventListener('click', () => {
      draft = undefined;
      showNotice('');
      viewMemory(true);
    });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const submitted = { content:field.value, revision:currentDraft.revision };
      save.disabled = cancel.disabled = field.readOnly = true;
      let blocked = false;
      showNotice('');
      try {
        state = await api('memory', submitted);
        if (draft === currentDraft) draft = undefined;
        if (!form.isConnected) return;
        viewMemory(true);
        showNotice(t('Memory saved.'));
      } catch (error) {
        if (error.status === 409) {
          try {
            state = await api('memory');
            if (!form.isConnected) return;
            conflict.innerHTML = `<p>${t('Memory changed while you were editing.')}</p>
              <details><summary>${t('See the current memory')}</summary>
                ${state.longTerm.content ? formatted(state.longTerm.content) : `<p>${t('Long-term memory is empty.')}</p>`}</details>
              <button class="quiet-button" type="button">${t('Keep my draft')}</button>`;
            conflict.hidden = false;
            blocked = true;
            conflict.querySelector('button').addEventListener('click', () => {
              currentDraft.revision = state.longTerm.revision;
              conflict.hidden = true;
              save.disabled = false;
              field.focus();
            });
          } catch (refreshError) {
            if (form.isConnected) showNotice(refreshError.message);
          }
        } else if (form.isConnected) showNotice(error.message);
      } finally {
        if (form.isConnected) {
          save.disabled = blocked;
          cancel.disabled = field.readOnly = false;
        }
      }
    });
    if (focus) field.focus();
  }

  if (draft) editMemory();
  else viewMemory();
  enter(region);
}
