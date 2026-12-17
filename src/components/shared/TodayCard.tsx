import { useMemo } from "react";
import { useNavigate } from "react-router";
import { Button, Card } from "even-toolkit/web";
import { useWorkoutContext } from "../../contexts/WorkoutContext";
import { useTranslation } from "../../hooks/useTranslation";
import { activeDays, currentStreak, dateKey, todayItems, weekStrip, type DayMark } from "../../utils/habits";

const MARK_CLASS: Record<DayMark, string> = {
  done: "bg-text border-text",
  missed: "bg-transparent border-dashed border-text-dim",
  today: "bg-transparent border-text",
  planned: "bg-transparent border-border",
  rest: "bg-surface-light border-transparent",
};

export function TodayCard() {
  const navigate = useNavigate();
  const { t, lang } = useTranslation();
  const { allWorkouts, routinePlan, scheduleEntries, sessionHistory, checkIns, toggleCheckIn, startWorkout } = useWorkoutContext();

  const now = new Date();
  const todayKey = dateKey(now);
  const days = useMemo(() => activeDays(sessionHistory, checkIns), [sessionHistory, checkIns]);
  const streak = currentStreak(days, now);
  const strip = weekStrip(days, routinePlan, scheduleEntries, now);
  const items = todayItems(allWorkouts, routinePlan, scheduleEntries, sessionHistory, now);
  const doneToday = days.has(todayKey);
  const checkedInToday = checkIns.includes(todayKey);

  const weekday = now.toLocaleDateString(lang, { weekday: "long" });

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <p className="text-[11px] tracking-[-0.11px] text-text-dim uppercase">{t("today.title")}</p>
          <p className="text-[17px] tracking-[-0.17px] text-text capitalize">{weekday}</p>
        </div>
        <div className="text-right">
          <p className="text-[24px] tracking-[-0.24px] text-text leading-none">{streak}</p>
          <p className="text-[11px] tracking-[-0.11px] text-text-dim mt-1">{t("today.dayStreak")}</p>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {strip.map((d) => (
          <div key={d.key} className="flex flex-col items-center gap-1">
            <span className="text-[11px] tracking-[-0.11px] text-text-dim">
              {d.date.toLocaleDateString(lang, { weekday: "narrow" })}
            </span>
            <span className={`w-6 h-6 rounded-[4px] border ${MARK_CLASS[d.mark]}`} aria-label={d.mark} />
          </div>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-[13px] tracking-[-0.13px] text-text-dim">{t("today.noPlan")}</p>
          <Button size="sm" onClick={() => navigate("/routines")}>{t("today.planRoutines")}</Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-3 rounded-[6px] bg-surface-light px-3 py-2">
              <span className="text-[13px] tracking-[-0.13px] text-text-dim w-11 shrink-0">{item.time}</span>
              <button
                type="button"
                className="min-w-0 flex-1 text-left cursor-pointer"
                onClick={() => navigate(`/workout/${item.workout.id}`)}
              >
                <span className={`block text-[15px] tracking-[-0.15px] truncate ${item.done ? "text-text-dim line-through" : "text-text"}`}>
                  {item.workout.title}
                </span>
                <span className="block text-[11px] tracking-[-0.11px] text-text-dim">{item.workout.estimatedMinutes} min</span>
              </button>
              {item.done ? (
                <span className="text-[13px] tracking-[-0.13px] text-text-dim">{t("today.done")}</span>
              ) : (
                <Button
                  size="sm"
                  variant="highlight"
                  onClick={() => { startWorkout(item.workout.id); navigate(`/workout/${item.workout.id}/active`); }}
                >
                  {t("routines.start")}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {(!doneToday || checkedInToday) && (
        <Button size="sm" variant="ghost" onClick={() => toggleCheckIn()}>
          {checkedInToday ? t("today.undoCheckIn") : t("today.checkIn")}
        </Button>
      )}
    </Card>
  );
}
