export default function ScannedList({ entries, onRemove }) {
  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-ink/15 bg-paper/50 px-5 py-8 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-brass shadow-sm">
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M7 4h10a2 2 0 012 2v12a2 2 0 01-2 2H7a2 2 0 01-2-2V6a2 2 0 012-2zm2 5h6m-6 4h6"
            />
          </svg>
        </span>
        <p className="mt-3 text-sm font-semibold text-ink">
          No documents scanned yet
        </p>
        <p className="mt-1 text-xs text-slate">
          Your extracted records will appear here.
        </p>
      </div>
    );
  }

  return (
    <section className="w-full" aria-label="Scanned documents">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-ink">Scanned records</h3>
          <p className="mt-0.5 text-xs text-slate">
            Review the details before finishing.
          </p>
        </div>
        <span className="rounded-full bg-stamp/10 px-3 py-1 text-xs font-semibold text-stamp">
          {entries.length} scanned
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {entries.map((entry, idx) => (
          <li
            key={idx}
            className="flex items-start gap-3 rounded-2xl border border-ink/10 bg-surface p-4 shadow-sm"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-paper text-sm font-semibold text-brass">
              {String(idx + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <span className="inline-flex rounded-full bg-passport/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-passport">
                {entry.document_type || "ID document"}
              </span>
              <p className="mt-2 break-words text-sm font-semibold text-ink">
                {[entry.title, entry.first_name, entry.last_name]
                  .filter(Boolean)
                  .join(" ") || "Name not detected"}
              </p>
              <p className="mt-1 text-xs text-slate">
                {entry.gender || "Gender unavailable"}
                <span className="px-1 text-brass">·</span>
                DOB {entry.dob || "—"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRemove(idx)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate transition-colors hover:bg-stamp-red/10 hover:text-stamp-red"
              aria-label={`Remove ${entry.first_name || "scanned"} record`}
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 6l12 12M18 6L6 18"
                />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}