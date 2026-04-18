"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";

type RecordSnapshot = {
  bestTimeMs: number;
  bestLapMs: number | null;
  sessions: number;
};

const STORAGE_KEY = "chrono-guinness-record";

function formatTime(ms: number) {
  const safeMs = Math.max(0, ms);
  const minutes = Math.floor(safeMs / 60000);
  const seconds = Math.floor((safeMs % 60000) / 1000);
  const centiseconds = Math.floor((safeMs % 1000) / 10);

  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}.${centiseconds.toString().padStart(2, "0")}`;
}

function getRecordLabel(bestTimeMs: number) {
  if (bestTimeMs >= 3_600_000) {
    return "Legende du temps";
  }

  if (bestTimeMs >= 600_000) {
    return "Titan des records";
  }

  if (bestTimeMs >= 60_000) {
    return "Pretendant au podium";
  }

  return "Premier essai";
}

export default function Home() {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const [records, setRecords] = useState<RecordSnapshot>({
    bestTimeMs: 0,
    bestLapMs: null,
    sessions: 0,
  });

  const startTimestampRef = useRef<number | null>(null);
  const elapsedBeforeRunRef = useRef(0);

  useEffect(() => {
    const rawRecords = window.localStorage.getItem(STORAGE_KEY);

    if (!rawRecords) {
      return;
    }

    try {
      const parsed = JSON.parse(rawRecords) as Partial<RecordSnapshot>;

      setRecords({
        bestTimeMs: parsed.bestTimeMs ?? 0,
        bestLapMs: parsed.bestLapMs ?? null,
        sessions: parsed.sessions ?? 0,
      });
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const tick = () => {
      if (startTimestampRef.current === null) {
        return;
      }

      setElapsedMs(elapsedBeforeRunRef.current + Date.now() - startTimestampRef.current);
    };

    tick();
    const interval = window.setInterval(tick, 10);

    return () => window.clearInterval(interval);
  }, [isRunning]);

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.code === "Space") {
      event.preventDefault();
      handleToggle();
    }

    if (event.key.toLowerCase() === "l") {
      handleLap();
    }

    if (event.key.toLowerCase() === "r") {
      handleReset();
    }
  });

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onKeyDown]);

  const totalHours = Math.floor(elapsedMs / 3_600_000);
  const crownRotation = elapsedMs / 60;

  const averageLap = useMemo(() => {
    if (laps.length === 0) {
      return null;
    }

    return Math.round(laps.reduce((sum, lap) => sum + lap, 0) / laps.length);
  }, [laps]);

  const longestLap = useMemo(() => {
    if (laps.length === 0) {
      return null;
    }

    return Math.max(...laps);
  }, [laps]);

  function persistRecords(nextRecords: RecordSnapshot) {
    setRecords(nextRecords);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextRecords));
  }

  function handleToggle() {
    if (isRunning) {
      elapsedBeforeRunRef.current = elapsedMs;
      setIsRunning(false);
      return;
    }

    startTimestampRef.current = Date.now();
    setIsRunning(true);
  }

  function handleLap() {
    if (!isRunning) {
      return;
    }

    const previousTotal = laps.reduce((sum, lap) => sum + lap, 0);
    const nextLap = elapsedMs - previousTotal;

    if (nextLap <= 0) {
      return;
    }

    const nextLaps = [nextLap, ...laps];
    setLaps(nextLaps);

    const nextBestLap =
      records.bestLapMs === null ? nextLap : Math.max(records.bestLapMs, nextLap);

    if (nextBestLap !== records.bestLapMs) {
      persistRecords({
        ...records,
        bestLapMs: nextBestLap,
      });
    }
  }

  function handleReset() {
    const completedTime = elapsedMs;
    const nextSessions = records.sessions + (completedTime > 0 ? 1 : 0);
    const nextBestTime = Math.max(records.bestTimeMs, completedTime);

    const sessionFastestLap = laps.length > 0 ? Math.max(...laps) : null;
    const nextBestLap =
      sessionFastestLap === null
        ? records.bestLapMs
        : records.bestLapMs === null
          ? sessionFastestLap
          : Math.max(records.bestLapMs, sessionFastestLap);

    if (completedTime > 0 || nextBestLap !== records.bestLapMs) {
      persistRecords({
        bestTimeMs: nextBestTime,
        bestLapMs: nextBestLap,
        sessions: nextSessions,
      });
    }

    startTimestampRef.current = null;
    elapsedBeforeRunRef.current = 0;
    setIsRunning(false);
    setElapsedMs(0);
    setLaps([]);
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(245,199,88,0.28),_transparent_26%),linear-gradient(135deg,_#041222_0%,_#0a2d4b_48%,_#07111f_100%)] text-slate-50">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-5 py-6 sm:px-8 lg:px-10">
        <section className="relative overflow-hidden rounded-[2rem] border border-white/12 bg-white/8 px-6 py-6 shadow-[0_24px_80px_rgba(3,10,19,0.42)] backdrop-blur-xl sm:px-8 sm:py-8">
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full border border-amber-300/30 bg-amber-300/10 blur-2xl"
            style={{ transform: `rotate(${crownRotation}deg)` }}
          />
          <div className="pointer-events-none absolute bottom-0 left-0 h-40 w-40 rounded-full bg-cyan-300/10 blur-3xl" />

          <div className="grid gap-8 lg:grid-cols-[1.45fr_0.9fr]">
            <div className="space-y-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.5em] text-amber-200/80">
                    Chrono
                  </p>
                  <h1 className="mt-3 max-w-xl font-[family-name:var(--font-display)] text-5xl leading-none sm:text-7xl">
                    Le chrono des records.
                  </h1>
                </div>

                <div className="rounded-full border border-amber-300/30 bg-amber-200/12 px-4 py-2 text-sm text-amber-100">
                  Niveau: {getRecordLabel(records.bestTimeMs)}
                </div>
              </div>

              <p className="max-w-2xl text-base leading-7 text-slate-200/82 sm:text-lg">
                Une interface pensée pour viser le temps maximum. Lance, stoppe, marque
                tes tours et conserve ton meilleur exploit comme dans une salle des
                records.
              </p>

              <div className="grid gap-4 md:grid-cols-[1.25fr_0.75fr]">
                <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/45 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:p-6">
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.35em] text-slate-300/75">
                    <span>Temps officiel</span>
                    <span>{isRunning ? "En direct" : "En pause"}</span>
                  </div>

                  <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-[linear-gradient(180deg,_rgba(255,255,255,0.08),_rgba(255,255,255,0.02))] p-5 shadow-[inset_0_1px_18px_rgba(255,255,255,0.06)]">
                    <div className="font-[family-name:var(--font-display)] text-[clamp(3.4rem,12vw,7.8rem)] leading-none tracking-[0.08em] text-amber-100">
                      {formatTime(elapsedMs)}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-300/80">
                      <span className="rounded-full bg-white/8 px-3 py-1">
                        Heures: {totalHours}
                      </span>
                      <span className="rounded-full bg-white/8 px-3 py-1">
                        Tours: {laps.length}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleToggle}
                      className="rounded-full bg-amber-300 px-6 py-3 font-semibold text-slate-950 transition hover:scale-[1.02] hover:bg-amber-200"
                    >
                      {isRunning ? "Pause" : "Start"}
                    </button>
                    <button
                      type="button"
                      onClick={handleLap}
                      disabled={!isRunning}
                      className="rounded-full border border-white/16 bg-white/8 px-6 py-3 font-semibold text-white transition hover:scale-[1.02] hover:bg-white/14 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Lap
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="rounded-full border border-rose-200/25 bg-rose-200/8 px-6 py-3 font-semibold text-rose-100 transition hover:scale-[1.02] hover:bg-rose-200/14"
                    >
                      Reset
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 text-xs uppercase tracking-[0.22em] text-slate-300/70">
                    <span className="rounded-full border border-white/10 px-3 py-1">Espace: start/pause</span>
                    <span className="rounded-full border border-white/10 px-3 py-1">L: tour</span>
                    <span className="rounded-full border border-white/10 px-3 py-1">R: reset</span>
                  </div>
                </div>

                <div className="grid gap-4">
                  <article className="rounded-[1.75rem] border border-white/10 bg-white/7 p-5">
                    <p className="text-xs uppercase tracking-[0.35em] text-cyan-100/70">
                      Hall of Records
                    </p>
                    <div className="mt-4 space-y-4">
                      <div>
                        <div className="text-sm text-slate-300/72">Meilleur temps</div>
                        <div className="font-[family-name:var(--font-display)] text-4xl text-amber-100">
                          {formatTime(records.bestTimeMs)}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-slate-300/72">Meilleur tour</div>
                        <div className="text-xl font-semibold text-white">
                          {records.bestLapMs === null ? "--:--.--" : formatTime(records.bestLapMs)}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-slate-300/72">Sessions terminees</div>
                        <div className="text-xl font-semibold text-white">{records.sessions}</div>
                      </div>
                    </div>
                  </article>

                  <article className="rounded-[1.75rem] border border-white/10 bg-slate-950/36 p-5">
                    <p className="text-xs uppercase tracking-[0.35em] text-cyan-100/70">
                      Analyse rapide
                    </p>
                    <div className="mt-4 grid gap-3">
                      <div className="rounded-2xl bg-white/6 p-4">
                        <div className="text-sm text-slate-300/72">Tour le plus long</div>
                        <div className="mt-2 text-2xl font-semibold text-white">
                          {longestLap === null ? "--:--.--" : formatTime(longestLap)}
                        </div>
                      </div>
                      <div className="rounded-2xl bg-white/6 p-4">
                        <div className="text-sm text-slate-300/72">Moyenne des tours</div>
                        <div className="mt-2 text-2xl font-semibold text-white">
                          {averageLap === null ? "--:--.--" : formatTime(averageLap)}
                        </div>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            </div>

            <aside className="rounded-[1.75rem] border border-white/10 bg-slate-950/45 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-cyan-100/70">
                    Tableau des tours
                  </p>
                  <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl text-white">
                    Derniers passages
                  </h2>
                </div>
                <div className="rounded-full bg-white/8 px-3 py-1 text-sm text-slate-200/80">
                  {laps.length} tours
                </div>
              </div>

              <div className="mt-5 max-h-[32rem] space-y-3 overflow-auto pr-1">
                {laps.length === 0 ? (
                  <div className="rounded-[1.5rem] border border-dashed border-white/12 bg-white/4 p-6 text-center text-slate-300/76">
                    Lance le chrono puis enregistre ton premier tour pour remplir le tableau.
                  </div>
                ) : (
                  laps.map((lap, index) => (
                    <div
                      key={`${lap}-${index}`}
                      className="flex items-center justify-between rounded-[1.35rem] border border-white/10 bg-white/5 px-4 py-4"
                    >
                      <div>
                        <div className="text-xs uppercase tracking-[0.3em] text-slate-300/65">
                          Tour {laps.length - index}
                        </div>
                        <div className="mt-1 text-sm text-slate-300/76">
                          {lap === longestLap ? "Performance dominante" : "Cadence enregistree"}
                        </div>
                      </div>
                      <div className="font-[family-name:var(--font-display)] text-3xl text-amber-100">
                        {formatTime(lap)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </aside>
          </div>
        </section>
      </div>
    </main>
  );
}
