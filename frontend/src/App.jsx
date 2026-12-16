import { useState } from "react";
import UploadForm from "./components/UploadForm";
import ScannedList from "./components/ScannedList";
import { startGroup, finishGroup, extractIdDetails, getDownloadUrl } from "./api";

const WORKFLOW_STEPS = ["Create group", "Scan IDs", "Export CSV"];

function WorkflowSteps({ activeStep }) {
  return (
    <ol
      className="mb-5 grid grid-cols-3 gap-1 rounded-2xl border border-white/80 bg-surface/90 p-2 shadow-lg shadow-ink/5 backdrop-blur"
      aria-label="Workflow progress"
    >
      {WORKFLOW_STEPS.map((label, index) => {
        const step = index + 1;
        const current = step === activeStep;
        const complete = step < activeStep;

        return (
          <li
            key={label}
            aria-current={current ? "step" : undefined}
            className={`flex items-center justify-center gap-2 rounded-xl px-1.5 py-2.5 sm:justify-start sm:px-3 ${
              current ? "bg-ink text-white" : "text-slate"
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                current
                  ? "bg-brass text-ink"
                  : complete
                  ? "bg-stamp/10 text-stamp"
                  : "bg-paper text-slate"
              }`}
            >
              {complete ? (
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 12l4 4L19 6"
                  />
                </svg>
              ) : (
                step
              )}
            </span>
            <span className="text-[10px] font-semibold sm:text-xs">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function App() {
  // Basic password gate for private testing
  const [authenticated, setAuthenticated] = useState(
    sessionStorage.getItem("idscan_authenticated") === "true"
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState(false);

  const APP_PASSWORD = "NSVR@AnilKumar2026";

  const [tripId, setTripId] = useState(null);
  const [travelDate, setTravelDate] = useState("");
  const [entries, setEntries] = useState([]);
  const [startingGroup, setStartingGroup] = useState(false);
  const [showWakeMessage, setShowWakeMessage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(null);
  const [error, setError] = useState(null);
  const [lastFinishedTripId, setLastFinishedTripId] = useState(null);
  const [lastFinishedCount, setLastFinishedCount] = useState(0);

  const handleLogin = (e) => {
    e.preventDefault();

    if (password === APP_PASSWORD) {
      sessionStorage.setItem("idscan_authenticated", "true");
      setAuthenticated(true);
      setPassword("");
      setPasswordError(false);
    } else {
      setPasswordError(true);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("idscan_authenticated");
    setAuthenticated(false);
    setPassword("");
    setPasswordError(false);
    setShowPassword(false);
    setTripId(null);
    setTravelDate("");
    setEntries([]);
    setLastFinishedTripId(null);
    setLastFinishedCount(0);
    setError(null);
  };

 const handleStartGroup = async () => {
  setError(null);
  setLastFinishedTripId(null);
  setStartingGroup(true);
  setShowWakeMessage(false);

  // If the request takes more than 3 seconds,
  // Render is probably waking up from inactivity
  const wakeTimer = setTimeout(() => {
    setShowWakeMessage(true);
  }, 3000);

  try {
    const data = await startGroup(travelDate);

    setTripId(data.trip_id);
    setEntries([]);

  } catch (err) {
    setError("Couldn't start a new group. Check your connection and try again.");
    console.error(err);

  } finally {
    clearTimeout(wakeTimer);
    setStartingGroup(false);
    setShowWakeMessage(false);
  }
};

  const handleFilesSelected = async (files) => {
    if (files.length === 0) return;

    setLoading(true);
    setError(null);
    const failedFiles = [];
    let scannedCount = 0;

    try {
      for (const [index, file] of files.entries()) {
        setProcessingProgress({
          current: index + 1,
          total: files.length,
          fileName: file.name,
        });

        try {
          const data = await extractIdDetails(file, tripId);
          setEntries((prev) => [...prev, data]);
          scannedCount += 1;
        } catch (err) {
          const message =
            err.message?.includes("502") ||
            err.message?.includes("Couldn't extract details")
              ? "Couldn't read this ID clearly — try a sharper photo or better lighting."
              : err.message?.includes("Failed to fetch")
              ? "Connection issue — check your internet and try again."
              : "That scan failed. Try uploading it again.";
          failedFiles.push(`${file.name}: ${message}`);
          console.error(`Failed to scan ${file.name}`, err);
        }
      }

      if (failedFiles.length > 0) {
        setError(
          `${scannedCount} of ${files.length} files scanned. The following failed:\n${failedFiles.join("\n")}`
        );
      }
    } finally {
      setProcessingProgress(null);
      setLoading(false);
    }
  };

  const handleRemove = (idx) => {
    setEntries((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleFinishGroup = async () => {
    if (entries.length === 0 || loading) return;
    setError(null);

    try {
      await finishGroup(tripId);
      setLastFinishedTripId(tripId);
      setLastFinishedCount(entries.length);
      setTripId(null);
      setTravelDate("");
      setEntries([]);
    } catch (err) {
      setError("Couldn't finish the group. Try again.");
      console.error(err);
    }
  };

  const activeStep = lastFinishedTripId ? 3 : tripId ? 2 : 1;
  const formattedTravelDate = travelDate
    ? new Intl.DateTimeFormat(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(`${travelDate}T00:00:00`))
    : null;

  // Password screen
  if (!authenticated) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-4 py-10">
        <div
          className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-48 -left-32 h-96 w-96 rounded-full border border-brass/20"
          aria-hidden="true"
        />
        <div className="relative w-full max-w-md">
          <div className="mb-7 text-center text-white">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-brass/50 bg-white/5 font-display text-xl text-brass shadow-lg shadow-black/10">
              ID
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-brass">
              Private document workspace
            </p>
            <h1 className="mt-2 font-display text-4xl">ID Scan</h1>
            <p className="mt-2 text-sm text-white/65">
              A calm, secure way to organize travel documents.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-surface p-6 shadow-2xl shadow-black/20 sm:p-8">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-ink">Welcome back</h2>
              <p className="mt-1 text-sm text-slate">
                Enter your access password to continue.
              </p>
            </div>

            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError(false);
                  }}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-ink/10 bg-white px-4 py-3 pr-12 text-ink outline-none transition focus:border-brass"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate transition-colors hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 3l18 18M10.6 10.6a3 3 0 004.24 4.24M9.88 4.24A10.94 10.94 0 0112 4c5 0 9.27 3.11 11 7.5M6.61 6.61A11.83 11.83 0 001 11.5C2.73 15.89 7 19 12 19"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"
                      />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>

              {passwordError && (
                <p className="text-center text-sm font-medium text-stamp-red">
                  Incorrect password
                </p>
              )}

              <button
                type="submit"
                className="flex min-h-12 items-center justify-center rounded-xl bg-passport px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-ink active:scale-[0.99]"
              >
                Continue
              </button>
            </form>
          </div>
          <p className="mt-5 text-center text-xs text-white/50">
            Private access · Secure document workflow
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper">
      <header className="relative overflow-hidden bg-ink text-white">
        <div
          className="pointer-events-none absolute -right-20 -top-40 h-[26rem] w-[26rem] rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-4 -top-24 h-72 w-72 rounded-full border border-brass/20"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-5xl px-5 pb-24 pt-8 sm:px-8 sm:pb-28 sm:pt-10">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brass/50 bg-white/5 font-display text-lg text-brass">
                ID
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em]">
                  ID Scan
                </p>
                <p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-white/50">
                  Document workspace
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 transition hover:border-brass/50 hover:bg-white/10 hover:text-white"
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
                  d="M10 17l5-5-5-5m5 5H3m9-9h6a2 2 0 012 2v14a2 2 0 01-2 2h-6"
                />
              </svg>
              Log out
            </button>
          </div>

          <div className="mt-10 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brass">
              Identity, organized.
            </p>
            <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">
              Every detail, in its place.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/65 sm:text-base">
              Scan travel documents, review extracted details, and prepare a
              clean export for your group.
            </p>
          </div>
        </div>
      </header>

      <main className="relative mx-auto -mt-14 w-full max-w-3xl px-4 pb-10 sm:px-6 sm:pb-14">
        <WorkflowSteps activeStep={activeStep} />

        <section className="overflow-hidden rounded-3xl border border-ink/10 bg-surface shadow-xl shadow-ink/10">
          {!tripId ? (
            <div className="p-5 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brass">
                    Step 01 · Group setup
                  </p>
                  <h2 className="mt-2 font-display text-3xl text-ink">
                    Create a scan group
                  </h2>
                  <p className="mt-2 max-w-lg text-sm leading-6 text-slate">
                    Add a travel date if you’d like ages calculated for the
                    export. You can leave it blank.
                  </p>
                </div>
                <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-paper font-display text-xl text-brass sm:flex">
                  01
                </span>
              </div>

              <div className="mt-6 rounded-2xl bg-paper/75 p-4 sm:p-5">
                <label
                  htmlFor="travel-date"
                  className="text-sm font-semibold text-ink"
                >
                  Date of travel <span className="font-normal text-slate">(optional)</span>
                </label>
                <input
                  id="travel-date"
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  disabled={startingGroup}
                  className="mt-2 w-full rounded-xl border border-ink/10 bg-surface px-4 py-3 text-ink outline-none transition focus:border-brass"
                />
                <p className="mt-2 text-xs leading-5 text-slate">
                  Used to calculate each traveler’s age on the selected date.
                </p>
              </div>

              <button
                type="button"
                onClick={handleStartGroup}
                disabled={startingGroup}
                className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-passport px-5 py-4 text-base font-semibold text-white shadow-sm transition hover:bg-ink active:scale-[0.99] disabled:cursor-wait disabled:opacity-75"
              >
                {startingGroup ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Creating group...
                  </>
                ) : (
                  <>
                    Start new group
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
                  </>
                )}
              </button>

              {showWakeMessage && (
                <div className="mt-4 rounded-xl border border-brass/25 bg-brass/10 px-4 py-3 text-center">
                  <p className="text-sm font-semibold text-ink">
                    The service is waking up
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate">
                    It may take up to a minute after being inactive. Please keep
                    waiting.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-4 border-b border-ink/8 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brass">
                    Step 02 · Document review
                  </p>
                  <h2 className="mt-1 font-display text-2xl text-ink">
                    Scan your group
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-stamp/10 px-3 py-2 text-xs font-semibold text-stamp">
                    <span className="h-1.5 w-1.5 rounded-full bg-stamp" />
                    Group active
                  </span>
                  {formattedTravelDate && (
                    <span className="rounded-full bg-paper px-3 py-2 text-xs font-medium text-slate">
                      Travel · {formattedTravelDate}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-6 p-5 sm:p-8">
                <UploadForm
                  onFilesSelected={handleFilesSelected}
                  disabled={loading}
                  progress={processingProgress}
                />

                <ScannedList entries={entries} onRemove={handleRemove} />

                <div className="border-t border-ink/8 pt-5">
                  <button
                    type="button"
                    onClick={handleFinishGroup}
                    disabled={entries.length === 0 || loading}
                    className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-stamp px-5 py-4 text-base font-semibold text-white shadow-sm transition hover:bg-ink active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-slate disabled:shadow-none"
                  >
                    Finish group
                    {entries.length > 0 && (
                      <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs">
                        {entries.length}
                      </span>
                    )}
                  </button>
                  <p className="mt-3 text-center text-xs text-slate">
                    Review scanned records before closing this group.
                  </p>
                </div>
              </div>
            </>
          )}
        </section>

        {lastFinishedTripId && (
          <section className="mt-5 flex flex-col gap-4 rounded-3xl border border-stamp/20 bg-surface p-5 shadow-lg shadow-ink/5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-stamp/10 text-stamp">
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">Group complete</p>
                <p className="mt-1 text-xs text-slate">
                  {lastFinishedCount}{" "}
                  {lastFinishedCount === 1 ? "person" : "people"} scanned · Your
                  export is ready.
                </p>
              </div>
            </div>
            <a
              href={getDownloadUrl(lastFinishedTripId)}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-passport px-5 py-3 text-sm font-semibold text-white transition hover:bg-ink"
            >
              Download CSV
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
                  d="M12 4v12m0 0l-4-4m4 4l4-4M5 20h14"
                />
              </svg>
            </a>
          </section>
        )}

        {error && (
          <div
            className="mt-5 rounded-2xl border border-stamp-red/20 bg-surface px-4 py-4 text-stamp-red shadow-sm"
            role="alert"
          >
            <p className="whitespace-pre-line text-sm font-medium">{error}</p>
          </div>
        )}

        <footer className="mx-auto mt-7 max-w-xl px-2 text-center">
          <span className="mx-auto mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate shadow-sm">
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 3l8 3v5c0 5-3.4 8.2-8 10-4.6-1.8-8-5-8-10V6l8-3zm-3 9l2 2 4-4"
              />
            </svg>
          </span>
          <p className="text-xs leading-5 text-slate">
            ID details are processed for your booking. Photos are not stored;
            extracted data is removed automatically after download.
          </p>
        </footer>
      </main>
    </div>
  );
}

export default App;