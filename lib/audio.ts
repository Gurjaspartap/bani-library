// Resolved on the server when the reader pages are built.
export function audioUrl(filename: string) {
  const base = process.env.AUDIO_BASE_URL?.trim().replace(/\/+$/, "") ?? "";
  return `${base}/${filename}`;
}
