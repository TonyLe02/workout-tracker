'use client';

// React/Next.js
import { useEffect, useState } from 'react';

// External libraries
import { format, parseISO } from 'date-fns';

// Components
import { CountUp } from '@/components/CountUp';

// Utils/Helpers
import { getLevelTier, ACHIEVEMENT_TIER_BAR } from '@/lib/tiers';
import { hourLabel, type WrappedAchievement, type WrappedData } from '@/lib/wrapped';
import { getLevelTitle } from '@/types/workout';

// Icons
import { Check, RotateCcw, Share2 } from 'lucide-react';

export type SlideId =
  | 'intro'
  | 'reps'
  | 'kcal'
  | 'bestDay'
  | 'bestMonth'
  | 'hour'
  | 'level'
  | 'achievements'
  | 'board';

/** The cards this year has something to say on, in story order. */
export function getSlideIds(data: WrappedData): SlideId[] {
  const ids: SlideId[] = ['intro'];
  if (data.totalReps > 0) ids.push('reps');
  if (data.totalKcal > 0) ids.push('kcal');
  if (data.bestDay) ids.push('bestDay');
  if (data.bestMonth && data.months.length > 1) ids.push('bestMonth');
  if (data.peakHour) ids.push('hour');
  ids.push('level');
  if (data.achievements.length > 0) ids.push('achievements');
  ids.push('board');
  return ids;
}

interface SlideTheme {
  background: string;
  text: string;
  /** Muted text on this background. */
  soft: string;
  blobs: string[];
}

const THEMES: Record<SlideId, SlideTheme> = {
  intro: { background: '#0a0a0a', text: '#ffffff', soft: 'rgba(255,255,255,0.65)', blobs: ['#22c55e', '#f97316', '#6366f1'] },
  reps: { background: 'linear-gradient(160deg, #4ade80 0%, #16a34a 100%)', text: '#052e16', soft: 'rgba(5,46,22,0.7)', blobs: ['#bbf7d0', '#15803d'] },
  kcal: { background: 'linear-gradient(160deg, #fb923c 0%, #ea580c 100%)', text: '#1c0a00', soft: 'rgba(28,10,0,0.7)', blobs: ['#fed7aa', '#c2410c'] },
  bestDay: { background: 'linear-gradient(160deg, #fde047 0%, #eab308 100%)', text: '#1a1400', soft: 'rgba(26,20,0,0.7)', blobs: ['#fef9c3', '#ca8a04'] },
  bestMonth: { background: 'linear-gradient(160deg, #818cf8 0%, #4338ca 100%)', text: '#ffffff', soft: 'rgba(255,255,255,0.75)', blobs: ['#c7d2fe', '#312e81'] },
  hour: { background: 'linear-gradient(160deg, #67e8f9 0%, #0891b2 100%)', text: '#042f2e', soft: 'rgba(4,47,46,0.72)', blobs: ['#cffafe', '#155e75'] },
  level: { background: '#0a0a0a', text: '#ffffff', soft: 'rgba(255,255,255,0.65)', blobs: [] },
  achievements: { background: 'linear-gradient(160deg, #f472b6 0%, #be185d 100%)', text: '#ffffff', soft: 'rgba(255,255,255,0.78)', blobs: ['#fbcfe8', '#831843'] },
  board: { background: '#0a0a0a', text: '#ffffff', soft: 'rgba(255,255,255,0.6)', blobs: [] },
};

export function slideTheme(id: SlideId, data: WrappedData): SlideTheme {
  if (id !== 'level') return THEMES[id];
  const tier = getLevelTier(data.levelEnd);
  return { ...THEMES.level, blobs: [tier.fromHex, tier.toHex] };
}

const PIZZA_SLICE_KCAL = 285;

function fmtDay(date: string, pattern = 'd MMMM'): string {
  return format(parseISO(date), pattern);
}

function monthName(year: number, month: number, pattern = 'MMMM'): string {
  return format(new Date(year, month, 1), pattern);
}

