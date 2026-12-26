# Generate a reader draft

Use Node 24. Set OPENAI_API_KEY in .env.local at the project root. This command sends audio to OpenAI Whisper and text to gpt-4.1-mini for paid processing. BANI_MODEL overrides the study model. Keep the key server-side.

    npm.cmd run bani -- "public/khalsa-mahima.mp3"
    npm.cmd run bani -- "recording.mp3" "original.txt"

Use MP3, M4A or WAV below 24.9 MB. For longer recordings, compress first with ffmpeg -i original.wav -ac 1 -b:a 48k small.mp3 or process separate tracks. Each track uses its own clock.

Audio alone produces rough lines based on punctuation, pauses and a 14-word cap. For study, supply proofread UTF-8 Gurmukhi, one line per row, or a JSON array of strings or line objects. Existing verse, metre and English values are preferred. The script ignores old timestamps and aligns matching words in sequence. Missing lines have null times. Repetitions and differences in spelling can shift matches.

Under generated/ each input pair has a separate directory. Rerunning reuses the transcript and completed study batches. Use a new input name for a fresh run. Check review.json and compare the whole recording by ear before publishing. English and glossary entries are study suggestions. The existing Jaap glossary seeds exact token matches and can have different senses in another bani.

Pass lines.json, glossary.json and word-times-cs.json to Paath as lines, glossary and words. Line times use seconds. Word arrays use hundredths of a second in glossary-token order. Keep the original audio as the source. Generation does not publish or register a bani.
