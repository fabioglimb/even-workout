import { useMemo, useState } from "react";
import { useWorkoutContext } from "../contexts/WorkoutContext";
import { Card, Badge, Button, EmptyState, ListItem, ConfirmDialog, StatGrid, useDrawerHeader } from "even-toolkit/web";
import { IcTrash } from "even-toolkit/web/icons/svg-icons";
import { useTranslation } from "../hooks/useTranslation";
import { activeDays, bestStreak, currentStreak, weekSummary } from "../utils/habits";

export default function SessionHistory() {
  const { sessionHistory, removeSession, clearHistory, checkIns, routinePlan, scheduleEntries } = useWorkoutContext();
  const [confirmClear, setConfirmClear] = useState(false);
  const { t } = useTranslation();

  useDrawerHeader({
    title: t('history.title'),
    right: sessionHistory.length > 0 ? (
      <Button variant="ghost" size="icon" onClick={() => setConfirmClear(true)}>
        <IcTrash width={20} height={20} />
      </Button>
    ) : undefined,
  });

  const week = useMemo(
    () => weekSummary(sessionHistory, checkIns, routinePlan, scheduleEntries),
    [sessionHistory, checkIns, routinePlan, scheduleEntries],
  );
  const days = useMemo(() => activeDays(sessionHistory, checkIns), [sessionHistory, checkIns]);
  const streak = currentStreak(days);
  const best = bestStreak(days);

  const formatSessionDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <>
      <div className="px-3 pt-4 pb-8">
        <p className="text-[11px] tracking-[-0.11px] text-text-dim uppercase px-1 mb-2">{t('week.title')}</p>
        <Card className="mb-6">
          <StatGrid
            columns={2}
            stats={[
              { label: t('week.sessions'), value: week.sessions, detail: `${sessionHistory.length} ${t('history.totalWorkouts').toLowerCase()}` },
              { label: t('week.minutes'), value: week.minutes },
              { label: t('week.activeDays'), value: week.plannedDays > 0 ? `${week.activeDays}/${week.plannedDays}` : week.activeDays },
              { label: t('week.streak'), value: streak, detail: `${t('week.best')} ${best}` },
            ]}
          />
        </Card>

        {sessionHistory.length === 0 ? (
          <EmptyState title={t('history.noSessions')} description={t('history.noSessionsDesc')} />
        ) : (
          <div className="flex flex-col gap-3">
            {sessionHistory.map((session) => (
              <div key={session.id} className="rounded-[6px] overflow-hidden">
                <ListItem
                  title={session.workoutTitle}
                  subtitle={`${formatSessionDuration(session.durationSeconds)}  ·  ${session.setsCompleted}/${session.totalSets} ${t('history.sets')}  ·  ${session.exercisesCompleted}/${session.totalExercises} ${t('history.exercises')}`}
                  onDelete={() => removeSession(session.id)}
                  trailing={<Badge>{formatDate(session.completedAt)}</Badge>}
                />
              </div>
            ))}
          </div>
        )}
      </div>
      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={clearHistory}
        title={t('history.clearTitle')}
        description={t('history.clearDesc')}
        confirmLabel={t('history.clearAll')}
        cancelLabel={t('detail.cancel')}
        variant="danger"
      />
    </>
  );
}
