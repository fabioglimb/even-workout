import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Button, Card, Dialog, Select, SwipeToDelete, TimePicker, useDrawerHeader } from "even-toolkit/web";
import { IcEditAdd } from "even-toolkit/web/icons/svg-icons";
import { useWorkoutContext } from "../contexts/WorkoutContext";
import { useTranslation } from "../hooks/useTranslation";
import type { RoutinePlanEntry } from "../types/workout";

/** Monday-first order of Date.getDay() values. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

function dayLabel(day: number, lang: string): string {
  // 2024-01-07 was a Sunday: +day gives the weekday we want.
  const date = new Date(2024, 0, 7 + day);
  return date.toLocaleDateString(lang, { weekday: "short" }).replace(".", "");
}

function toTimeKey(value: { hour: number; minute: number }): string {
  return `${String(value.hour).padStart(2, "0")}:${String(value.minute).padStart(2, "0")}`;
}

function parseTimeKey(value: string): { hour: number; minute: number } {
  const [h, m] = value.split(":").map(Number);
  return { hour: Number.isFinite(h) ? h! : 7, minute: Number.isFinite(m) ? m! : 0 };
}

function describeDays(days: number[], lang: string, t: (k: string) => string): string {
  const set = new Set(days);
  if (set.size === 7) return t("routines.everyDay");
  if (set.size === 5 && WEEKDAYS.every((d) => set.has(d))) return t("routines.weekdays");
  return WEEK_ORDER.filter((d) => set.has(d)).map((d) => dayLabel(d, lang)).join(" ");
}

function DayChips({ value, onChange, lang }: { value: number[]; onChange: (days: number[]) => void; lang: string }) {
  return (
    <div className="flex gap-1">
      {WEEK_ORDER.map((d) => {
        const on = value.includes(d);
        return (
          <Button
            key={d}
            size="sm"
            variant={on ? "highlight" : "secondary"}
            className="flex-1 px-0 justify-center"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== d) : [...value, d])}
          >
            {dayLabel(d, lang).slice(0, 2)}
          </Button>
        );
      })}
    </div>
  );
}

export default function Routines() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { t, lang } = useTranslation();
  const { routines, allWorkouts, routinePlan, addPlanEntry, updatePlanEntry, removePlanEntry, startWorkout } = useWorkoutContext();

  const [editing, setEditing] = useState<RoutinePlanEntry | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [workoutId, setWorkoutId] = useState("");
  const [days, setDays] = useState<number[]>(EVERY_DAY);
  const [time, setTime] = useState({ hour: 7, minute: 30 });
  const [timeOpen, setTimeOpen] = useState(false);

  function openAdd(id?: string) {
    setEditing(null);
    setWorkoutId(id ?? routines[0]?.id ?? allWorkouts[0]?.id ?? "");
    setDays(EVERY_DAY);
    setTime({ hour: 7, minute: 30 });
    setDialogOpen(true);
  }

  function openEdit(entry: RoutinePlanEntry) {
    setEditing(entry);
    setWorkoutId(entry.workoutId);
    setDays(entry.weekdays);
    setTime(parseTimeKey(entry.time));
    setDialogOpen(true);
  }

  // /routines?add=<workoutId> opens the dialog (from the workout detail screen).
  useEffect(() => {
    const add = params.get("add");
    if (add) {
      openAdd(add);
      params.delete("add");
      setParams(params, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useDrawerHeader({
    title: t("routines.title"),
    right: (
      <Button size="sm" onClick={() => openAdd()} aria-label={t("routines.addToPlan")}>
        <IcEditAdd width={16} height={16} />
      </Button>
    ),
  });

  function save() {
    if (!workoutId || days.length === 0) return;
    if (editing) updatePlanEntry({ ...editing, workoutId, weekdays: days, time: toTimeKey(time) });
    else addPlanEntry(workoutId, days, toTimeKey(time));
    setDialogOpen(false);
  }

  const plan = useMemo(
    () => [...routinePlan]
      .map((entry) => ({ entry, workout: allWorkouts.find((w) => w.id === entry.workoutId) }))
      .filter((x) => x.workout)
      .sort((a, b) => a.entry.time.localeCompare(b.entry.time)),
    [routinePlan, allWorkouts],
  );

  return (
    <div className="px-3 pt-2 pb-8 flex flex-col gap-3">
      <p className="text-[11px] tracking-[-0.11px] text-text-dim uppercase px-1 mt-1">{t("routines.weeklyPlan")}</p>
      <Card className="flex flex-col gap-2">
        {plan.length === 0 ? (
          <div className="flex flex-col gap-3">
            <p className="text-[13px] tracking-[-0.13px] text-text-dim">{t("routines.emptyPlan")}</p>
            <Button size="sm" onClick={() => openAdd()}>{t("routines.addToPlan")}</Button>
          </div>
        ) : plan.map(({ entry, workout }) => (
          <SwipeToDelete key={entry.id} onDelete={() => removePlanEntry(entry.id)}>
            <button
              type="button"
              className="w-full text-left rounded-[6px] border border-border bg-surface-light px-4 py-3 flex items-center gap-3 cursor-pointer"
              onClick={() => openEdit(entry)}
            >
              <span className="text-[15px] tracking-[-0.15px] text-text w-12 shrink-0">{entry.time}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] tracking-[-0.15px] text-text truncate">{workout!.title}</span>
                <span className="block text-[11px] tracking-[-0.11px] text-text-dim mt-1">
                  {describeDays(entry.weekdays, lang, t)} · {workout!.estimatedMinutes} min
                </span>
              </span>
            </button>
          </SwipeToDelete>
        ))}
      </Card>

      <p className="text-[11px] tracking-[-0.11px] text-text-dim uppercase px-1 mt-2">{t("routines.short")}</p>
      {routines.map((r) => (
        <Card key={r.id} className="flex flex-col gap-3">
          <button type="button" className="text-left cursor-pointer" onClick={() => navigate(`/workout/${r.id}`)}>
            <p className="text-[17px] tracking-[-0.17px] text-text">{r.title}</p>
            <p className="text-[13px] tracking-[-0.13px] text-text-dim mt-1">
              {r.estimatedMinutes} min · {r.exercises.length} {t("routines.moves")} · {r.target}
            </p>
          </button>
          <div className="flex gap-2">
            <Button size="sm" variant="highlight" className="flex-1" onClick={() => { startWorkout(r.id); navigate(`/workout/${r.id}/active`); }}>
              {t("routines.start")}
            </Button>
            <Button size="sm" className="flex-1" onClick={() => openAdd(r.id)}>
              {t("routines.addToPlan")}
            </Button>
          </div>
        </Card>
      ))}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title={editing ? t("routines.editSlot") : t("routines.addToPlan")}>
        <div className="flex flex-col gap-3">
          <div>
            <p className="text-[11px] tracking-[-0.11px] text-text-dim mb-1.5 uppercase">{t("routines.what")}</p>
            <Select
              value={workoutId}
              onValueChange={setWorkoutId}
              options={allWorkouts.map((w) => ({ value: w.id, label: `${w.title} · ${w.estimatedMinutes} min` }))}
            />
          </div>
          <div>
            <p className="text-[11px] tracking-[-0.11px] text-text-dim mb-1.5 uppercase">{t("routines.days")}</p>
            <DayChips value={days} onChange={setDays} lang={lang} />
            <div className="flex gap-2 mt-2">
              <Button size="sm" variant="ghost" onClick={() => setDays(EVERY_DAY)}>{t("routines.everyDay")}</Button>
              <Button size="sm" variant="ghost" onClick={() => setDays(WEEKDAYS)}>{t("routines.weekdays")}</Button>
            </div>
          </div>
          <div>
            <p className="text-[11px] tracking-[-0.11px] text-text-dim mb-1.5 uppercase">{t("calendar.time")}</p>
            <Button size="sm" className="w-full justify-center" onClick={() => setTimeOpen(true)}>{toTimeKey(time)}</Button>
          </div>
          <div className="flex gap-3 mt-1.5">
            {editing && (
              <Button variant="danger" className="flex-1" onClick={() => { removePlanEntry(editing.id); setDialogOpen(false); }}>
                {t("routines.remove")}
              </Button>
            )}
            <Button className="flex-1" disabled={!workoutId || days.length === 0} onClick={save}>{t("routines.save")}</Button>
          </div>
        </div>
      </Dialog>

      <TimePicker
        open={timeOpen}
        onClose={() => setTimeOpen(false)}
        title={t("calendar.pickTime")}
        value={time}
        onValueChange={setTime}
        format="24h"
      />
    </div>
  );
}