function formatHour(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${hour < 12 ? 'am' : 'pm'}`;
}

/** Pieces of a card rise in one after another. */
function Rise({
  delay = 0,
  className = '',
  children,
}: {
  delay?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`animate-wrapped-rise ${className}`} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/** A number that counts up from zero once its card is on screen. */
function BigNumber({ value, delay = 250 }: { value: number; delay?: number }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setShown(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return <CountUp value={shown} duration={1400} />;
}

export function SlideBlobs({ colors }: { colors: string[] }) {
  const spots = [
    'top-[-12%] right-[-18%] w-[70%]',
    'bottom-[-10%] left-[-20%] w-[65%]',
    'top-[38%] right-[-30%] w-[50%]',
  ];
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      {colors.map((color, i) => (
        <div
          key={color + i}
          className={`absolute aspect-square rounded-full blur-3xl opacity-50 animate-wrapped-drift ${spots[i % spots.length]}`}
          style={{ background: color, animationDelay: `${i * -3}s` }}
        />
      ))}
    </div>
  );
}

const KICKER = 'text-sm font-semibold uppercase tracking-[0.18em]';
const HUGE = 'font-display font-bold tracking-tight leading-[0.9] text-7xl';

function IntroSlide({ data, name }: { data: WrappedData; name: string }) {
  return (
    <>
      <Rise className={KICKER} delay={100}>
        Your year in reps
      </Rise>
      <Rise delay={300} className="mt-4 font-display font-bold tracking-tight leading-[0.95] text-6xl">
        {name ? `${name},` : 'Hey,'}
        <br />
        what a year.
      </Rise>
      {data.firstDate && (
        <Rise delay={900} className="mt-8 text-xl leading-snug">
          Since <span className="font-semibold">{fmtDay(data.firstDate)}</span> you showed up on{' '}
          <span className="font-semibold">{data.activeDays} days</span>.
        </Rise>
      )}
      <Rise delay={1500} className="mt-3 text-base opacity-70">
        Let&apos;s see what you did with them.
      </Rise>
    </>
  );
}

function RepsSlide({ data }: { data: WrappedData }) {
  return (
    <>
      <Rise className={KICKER} delay={100}>
        This year you did
      </Rise>
      <Rise delay={250} className={`mt-4 ${HUGE}`}>
        <BigNumber value={data.totalReps} />
      </Rise>
      <Rise delay={400} className="mt-2 font-display text-3xl font-bold">
        reps
      </Rise>
      <Rise delay={1600} className="mt-10 text-xl leading-snug">
        That&apos;s <span className="font-semibold">{data.avgRepsPerActiveDay.toLocaleString()}</span> a day
        on the days you trained.
      </Rise>
      <Rise delay={2100} className="mt-3 text-base opacity-70">
        &quot;Was that 40 or 50?&quot; Doesn&apos;t matter. It all counted.
      </Rise>
    </>
  );
}

function KcalSlide({ data }: { data: WrappedData }) {
  const slices = Math.round(data.totalKcal / PIZZA_SLICE_KCAL);
  return (
    <>
      <Rise className={KICKER} delay={100}>
        You burned
      </Rise>
      <Rise delay={250} className={`mt-4 ${HUGE}`}>
        <BigNumber value={data.totalKcal} />
      </Rise>
      <Rise delay={400} className="mt-2 font-display text-3xl font-bold">
        kcal
      </Rise>
      {slices > 0 && (
        <Rise delay={1600} className="mt-10 text-xl leading-snug">
          About <span className="font-semibold">{slices.toLocaleString()} slices of pizza</span> 🍕
        </Rise>
      )}
      <Rise delay={2100} className="mt-3 text-base opacity-70">
        Earned, honestly. Every last one.
      </Rise>
    </>
  );
}

function BestDaySlide({ data }: { data: WrappedData }) {
  if (!data.bestDay) return null;
  return (
    <>
      <Rise className={KICKER} delay={100}>
        Your biggest day
      </Rise>
      <Rise delay={300} className="mt-4 font-display font-bold tracking-tight leading-none text-5xl">
        {fmtDay(data.bestDay.date, 'EEEE')}
        <br />
        {fmtDay(data.bestDay.date)}
      </Rise>
      <Rise delay={900} className={`mt-10 ${HUGE}`}>
        <BigNumber value={data.bestDay.reps} delay={900} />
      </Rise>
      <Rise delay={1000} className="mt-2 font-display text-3xl font-bold">
        reps in one day
      </Rise>
      <Rise delay={2300} className="mt-6 text-base opacity-70">
        Main character energy. Limit testing arc.
      </Rise>
    </>
  );
}

function BestMonthSlide({ data }: { data: WrappedData }) {
  if (!data.bestMonth) return null;
  const max = Math.max(...data.months.map((m) => m.reps), 1);
  return (
    <>
      <Rise className={KICKER} delay={100}>
        Your strongest month
      </Rise>
      <Rise delay={300} className="mt-4 font-display font-bold tracking-tight leading-none text-6xl">
        {monthName(data.year, data.bestMonth.month)}
      </Rise>
      <Rise delay={600} className="mt-3 text-xl">
        <span className="font-semibold">{data.bestMonth.reps.toLocaleString()}</span> reps that month.
      </Rise>
      <div className="mt-10 flex items-end gap-1.5 h-44">
        {data.months.map((m, i) => {
          const isBest = m.month === data.bestMonth?.month;
          return (
            <div key={m.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
              <div
                className="w-full rounded-t-md animate-wrapped-grow"
                style={{
                  height: `${Math.max(4, (m.reps / max) * 100)}%`,
                  background: isBest ? '#fde047' : 'rgba(255,255,255,0.35)',
                  animationDelay: `${900 + i * 90}ms`,
                }}
              />
              <span className={`text-[11px] font-semibold uppercase ${isBest ? '' : 'opacity-70'}`}>
                {monthName(data.year, m.month, 'MMMMM')}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}

function HourSlide({ data }: { data: WrappedData }) {
  if (!data.peakHour) return null;
  const { hour, count } = data.peakHour;
  return (
    <>
      <Rise className={KICKER} delay={100}>
        Your hour
      </Rise>
      <Rise delay={300} className={`mt-4 ${HUGE}`}>
        {formatHour(hour)}
      </Rise>
      <Rise delay={900} className="mt-6 inline-block">
        <span className="inline-block rounded-full px-4 py-1.5 text-lg font-bold bg-black/15">
          {hourLabel(hour)}
        </span>
      </Rise>
      <Rise delay={1500} className="mt-8 text-xl leading-snug">
        <span className="font-semibold">{count.toLocaleString()}</span> of your entries landed between{' '}
        {formatHour(hour)} and {formatHour((hour + 1) % 24)}.
      </Rise>
    </>
  );
}

function LevelSlide({ data }: { data: WrappedData }) {
  const tier = getLevelTier(data.levelEnd);
  const levelGradient = `linear-gradient(135deg, ${tier.fromHex}, ${tier.toHex})`;
  return (
    <>
      <Rise className={KICKER} delay={100}>
        You levelled up
      </Rise>
      <div className="mt-8 flex items-center gap-5">
        <Rise delay={300} className="text-center">
          <div className="w-20 h-20 rounded-full border-2 border-white/25 flex items-center justify-center font-display text-3xl font-bold">
            {data.levelStart}
          </div>
          <div className="mt-2 text-xs uppercase tracking-wider opacity-60">
            {getLevelTitle(data.levelStart)}
          </div>
        </Rise>
        <Rise delay={700} className="text-3xl opacity-60">
          →
        </Rise>
        <div className="text-center animate-wrapped-zoom" style={{ animationDelay: '1000ms' }}>
          <div
            className="w-28 h-28 rounded-full flex items-center justify-center font-display text-5xl font-bold text-black"
            style={{ background: levelGradient }}
          >
            {data.levelEnd}
          </div>
          <div className="mt-2 text-sm font-bold uppercase tracking-wider">
            {getLevelTitle(data.levelEnd)}
          </div>
        </div>
      </div>
      <Rise delay={1700} className="mt-12 text-xl leading-snug">
        <span className="font-semibold">+<BigNumber value={data.xpGained} delay={1700} /> XP</span>{' '}
        this year.
      </Rise>
      <Rise delay={2200} className="mt-3 text-base opacity-70">
        Rookie numbers? Not anymore.
      </Rise>
    </>
  );
}

function AchievementRow({ label, achievement, delay }: { label: string; achievement: WrappedAchievement; delay: number }) {
  const [from, to] = ACHIEVEMENT_TIER_BAR[achievement.tier];
  return (
    <Rise delay={delay} className="flex items-center gap-4 rounded-2xl bg-black/20 px-4 py-3">
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
        style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
      >
        {achievement.icon}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] uppercase tracking-wider opacity-75">{label}</div>
        <div className="font-bold text-lg leading-tight truncate">{achievement.name}</div>
        <div className="text-xs opacity-75 capitalize">
          {achievement.tier} · {fmtDay(achievement.date, 'd MMM')}
        </div>
      </div>
    </Rise>
  );
}

function AchievementsSlide({ data }: { data: WrappedData }) {
  const { achievements, firstAchievement, rarestAchievement } = data;
  const showRarest = rarestAchievement && rarestAchievement.id !== firstAchievement?.id;
  const rest = achievements.length - 1 - (showRarest ? 1 : 0);
  return (
    <>
      <Rise className={KICKER} delay={100}>
        You unlocked
      </Rise>
      <Rise delay={250} className={`mt-4 ${HUGE}`}>
        <BigNumber value={achievements.length} />
      </Rise>
      <Rise delay={400} className="mt-2 font-display text-3xl font-bold">
        achievements
      </Rise>
      <div className="mt-8 space-y-3">
        {firstAchievement && <AchievementRow label="The first" achievement={firstAchievement} delay={1300} />}
        {showRarest && rarestAchievement && (
          <AchievementRow label="The rarest" achievement={rarestAchievement} delay={1800} />
        )}
      </div>
      {rest > 0 && (
        <Rise delay={2300} className="mt-4 text-base opacity-80">
          …and {rest} more. Gotta catch &apos;em all.
        </Rise>
      )}
    </>
  );
}

interface BoardSlideProps {
  data: WrappedData;
  name: string;
  onReplay: () => void;
}

function BoardTile({
  label,
  value,
  sub,
  color,
  delay,
}: {
  label: string;
  value: string;
  sub?: string;
  color: string;
  delay: number;
}) {
  return (
    <Rise delay={delay} className="rounded-2xl px-3.5 py-2.5 bg-white/[0.06] border border-white/10">
      <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color }}>
        {label}
      </div>
      <div className="font-display text-2xl font-bold leading-tight mt-0.5 truncate">{value}</div>
      {sub && <div className="text-[11px] text-white/55 truncate">{sub}</div>}
    </Rise>
  );
}

function shareText(data: WrappedData): string {
  const parts = [
    `${data.totalReps.toLocaleString()} reps`,
    `${data.totalKcal.toLocaleString()} kcal`,
    `${data.activeDays} days`,
  ];
  if (data.bestDay) parts.push(`best day ${data.bestDay.reps.toLocaleString()} reps`);
  parts.push(`level ${data.levelStart} → ${data.levelEnd}`);
  return `My ${data.year} Wrapped 💪 ${parts.join(' · ')}`;
}

function BoardSlide({ data, name, onReplay }: BoardSlideProps) {
  const [copied, setCopied] = useState(false);
  const tier = getLevelTier(data.levelEnd);

  const handleShare = async () => {
    const text = shareText(data);
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${data.year} Wrapped`, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Share sheet dismissed or clipboard blocked: nothing to do.
    }
  };

  return (
    <div className="flex flex-col h-full">
      <Rise delay={50} className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">
        {name ? `${name}'s` : 'My'} {data.year}
      </Rise>
      <Rise delay={150} className="font-display text-[42px] font-bold tracking-tight leading-none">
        Wrapped
      </Rise>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <BoardTile label="Reps" value={data.totalReps.toLocaleString()} color="#4ade80" delay={250} />
        <BoardTile label="Calories" value={`${data.totalKcal.toLocaleString()}`} sub="kcal" color="#fb923c" delay={320} />
        <BoardTile
          label="Best day"
          value={data.bestDay ? data.bestDay.reps.toLocaleString() : '—'}
          sub={data.bestDay ? fmtDay(data.bestDay.date, 'd MMM') : undefined}
          color="#fde047"
          delay={390}
        />
        <BoardTile
          label="Best month"
          value={data.bestMonth ? monthName(data.year, data.bestMonth.month, 'MMM') : '—'}
          sub={data.bestMonth ? `${data.bestMonth.reps.toLocaleString()} reps` : undefined}
          color="#a5b4fc"
          delay={460}
        />
        <BoardTile label="Active days" value={String(data.activeDays)} sub={data.firstDate ? `since ${fmtDay(data.firstDate, 'd MMM')}` : undefined} color="#ffffff" delay={530} />
        <BoardTile
          label="Your hour"
          value={data.peakHour ? formatHour(data.peakHour.hour) : '—'}
          sub={data.peakHour ? hourLabel(data.peakHour.hour) : undefined}
          color="#67e8f9"
          delay={600}
        />
        <BoardTile
          label="Level"
          value={`${data.levelStart} → ${data.levelEnd}`}
          sub={getLevelTitle(data.levelEnd)}
          color={tier.fromHex}
          delay={670}
        />
        <BoardTile
          label="Achievements"
          value={String(data.achievements.length)}
          sub="unlocked"
          color="#f9a8d4"
          delay={740}
        />
      </div>

      {data.boardBadges.length > 0 && (
        <Rise delay={850} className="mt-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-white/50 mb-2">
            Rarest unlocks
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {data.boardBadges.map((badge) => {
              const [from, to] = ACHIEVEMENT_TIER_BAR[badge.tier];
              return (
                <div
                  key={badge.id}
                  title={`${badge.name} · ${badge.tier}`}
                  className="aspect-square rounded-lg flex items-center justify-center text-lg"
                  style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
                >
                  {badge.icon}
                </div>
              );
            })}
          </div>
        </Rise>
      )}

      <div className="mt-auto pt-5 grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          onClick={handleShare}
          onPointerDown={(event) => event.stopPropagation()}
          onPointerUp={(event) => event.stopPropagation()}
          className="h-12 rounded-full bg-white text-black font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
          {copied ? 'Copied' : 'Share'}
        </button>
        <button
          type="button"
          onClick={onReplay}
          onPointerDown={(event) => event.stopPropagation()}
          onPointerUp={(event) => event.stopPropagation()}
          aria-label="Watch again"
          title="Watch again"
          className="h-12 w-12 rounded-full bg-white/10 border border-white/15 flex items-center justify-center active:scale-95 transition-transform"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface WrappedSlideProps {
  id: SlideId;
  data: WrappedData;
  name: string;
  onReplay: () => void;
}

export function WrappedSlide({ id, data, name, onReplay }: WrappedSlideProps) {
  switch (id) {
    case 'intro':
      return <IntroSlide data={data} name={name} />;
    case 'reps':
      return <RepsSlide data={data} />;
    case 'kcal':
      return <KcalSlide data={data} />;
    case 'bestDay':
      return <BestDaySlide data={data} />;
    case 'bestMonth':
      return <BestMonthSlide data={data} />;
    case 'hour':
      return <HourSlide data={data} />;
    case 'level':
      return <LevelSlide data={data} />;
    case 'achievements':
      return <AchievementsSlide data={data} />;
    case 'board':
      return <BoardSlide data={data} name={name} onReplay={onReplay} />;
  }
}
