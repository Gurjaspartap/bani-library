# Jaap Sahib

Open / for the library and /jaap-sahib for Jaap Sahib. Its source is [the original reader](https://jaap-sahib.codersingh5911.workers.dev/). The Gurmukhi comes from Purab and the spoken paath is Bhagat Ji’s recording from Gobind Sadan. English and glossary entries are study aids. The original estimates start partway through line 4 and include a repeated phrase near verse 12 and a clipped ending.

The three public/jaap-*.json files belong together. Word times count hundredths of a second from the beginning of this recording and correspond to whitespace tokens found in the glossary. Audio files are local and excluded from Git because redistribution permission is unverified. For a fresh personal checkout, copy audio/paath-v1.m4a and audio/jaap-sahib.mp3 from the original reader into public/ with the same filenames.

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
