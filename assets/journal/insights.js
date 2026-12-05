import { currentLanguage, t } from './i18n.js';
import { escape } from './ui.js';

function chips(label, values) {
  if (!values.length) return '';
  return `<div><dt>${t(label)}</dt><dd><ul class="chip-list">${values.map(value => `<li>${escape(value)}</li>`).join('')}</ul></dd></div>`;
}

function row(label, values) {
  if (!values.length) return '';
  const body = values.length === 1 ? escape(values[0]) :
    `<ul class="signal-list">${values.map(value => `<li>${escape(value)}</li>`).join('')}</ul>`;
  return `<div><dt>${t(label)}</dt><dd>${body}</dd></div>`;
}

export function extractedDetails(details) {
  if (!details) return '';
  const { emotions, triggers, wins, gratitude, gratitudeCount, topics, actions, recurringThemes,
    sentiment, distortions, thought, sayInstead, question } = details;
  const gratitudeValues = gratitude.length ? gratitude :
    gratitudeCount > 0 ? [t('{count} recorded', { count:gratitudeCount })] : [];
  const sentimentLabel = { positive:'Positive', negative:'Negative', neutral:'Neutral' }[sentiment];
  const fields = [
    row('Sentiment', sentimentLabel ? [t(sentimentLabel)] : []),
    chips('Emotions', emotions), row('Triggers', triggers), row('Wins', wins),
    row('Gratitude', gratitudeValues), chips('Topics', topics), row('Next steps', actions),
    chips('Recurring themes', recurringThemes.map(theme => theme[currentLanguage()])),
    row('Closing question', question ? [question] : []),
  ].join('');
  const patterns = distortions.map(item => `<div class="detail-note">
    ${item.type ? `<strong>${escape(item.type)}</strong>` : ''}
    ${item.quote ? `<blockquote>${escape(item.quote)}</blockquote>` : ''}
    ${item.reframe ? `<p>${escape(item.reframe)}</p>` : ''}
  </div>`).join('');
  const thoughtFields = [
    row('Automatic thought', thought.text ? [thought.text] : []),
    row('Thinking pattern', thought.distortion ? [thought.distortion] : []),
    row('Evidence for', thought.evidenceFor), row('Evidence against', thought.evidenceAgainst),
    row('Alternative thought', thought.alternative ? [thought.alternative] : []),
    row('Question', thought.question ? [thought.question] : []),
  ].join('');
  if (!fields && !patterns && !thoughtFields && !sayInstead.text) return '';
  return `<section class="extracted" aria-label="${t('Extracted details')}">
    <h4>${t('Extracted details')}</h4>
    ${fields ? `<dl class="detail-list">${fields}</dl>` : ''}
    ${patterns ? `<div class="detail-group"><h5>${t('Thinking patterns')}</h5>${patterns}</div>` : ''}
    ${thoughtFields ? `<div class="detail-group"><h5>${t('Thought record')}</h5><dl class="detail-list">${thoughtFields}</dl></div>` : ''}
    ${sayInstead.text ? `<div class="detail-group"><h5>${t('Try saying')}</h5>
      ${sayInstead.quote ? `<blockquote>${escape(sayInstead.quote)}</blockquote>` : ''}<p>${escape(sayInstead.text)}</p></div>` : ''}
  </section>`;
}
