"use client";
import { useEffect, useRef, useState } from "react";
import { Flag, X } from "lucide-react";
type Context = { where?: string; text?: string; english?: string };
export default function IssueForm() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [context, set] = useState<Context>({});
  const [category, choose] = useState("Other");
  const [note, write] = useState("");
  const [result, status] = useState("");
  useEffect(() => {
    function show(event: MouseEvent) {
      const button =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>("[data-flag-line]")
          : null;
      if (!button) return;
      const row = button.closest("[data-line],p");
      const text =
        row?.querySelector("button[lang=pa]")?.textContent?.trim() ||
        row?.firstChild?.textContent?.trim();
      const english = row?.querySelector("[lang=en]")?.textContent?.trim();
      const part = document.querySelector<HTMLSelectElement>(
        'select[aria-label="Recording part"]',
      )?.selectedOptions[0]?.textContent;
      set({
        where: [window.location.pathname, part, button.dataset.flagLine]
          .filter(Boolean)
          .join(" · "),
        text,
        english,
      });
      choose(english ? "English meaning" : "Missing meaning");
      write("");
      status("");
      dialog.current?.showModal();
    }
    document.addEventListener("click", show); document.body.dataset.reports="ready";
    return () => {document.removeEventListener("click", show); delete document.body.dataset.reports;};
  }, []);
  const locationName = context.where || "Website";
  const body = [
    "Location: " + locationName,
    context.text && "Gurmukhi: " + context.text,
    context.english && "English: " + context.english,
    "",
    note.trim(),
  ]
    .filter((x) => x !== undefined)
    .join("\n");
  const url =
    "https://github.com/Gurjaspartap/bani-library/issues/new?" +
    new URLSearchParams({
      title: category + " · " + locationName,
      body,
    }).toString();
  return (
    <>
      <button
        type="button"
        className="report-site"
        onClick={() => {
          set({ where: window.location.pathname });
          choose("Other");
          write("");
          status("");
          dialog.current?.showModal();
        }}
      >
        <Flag size={14} />
        Flag issue
      </button>
      <dialog
        ref={dialog}
        className="issue-box"
        aria-labelledby="issue-heading"
        onClose={() => status("")}
      >
        <h2 id="issue-heading">Flag an issue</h2>
        <button
          type="button"
          className="dismiss"
          aria-label="Close report"
          onClick={() => dialog.current?.close()}
        >
          <X size={18} />
        </button>
        <b>{locationName}</b>
        {context.text && <blockquote lang="pa">{context.text}</blockquote>}
        {context.english && <p>{context.english}</p>}
        <label>
          Issue type
          <select value={category} onChange={(e) => choose(e.target.value)}>
            {[
              "English meaning",
              "Gurmukhi text",
              "Missing meaning",
              "Word definition",
              "Audio or timing",
              "Website problem",
              "Other",
            ].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          What needs attention?
          <textarea
            maxLength={700}
            value={note}
            onChange={(e) => write(e.target.value)}
            placeholder="Describe the issue. Include a suggested correction or source if you have one."
          />
        </label>
        <p>
          GitHub issues are public. Leave out personal details. Review your
          report in GitHub before submitting it. Sign-in is required to post.
        </p>
        <div>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(category + "\n" + body);
                status("Report copied.");
              } catch {
                status("Copy unavailable. Select the text manually.");
              }
            }}
          >
            Copy report
          </button>
          <a href={url} target="_blank" rel="noreferrer">
            Review on GitHub ↗
          </a>
        </div>
        <output>{result}</output>
      </dialog>
    </>
  );
}
