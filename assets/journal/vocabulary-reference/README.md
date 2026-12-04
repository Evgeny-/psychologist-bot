# Vocabulary reference counts

Based on [FrequencyWords](https://github.com/hermitdave/FrequencyWords/tree/525f9b560de45753a5ea01069454e72e9aa541c6/content/2018) by Hermit Dave, derived from [OpenSubtitles 2018](https://opus.nlpl.eu/OpenSubtitles-v2018.php). The adapted English and Russian frequency files in this directory are distributed under [Creative Commons Attribution-ShareAlike 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

The source files are `content/2018/en/en_full.txt` and `content/2018/ru/ru_full.txt` at commit `525f9b560de45753a5ea01069454e72e9aa541c6`. Regenerate the data with `npx tsx scripts/build-vocabulary-reference.ts <directory-containing-source-files>`.

The generator keeps word forms in the selected alphabet, normalizes case and apostrophes, folds Russian ё into е for comparison, and groups forms with Snowball. Each gzip file starts with the total number of accepted tokens from the full list, followed by the 50,000 most frequent groups as stem, most common source spelling, and count. The denominator includes accepted tokens outside the most frequent groups. The app uses subtitles as a conversational reference and computes the diary counts on the journal server.
