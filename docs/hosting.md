# Hosting the reader

Deploy this Next.js project to [Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs). Keep the JSON files in the app. Use a dedicated [Cloudflare R2 bucket with a custom domain](https://developers.cloudflare.com/r2/buckets/public-buckets/) for recordings cleared for public distribution. Jaap Sahib streams track 004 directly from Gurmat Veechar by default. To use an approved mirror, set `JAAP_SAHIB_AUDIO_URL` to the full HTTPS URL of the same, untrimmed recording. The original `paath-v1.m4a` and `jaap-sahib.mp3` have different timings and are no longer used.

1. Upload approved recordings from `public/` to the bucket. Preserve the `recordings/` subfolder and the root filenames `khalsa-mahima.mp3`, `chandi-di-vaar.mp3` and `zafarnama.mp3`. Use `audio/mp4` for M4A and `audio/mpeg` for MP3. Each [selection manifest](collection.md) lists its audio paths.
2. Attach a custom domain such as `audio.example.com`. Set a cache rule for MP3 and M4A on that hostname. Use a new filename when replacing long-cached audio and update the matching reader source and timestamps together.
3. In the Vercel project's environment variables set `AUDIO_BASE_URL=https://audio.example.com` before building. If you used a bucket folder such as `v1`, include `/v1` in the base URL. Redeploy after changes. Leave the variable unset locally to play from `public/`. The URL is visible in the browser and must contain no secrets.
4. Check [range requests](https://developers.cloudflare.com/cache/reference/range-requests/) from PowerShell with the real hostname.

```powershell
curl.exe -sS -D - -o NUL -r 0-1023 https://audio.example.com/recordings/4.mp3
```

Look for HTTP 206 and a Content-Range beginning with `bytes 0-1023/`. Test a jump to a late verse before the whole file loads. Repeat the request and inspect `CF-Cache-Status` for a cache hit.

The audio files are ignored by Git. A local CLI deployment can still include files from public/, so deploy from a clean checkout with the hosted audio URL configured.
