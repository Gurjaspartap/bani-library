# Jaap Sahib

Open /jaap-sahib to read along with Kabaal Singh Hazoor Sahib Wale, [Gurmat Veechar track 004](https://gurmatveechar.com/audios/Gurbani_Ucharan/Kabaal_Singh_%28Hazoor_Sahib_wale%29/Sri_Dasam_Granth_Sahib_%28Hazoor_Sahib_Bir%29/004--Kabaal.Singh.Hazoor.Sahib--Sri.Dasam.Granth.Sahib.Paath.Jaap.Sahib.mp3). The Gurmukhi comes from Purab via [the original reader](https://jaap-sahib.codersingh5911.workers.dev/). English and glossary entries are study aids.

The recording opens with a salutation before ੴ ਸਤਿਗੁਰ ਪ੍ਰਸਾਦਿ. Lines 2 and 3 stay in the printed order as text only. The timed recitation continues at line 4. The final verse is 199. The source MP3 is 18,064,841 bytes with SHA-256 `8e27cb276d64c7d2ce95dae74d73239866148daa5997a75f41f9c6f0a00da46b`.

Word times are absolute centiseconds for whitespace tokens in the glossary. Line starts and ends use seconds. The cues were generated with MMS forced alignment, with a separate pass for the opening. Word boundaries are approximate. Use **Sync lyrics** and select a line at the paused time to adjust playback locally. **Reset sync** clears that recording's corrections.

The editable source data lives in public/jaap-lines.json and public/jaap-word-times-cs.json. Run `npm run library:prepare` with the collection inputs to package these for the reader. Run `node scripts/check-jaap.mjs` to validate the packaged cues offline. See [hosting](hosting.md) for the optional mirror setting.

## Dasam Granth

The 21 selections include overlapping excerpts. To rebuild the page files and catalog, save [granth.json](https://jaap-sahib.codersingh5911.workers.dev/data/granth.json) in public/ and run `node scripts/prepare-granth.mjs`. It uses the page boundaries from Gurjaspartap/jaap-sahib and corrects several column breaks. The transcription still needs review.

The following Kabaal Singh recordings are local files excluded from Git. On a fresh checkout place these tracks under public/ using the names shown.

- [khalsa-mahima.mp3](https://gurmatveechar.com/audios/Gurbani_Ucharan/Kabaal_Singh_%28Hazoor_Sahib_wale%29/Sri_Dasam_Granth_Sahib_%28Hazoor_Sahib_Bir%29/057--Kabaal.Singh.Hazoor.Sahib--Sri.Dasam.Granth.Sahib.Paath.Khalsa.Mehima.mp3)
- [chandi-di-vaar.mp3](https://gurmatveechar.com/audios/Gurbani_Ucharan/Kabaal_Singh_%28Hazoor_Sahib_wale%29/Sri_Dasam_Granth_Sahib_%28Hazoor_Sahib_Bir%29/013--Kabaal.Singh.Hazoor.Sahib--Sri.Dasam.Granth.Sahib.Paath.Chandi.Di.Vaar.mp3)
- [zafarnama.mp3](https://gurmatveechar.com/audios/Gurbani_Ucharan/Kabaal_Singh_%28Hazoor_Sahib_wale%29/Sri_Dasam_Granth_Sahib_%28Hazoor_Sahib_Bir%29/080--Kabaal.Singh.Hazoor.Sahib--Sri.Dasam.Granth.Sahib.Paath.Zafarnama.mp3)

Run `node scripts/align.mjs` with FFmpeg on PATH to regenerate public/banis/<slug>/timings.json. The starts for Khalsa Mahima and the Zafarnama excerpt are approximate listening marks. Chandi Di Vaar uses listening anchors, line lengths and audio pauses. The audio omits or varies some headings. The full text view retains the transcription. Review estimates by ear before treating them as exact.

## Manual alignment at /import

Run `npm run dev` and visit localhost:3000/import.

1. Choose UTF-8 `.txt` bani text. Each nonempty row becomes a reading line.
2. Choose a local recording. Files are not uploaded.
3. Play the recording. Press **Mark line start** when the selected line begins. Selection advances automatically.
4. Click any line to select it. A timed line also seeks the recording. Retiming an earlier line removes its later timing marks.
5. Export the project JSON before leaving. Audio stays in its original file.
6. To resume, choose the original audio first, then open the exported JSON. File names must match; replacing audio clears timings.

Text, recording references, and recording-specific cues have separate types in `lib/bani.ts`. A cue lasts until the next cue; the last lasts to the end of playback. Unrecorded opening lines can be skipped by selecting the first audible line before marking. Pauses and explicit end times are future work.

The importer keeps the current project in memory and supports manual line timing only.
