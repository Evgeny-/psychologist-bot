import { createReadStream, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { gzipSync } from 'node:zlib';
import { wordForm, wordKey, wordLanguage } from '../src/journal/words.js';

const input = process.argv[2];
if (!input) throw new Error('Provide a directory containing ru_full.txt and en_full.txt.');
const output = new URL('../assets/journal/vocabulary-reference/', import.meta.url);

for (const language of ['ru', 'en'] as const) {
  const lines = createInterface({ input: createReadStream(join(input, language + '_full.txt')), crlfDelay: Infinity });
  const groups = new Map<string, { label: string; top: number; count: number }>();
  let total = 0;
  for await (const line of lines) {
    const split = line.lastIndexOf(' ');
    const form = wordForm(line.slice(0, split));
    const count = Number(line.slice(split + 1));
    if (split < 1 || !Number.isSafeInteger(count) || count <= 0 || wordLanguage(form) !== language) continue;
    const key = wordKey(form, language);
    if (!key) continue;
    total += count;
    const group = groups.get(key);
    if (!group) groups.set(key, { label: form, top: count, count });
    else {
      group.count += count;
      if (count > group.top) {
        group.top = count;
        group.label = form;
      }
    }
  }
  if (groups.size < 50_000 || total < 10_000_000) throw new Error('Incomplete source file for ' + language);
  const rows = [...groups].sort(([a, first], [b, second]) =>
    second.count - first.count || (a < b ? -1 : a === b ? 0 : 1)).slice(0, 50_000);
  const data = [String(total), ...rows.map(([key, group]) => [key, group.label, group.count].join('\t'))];
  writeFileSync(new URL(language + '.tsv.gz', output), gzipSync(data.join('\n') + '\n', { level: 9 }));
  console.log(language, total, rows.length);
}
