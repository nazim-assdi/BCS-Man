import { useEffect, useState } from 'react';
import { CheckSquare, Pause, Play, RotateCcw, Square, Timer } from 'lucide-react';

interface StudyTask {
  id: string;
  labelBn: string;
  labelEn: string;
  targetMinutes: number;
}

const DAILY_STUDY_TASKS: StudyTask[] = [
  { id: 'task-daily-update', labelBn: 'আজকের আপডেট ও ডেইলি এডুকেশন পাঠ', labelEn: 'Read AI Daily Update & Education', targetMinutes: 15 },
  { id: 'task-bangla-eng', labelBn: 'বাংলা ও ইংরেজি গ্রামার/সাহিত্য রিভিশন', labelEn: 'Bangla + English Core Revision', targetMinutes: 45 },
  { id: 'task-math-ma', labelBn: 'গণিত ও মানসিক দক্ষতা (৩০টি অঙ্ক)', labelEn: '30 Math & Mental Ability Drills', targetMinutes: 45 },
  { id: 'task-gk-sci', labelBn: 'বাংলাদেশ, আন্তর্জাতিক ও বিজ্ঞান PDF পাঠ', labelEn: 'BD/Intl Affairs & Science PDF Study', targetMinutes: 40 },
  { id: 'task-mock-mistake', labelBn: 'মডেল টেস্ট ও AI Mistake Book সমাধান', labelEn: '1 Mock Test + Mistake Book Review', targetMinutes: 30 },
];

interface StudyPlannerPanelProps {
  solvedCount: number;
  correctCount: number;
  dailyGoal: number;
  onChangeDailyGoal: (goal: number) => void;
}

export function StudyPlannerPanel({
  solvedCount,
  correctCount,
  dailyGoal,
  onChangeDailyGoal,
}: StudyPlannerPanelProps) {
  const [focusMinutes, setFocusMinutes] = useState<25 | 45 | 5>(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  const [completedTasks, setCompletedTasks] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('bcsman_daily_tasks_v1');
      return raw ? (JSON.parse(raw) as string[]) : ['task-daily-update'];
    } catch {
      return ['task-daily-update'];
    }
  });

  useEffect(() => {
    window.localStorage.setItem('bcsman_daily_tasks_v1', JSON.stringify(completedTasks));
  }, [completedTasks]);

  useEffect(() => {
    if (!running) return;
    if (secondsLeft <= 0) {
      setRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, secondsLeft]);

  const handleSelectMode = (mins: 25 | 45 | 5) => {
    setRunning(false);
    setFocusMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const toggleTask = (id: string) => {
    setCompletedTasks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const formatClock = (total: number) => {
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const accuracy = solvedCount > 0 ? Math.round((correctCount / solvedCount) * 100) : 0;
  const goalProgress = Math.min(100, Math.round((solvedCount / Math.max(1, dailyGoal)) * 100));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Pomodoro Focus Study Timer */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Deep Study Session Timer
            </p>
            <h2 className="mt-0.5 font-bangla text-lg font-bold text-slate-900 dark:text-white">
              ফোকাস স্টাডি টাইমার (Pomodoro)
            </h2>
          </div>
          <Timer className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
        </div>

        <div className="mt-5 flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
          {[
            { mins: 25 as const, label: '25m Focus' },
            { mins: 45 as const, label: '45m Deep' },
            { mins: 5 as const, label: '5m Break' },
          ].map((preset) => (
            <button
              key={preset.mins}
              type="button"
              onClick={() => handleSelectMode(preset.mins)}
              className={`min-h-[36px] flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                focusMinutes === preset.mins
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="my-6 rounded-2xl border border-slate-200 bg-slate-50 py-8 text-center dark:border-slate-800 dark:bg-slate-950">
          <div className="font-mono text-5xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatClock(secondsLeft)}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {running ? 'Focus mode active — stay off distractions' : 'Press Start to begin timed study'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pause Timer' : 'Start Focus'}
          </button>
          <button
            type="button"
            onClick={() => handleSelectMode(focusMinutes)}
            aria-label="Reset study timer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>

      {/* Daily Study Routine & MCQ Goal */}
      <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Daily Target &amp; Discipline Checklist
            </p>
            <h2 className="mt-0.5 font-bangla text-lg font-bold text-slate-900 dark:text-white">
              দৈনিক প্রস্তুতি রুটিন ও লক্ষ্যমাত্রা
            </h2>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
            {completedTasks.length}/{DAILY_STUDY_TASKS.length} Routine Done
          </span>
        </div>

        {/* Daily MCQ Goal Slider */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label htmlFor="daily-mcq-goal-range" className="font-semibold text-slate-800 dark:text-slate-200">
              Daily MCQ Target: <span className="font-mono tabular-nums">{dailyGoal} MCQs</span>
            </label>
            <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              Solved Today: {solvedCount} ({accuracy}% accuracy)
            </span>
          </div>
          <input
            id="daily-mcq-goal-range"
            type="range"
            min={10}
            max={100}
            step={5}
            value={dailyGoal}
            onChange={(e) => onChangeDailyGoal(Number(e.target.value))}
            className="mt-3 w-full accent-emerald-700"
          />
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-700 transition-all dark:bg-emerald-500"
              style={{ width: `${goalProgress}%` }}
            />
          </div>
        </div>

        {/* Checklist */}
        <div className="space-y-2.5">
          {DAILY_STUDY_TASKS.map((task) => {
            const done = completedTasks.includes(task.id);
            return (
              <button
                key={task.id}
                type="button"
                onClick={() => toggleTask(task.id)}
                className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                  done
                    ? 'border-emerald-600/40 bg-emerald-50/60 dark:border-emerald-500/40 dark:bg-emerald-950/30'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-start gap-3">
                  {done ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <div>
                    <div
                      className={`font-bangla text-sm font-semibold ${
                        done
                          ? 'text-slate-500 line-through dark:text-slate-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {task.labelBn}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{task.labelEn}</div>
                  </div>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                  {task.targetMinutes}m
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
