import { useRef, useState } from "react";

function formatFileSize(size) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function UploadForm({ onFilesSelected, disabled, progress }) {
  const inputRef = useRef(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const progressPercent = progress
    ? Math.round((progress.current / progress.total) * 100)
    : 0;

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = "";
    if (selected.length > 0) {
      setSelectedFiles((current) => [...current, ...selected]);
    }
  };

  const handleScan = () => {
    if (disabled || selectedFiles.length === 0) return;
    onFilesSelected(selectedFiles);
    setSelectedFiles([]);
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.pdf"
        multiple
        disabled={disabled}
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="rounded-2xl border border-dashed border-brass/50 bg-paper/70 p-4 sm:p-5">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="group flex min-h-24 w-full flex-col items-center justify-center gap-2 rounded-xl px-4 py-5 text-center transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-passport shadow-sm transition-transform group-hover:-translate-y-0.5">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14v4a2 2 0 002 2h10a2 2 0 002-2v-4"
              />
            </svg>
          </span>
          <span className="font-semibold text-ink">
            {selectedFiles.length > 0 ? "Add more documents" : "Choose ID documents"}
          </span>
          <span className="text-sm text-slate">
            Select several files at once; review them before scanning
          </span>
        </button>
        <p className="mt-2 text-center text-xs text-slate/80">
          JPG, PNG, WEBP, HEIC, or PDF · Up to 10 MB per file
        </p>
      </div>

      {selectedFiles.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-ink/10 bg-surface">
          <div className="flex items-center justify-between border-b border-ink/5 px-4 py-3">
            <p className="text-sm font-semibold text-ink">
              Ready to scan
            </p>
            <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-semibold text-slate">
              {selectedFiles.length} file{selectedFiles.length === 1 ? "" : "s"}
            </span>
          </div>
          <ul className="flex max-h-52 flex-col divide-y divide-ink/5 overflow-y-auto">
            {selectedFiles.map((file, index) => (
              <li
                key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-paper text-brass">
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
                      d="M7 3.75h6l4.25 4.5v12H7a2 2 0 01-2-2v-12a2.5 2.5 0 012-2.5zM13 4v5h4M8.5 13h7M8.5 16h7"
                    />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">
                    {file.name}
                  </span>
                  <span className="text-xs text-slate">
                    {formatFileSize(file.size)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedFiles((current) =>
                      current.filter((_, fileIndex) => fileIndex !== index)
                    )
                  }
                  disabled={disabled}
                  aria-label={`Remove ${file.name}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate transition-colors hover:bg-stamp-red/10 hover:text-stamp-red disabled:opacity-50"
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
        </div>
      )}

      {progress && (
        <div
          className="rounded-2xl bg-ink px-4 py-4 text-white shadow-sm"
          aria-live="polite"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-brass border-t-transparent" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">
                Scanning document {progress.current} of {progress.total}
              </span>
              <span className="block truncate text-xs text-white/65">
                {progress.fileName}
              </span>
            </span>
            <span className="text-sm font-semibold text-brass">
              {progressPercent}%
            </span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-brass transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleScan}
        disabled={disabled || selectedFiles.length === 0}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-passport px-5 py-4 text-base font-semibold text-white shadow-sm transition hover:bg-ink active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-slate disabled:shadow-none"
      >
        {disabled
          ? "Scanning..."
          : selectedFiles.length > 0
          ? `Scan ${selectedFiles.length} document${selectedFiles.length === 1 ? "" : "s"}`
          : "Select documents to continue"}
        {!disabled && selectedFiles.length > 0 && (
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5 12h14m-6-6l6 6-6 6"
            />
          </svg>
        )}
      </button>

      <p className="text-center text-xs text-slate">
        Each document is processed securely, one at a time.
      </p>
      <p className="rounded-xl border border-brass/20 bg-brass/5 px-3 py-3 text-xs leading-5 text-slate">
        <span className="font-semibold text-ink">DOB reminder:</span> If the
        full DOB is not available, the system will use 01/01/YYYY based on the
        year shown on the ID proof to calculate age. Please check before
        uploading.
      </p>
    </div>
  );
}