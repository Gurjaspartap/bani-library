# Dasam Granth library

Open / to search the collection. Each selection has a directory in public/banis. Its manifest.json lists the digital pages, available definitions, audio paths relative to public/ or AUDIO_BASE_URL, source URLs, and the timing file for each part. Shared recordings are stored once. Ram Avtar and Krishna Avtar also appear within Chaubis Avtar.

- Numbered JSON files hold the original digital pages. The Read action keeps these separate from recording order.
- glossary.json contains suggested English senses for the selection. missing.json lists gaps. A matching word form does not establish the correct meaning for every occurrence.
- track-N.json holds the corresponding text, start and end in seconds, word positions in centiseconds, and the indexes of those words in the whitespace-separated line. Time starts over at zero for each recording. The two closing lines repeated by the Tav Prasad Savaiye reciter appear twice in playback.
- Jaap Sahib uses lines.json and word-times-cs.json, aligned to Kabaal Singh’s track 004. Run `node scripts/check-jaap.mjs` to verify timing coverage and word order without local audio.
- lib/coverage.json is the small index used on the library page.

## Sources and accuracy

The Gurmukhi source is the [Unicode archive](https://github.com/harpreetkhalsagtbit/dasamgranth-unicode-scrapped-data) used by the original reader. Pages may contain interleaved columns. The audio editions can omit or add lines. [Kabaal Singh](https://gurmatveechar.com/audio.php?f=%2FGurbani_Ucharan%2FKabaal_Singh_%28Hazoor_Sahib_wale%29%2FSri_Dasam_Granth_Sahib_%28Hazoor_Sahib_Bir%29&q=f) and [Baba Bhag Singh](https://gurmatveechar.com/audio.php?f=%2FGurbani_Ucharan%2FBaba_Bhag_Singh_%28Nanaksar_Wale%29&q=f) recitations are catalogued in scripts/recordings.json. The Benti Chaupai copy is clipped from track 79. Shastar Naam Mala audio ends after Paas. The remaining Tupak text is available in Read.

Tracks without forced alignment use estimates from text length, audio energy, chapter cuts and selected listening anchors. Long tracks can drift materially. Even speech-aligned words may need listening corrections. Use scripts/sections.mjs for chapter cuts and scripts/package-banis.mjs for anchor adjustments.

English suggestions include the original Jaap glossary, AI study drafts, and individual senses extracted and filtered from the [Kaikki Punjabi dictionary](https://kaikki.org/dictionary/Punjabi/index.html) by Wiktextract, from English Wiktionary contributors. Adapted Wiktionary entries are provided under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Check individual word history at https://en.wiktionary.org/wiki/ followed by the word. These are study aids pending review.

## Prepare locally

The prepared JSON files are already available. For a full regeneration on Windows, use Node 24, curl.exe and FFmpeg on PATH or set FFMPEG to its executable. Keep the three initial recording files described in reader.md. Track 004 is included by `scripts/fetch-paath.mjs`.

1. Run `node scripts/fetch-paath.mjs` to populate public/recordings. This skips previously downloaded tracks.
2. Run `node scripts/analyze.mjs` to cache audio levels. When replacing any file, regenerate its corresponding generated/levels/N.bin and derived clips.
3. Save the [Punjabi dataset](https://kaikki.org/dictionary/Punjabi/kaikki.org-dictionary-Punjabi.jsonl) as generated/punjabi.jsonl.
4. Run `npm.cmd run library:prepare` then `npm.cmd run library:check`. Review coverage and sample the playback before publishing.

## Local AI drafts

Ollama qwen3:8b processes the most common missing terms first. Results are local in generated/ai-drafts.json with one example per spelling. A null result indicates uncertainty. Inspect generated/glossary-progress.log and generated/glossary-errors.log for the background run.

Pause after the current batch with `New-Item -ItemType File -Path generated/pause-glossary`. To resume, remove that marker and run `node scripts/meanings.mjs`. Supply 24 as a final argument to limit a run to one batch. Previously attempted words are skipped.

Review each sense against its lines. Add accepted word-to-English pairs to scripts/glosses/<slug>.json, then run the prepare and check commands. Raw model output is deliberately separate from the published dictionaries.

## Speech-based timing

Run `python scripts/force-align.py --apply` from the root with CUDA PyTorch, TorchAudio, NumPy, uroman, regex and FFmpeg. The worker uses MMS_FA weights, skips Jaap Sahib, and saves original cues and proposed timings under generated/alignment. Without --apply it only creates proposals. The first run may download model weights. Clear the corresponding generated/alignment/*.npy cache before processing a changed recording. Run one worker at a time and wait until it finishes before rebuilding the library.

After alignment, run node scripts/check-library.mjs. This verifies cue structure, not pronunciation or accuracy. Review large shifts and low-confidence tracks by listening. In the player, pause at a line start, choose Sync lyrics and select that line. Corrections are saved in the current browser per recording and interpolate between marked lines. Reset sync clears them.
