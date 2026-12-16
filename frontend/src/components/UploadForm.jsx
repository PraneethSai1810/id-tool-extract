import { useRef, useState } from "react";

export default function UploadForm({ onFilesSelected, disabled, progress }) {
  const inputRef = useRef(null);
  const [selectedFiles, setSelectedFiles] = useState([]);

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
    <div className="w-full flex flex-col gap-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.pdf"
        multiple
        disabled={disabled}
        onChange={handleFileChange}
        className="hidden"
      />

      <button
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        className="w-full py-4 px-4 text-lg font-medium rounded-xl border-2 border-dashed border-passport/40 text-passport active:bg-passport/5 disabled:border-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
      >
        {selectedFiles.length > 0 ? "+ Add more files" : "+ Choose ID files"}
      </button>

      {selectedFiles.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-black/5 bg-paper p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate">
            {selectedFiles.length} file{selectedFiles.length === 1 ? "" : "s"} selected
          </p>
          <ul className="flex max-h-40 flex-col gap-2 overflow-y-auto">
            {selectedFiles.map((file, index) => (
              <li
                key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                className="flex items-center justify-between gap-2 text-sm text-ink"
              >
                <span className="min-w-0 break-all">{file.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedFiles((current) =>
                      current.filter((_, fileIndex) => fileIndex !== index)
                    )
                  }
                  disabled={disabled}
                  aria-label={`Remove ${file.name}`}
                  className="shrink-0 rounded-lg px-2 py-1 text-stamp-red/70 active:bg-stamp-red/10 disabled:opacity-50"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        onClick={handleScan}
        disabled={disabled || selectedFiles.length === 0}
        className="w-full min-h-14 rounded-xl bg-passport py-4 text-lg font-semibold text-white shadow-sm transition-all active:bg-ink active:scale-[0.98] disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none"
      >
        {disabled
          ? "Scanning..."
          : `Scan ${selectedFiles.length} file${selectedFiles.length === 1 ? "" : "s"}`}
      </button>

      <p className="text-center text-sm text-slate/60" aria-live="polite">
        {progress
          ? `Processing ${progress.current} of ${progress.total}: ${progress.fileName}`
          : "Choose one or more files, then press Scan. Files are scanned one at a time."}
      </p>
    </div>
  );
}