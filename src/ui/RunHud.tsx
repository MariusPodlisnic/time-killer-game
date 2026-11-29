import type { RunState } from '../core/types';
import { getMapDefinition } from '../data/biomes';
import { getSkillsForSpirit } from '../data/skills';
import { SpiritEmblem } from './SpiritEmblem';

interface RunHudProps {
  run: RunState;
  muted: boolean;
  onToggleMute: () => void;
  onTriggerUltimate: () => void;
  onPause: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RunHud({ run, muted, onToggleMute, onTriggerUltimate, onPause }: RunHudProps) {
  const xpPct = Math.min(100, (run.xp / Math.max(1, run.xpNeed)) * 100);
  const hpPct = Math.max(0, (run.player.hp / Math.max(1, run.player.maxHp)) * 100);
  const lowHp = hpPct < 28 && run.phase === 'playing';
  const ultPct = Math.min(100, Math.round(run.ultimateCharge * 100));
  const ultReady = run.ultimateCharge >= 1 && run.ultimateActiveSec <= 0;
  const mapDef = getMapDefinition(run.mapId);
  const activeSkills = getSkillsForSpirit(run.spiritId).filter((s) => run.skills[s.id] > 0);
  const ev = run.activeEvent;

  // Live Class Mechanic Telemetry (visual bars / pips for tactile RPG identity!)
  const furyPct = Math.min(100, Math.round(run.furyGauge));
  const echoStep = run.arcaneCastCount % 4;
  const totalSummons = run.summons.length + run.totems.length;
  const summonOvercharged = run.summons.some((s) => s.overchargedSec > 0);
  const markedCount = run.enemies.filter((e) => (e.markSec ?? 0) > 0).length;
  const chilledCount = run.enemies.filter((e) => e.soakedSec > 0).length;
  const chargedCount = run.enemies.filter((e) => (e.staticStacks ?? 0) > 0).length;

  // Escalating Threat Tier (increments every 30s so players feel rising intensity!)
  const threatTier = Math.floor(run.runSec / 30) + 1;
  const threatRoman =
    threatTier <= 1
      ? 'I'
      : threatTier === 2
        ? 'II'
        : threatTier === 3
          ? 'III'
          : threatTier === 4
            ? 'IV'
            : threatTier === 5
              ? 'V'
              : `${threatTier}`;

  const evPct = ev
    ? ev.kind === 'meteor_shower'
      ? Math.max(0, Math.min(100, (ev.remainingSec / Math.max(0.1, ev.maxSec)) * 100))
      : Math.max(0, Math.min(100, (ev.progress / Math.max(0.1, ev.targetProgress)) * 100))
    : 0;

  // Brass Compass Ultimate Dial SVG Geometry
  const ringR = 27;
  const ringCirc = 2 * Math.PI * ringR;
  const ringDashOffset = ringCirc * (1 - Math.min(1, run.ultimateCharge));

  return (
    <>
      {/* Subtle Breathing Low-HP Edge Vignette */}
      {lowHp && (
        <div
          className="pointer-events-none absolute inset-0 z-10 animate-pulse"
          style={{
            boxShadow: 'inset 0 0 70px rgba(224, 79, 62, 0.55)',
          }}
        />
      )}

      {/* Top Sculpted Editorial Combat Telemetry Bar */}
      <div className="pointer-events-none absolute top-0 right-0 left-0 z-10 flex flex-col gap-1.5 bg-gradient-to-b from-[#131116]/90 via-[#131116]/45 to-transparent px-3.5 pt-3 pb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {/* Level Ink Plaque */}
            <div className="btn-lacquer flex items-center gap-1 rounded-md px-2 py-1">
              <span className="text-[8.5px] font-bold tracking-wider text-[#d9a441]">LV</span>
              <span className="font-mono text-[11px] font-extrabold text-[#fffaf2]">{run.level}</span>
            </div>
            <span className="btn-lacquer rounded-md px-2 py-1 font-mono text-[11px] font-bold text-[#e5dbc9]">
              {formatTime(run.runSec)}
            </span>
            <span
              className={`rounded-md border px-1.5 py-1 font-mono text-[9.5px] font-black tracking-wider uppercase ${
                threatTier >= 4
                  ? 'hanko-seal'
                  : threatTier >= 2
                    ? 'border-[#d9a441]/60 bg-[#d9a441]/18 text-[#f2d594]'
                    : 'border-white/15 bg-[#151319]/85 text-[#cfc4b3]'
              }`}
            >
              T{threatRoman}
            </span>
            {run.ascensionLevel > 0 && (
              <span className="rounded-md border border-[#d9a441]/55 bg-[#d9a441]/20 px-1.5 py-1 font-mono text-[10px] font-black text-[#f2d594]">
                A{run.ascensionLevel}
              </span>
            )}
            {run.flowCombo > 1 && (
              <span className="hanko-seal rounded-md px-2 py-0.5 font-mono text-[10px] font-black tracking-wide">
                FLOW ×{run.flowCombo}
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <span className="btn-lacquer flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] font-extrabold text-[#f2d594]">
              <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
                <path d="M8 1.5L13.5 8L8 14.5L2.5 8L8 1.5Z" fill="#d9a441" />
              </svg>
              {Math.floor(run.runEssence)}
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              className="btn-lacquer grid h-7 w-7 place-items-center rounded-md text-[11px] text-[#e5dbc9]"
            >
              {muted ? '✕' : '♪'}
            </button>
            <button
              type="button"
              onClick={onPause}
              title="Pause"
              className="btn-lacquer grid h-7 w-7 place-items-center rounded-md text-[11px] text-[#e5dbc9]"
            >
              ⏸
            </button>
          </div>
        </div>

        {/* Sculpted Notched Dual Vitality & Resonance Meters (Hades-inspired!) */}
        <div className="flex flex-col gap-1">
          <div className="relative h-2.5 w-full overflow-hidden rounded-[3px] border border-[#f3ece0]/22 bg-[#131116]/90 p-[1px]">
            <div
              className={`h-full rounded-[2px] transition-all duration-100 ${
                hpPct < 30
                  ? 'bg-gradient-to-r from-[#b91c1c] to-[#f87171]'
                  : 'bg-gradient-to-r from-[#0f766e] via-[#2dd4bf] to-[#99f6e4]'
              }`}
              style={{ width: `${hpPct}%` }}
            />
            {/* Crisp architectural quarter ticks */}
            <div className="pointer-events-none absolute inset-0 flex justify-evenly">
              <span className="h-full w-[1px] bg-[#131116]/55" />
              <span className="h-full w-[1px] bg-[#131116]/55" />
              <span className="h-full w-[1px] bg-[#131116]/55" />
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-[2px] border border-[#d9a441]/28 bg-[#131116]/85">
            <div
              className="h-full bg-gradient-to-r from-[#b8842e] via-[#d9a441] to-[#f7e5b4] transition-all duration-100"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>

        {/* Realm Subtitle + Tactile Class Mechanic Meter + Shrine Blessing */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold tracking-[0.2em] text-[#cfc4b3] uppercase drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              {mapDef.name}
            </span>

            {/* Visual Class Mechanic Indicator */}
            {run.spiritId === 'sylva' && (
              <div className="flex items-center gap-1.5 rounded-[4px] border border-[#d9a441]/40 bg-[#131116]/82 px-1.5 py-0.5">
                <span className="text-[8.5px] font-extrabold tracking-wider text-[#f2d594]">FURY</span>
                <div className="h-1.5 w-12 overflow-hidden rounded-[1px] bg-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-[#d9a441] to-[#e04f3e] transition-all"
                    style={{ width: `${furyPct}%` }}
                  />
                </div>
              </div>
            )}

            {run.spiritId === 'aurelia' && (
              <div className="flex items-center gap-1 rounded-[4px] border border-[#d9a441]/40 bg-[#131116]/82 px-1.5 py-0.5">
                <span className="text-[8.5px] font-extrabold tracking-wider text-[#f2d594]">ECHO</span>
                <div className="flex gap-0.5">
                  {[0, 1, 2, 3].map((pip) => (
                    <span
                      key={pip}
                      className={`h-1.5 w-2 rounded-[1px] ${
                        pip < echoStep
                          ? echoStep === 3
                            ? 'bg-[#e04f3e]'
                            : 'bg-[#f2d594]'
                          : 'bg-white/15'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {run.spiritId === 'noctis' && (
              <span
                className={`rounded-[4px] border px-1.5 py-0.5 font-mono text-[8.5px] font-extrabold uppercase ${
                  summonOvercharged
                    ? 'border-[#f2d594] bg-[#d9a441]/25 text-[#fffaf2]'
                    : 'border-white/15 bg-[#131116]/80 text-[#c4b5fd]'
                }`}
              >
                {summonOvercharged ? `SUMMONS ${totalSummons} • OVERCHARGE` : `SUMMONS ${totalSummons}`}
              </span>
            )}

            {run.spiritId === 'kori' && (
              <span className="rounded-[4px] border border-[#f472b6]/40 bg-[#131116]/80 px-1.5 py-0.5 font-mono text-[8.5px] font-extrabold text-[#fda4af] uppercase">
                {markedCount > 0 ? `MARKED ${markedCount}` : 'SHADOW BLADE'}
              </span>
            )}

            {run.spiritId === 'mizu' && (
              <span className="rounded-[4px] border border-[#67e8f9]/40 bg-[#131116]/80 px-1.5 py-0.5 font-mono text-[8.5px] font-extrabold text-[#a5f3fc] uppercase">
                {chilledCount > 0 ? `CHILLED ${chilledCount}` : 'FROST SHATTER'}
              </span>
            )}

            {run.spiritId === 'volt' && (
              <span className="rounded-[4px] border border-[#38bdf8]/40 bg-[#131116]/80 px-1.5 py-0.5 font-mono text-[8.5px] font-extrabold text-[#bae6fd] uppercase">
                COILS {run.summons.length}{chargedCount > 0 ? ` • SHOCK ${chargedCount}` : ''}
              </span>
            )}
          </div>

          {run.shrineBuff && (
            <span
              className="rounded-[4px] border px-2 py-0.5 text-[9px] font-extrabold tracking-wide uppercase"
              style={{
                borderColor: `${run.shrineBuff.color}88`,
                backgroundColor: '#131116cc',
                color: run.shrineBuff.color,
              }}
            >
              {run.shrineBuff.label} • {Math.ceil(run.shrineBuff.remainingSec)}s
            </span>
          )}
        </div>

        {/* Dynamic Mini-Event Proclamation Strip */}
        {ev && (
          <div className="sanctuary-card mt-0.5 rounded-lg border-[#d9a441]/55 px-3 py-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[10.5px] font-extrabold tracking-[0.1em] text-[#f2d594] uppercase">
                {ev.title}
              </span>
              <span className="font-mono text-[10px] font-bold text-[#ffbfb5]">
                {Math.ceil(ev.remainingSec)}s
              </span>
            </div>
            <div className="text-[10px] text-[#cfc4b3]">{ev.subtitle}</div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-[2px] bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-[#e04f3e] via-[#d9a441] to-[#f2d594] transition-all duration-100"
                style={{ width: `${evPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Gentle First-Run Onboarding Hint */}
      {run.phase === 'playing' && run.bestSnap === 0 && run.runSec < 14 && (
        <div className="pointer-events-none absolute right-6 bottom-24 left-6 z-10 flex justify-center">
          <div className="btn-lacquer rounded-lg px-4 py-1.5 text-center text-[11px] font-bold text-[#f3ece0]">
            Drag to glide — Circle foes or turrets to{' '}
            <span className="text-[#f2d594]">LOOP SNAP</span>
          </div>
        </div>
      )}

      {/* Bottom Bar: Compact Spell Mastery Chips + Brass Compass Ultimate Dial */}
      <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex items-end justify-between gap-2">
        <div className="flex flex-1 flex-wrap gap-1 pb-1">
          {activeSkills.map((s) => {
            const evolved = run.evolvedSkills.includes(s.id);
            return (
              <div
                key={s.id}
                style={{
                  borderColor: evolved ? '#f2d594' : 'rgba(243, 236, 224, 0.16)',
                  borderLeftColor: evolved ? '#e04f3e' : s.color,
                }}
                className="flex items-center gap-1 rounded-[5px] border border-l-[3px] bg-[#151319]/88 px-2 py-0.5 text-[9.5px] font-bold text-[#f3ece0]"
              >
                <span>{evolved ? s.evolutionName : `${s.name} ${run.skills[s.id]}`}</span>
              </div>
            );
          })}
        </div>

        {/* Sculpted Brass Compass Ultimate Medallion */}
        <button
          type="button"
          onClick={onTriggerUltimate}
          disabled={!ultReady}
          className={`pointer-events-auto relative grid h-[68px] w-[68px] shrink-0 place-items-center rounded-full transition active:scale-92 ${
            ultReady ? 'animate-pulse' : ''
          }`}
          style={{
            boxShadow: ultReady
              ? `0 0 26px rgba(224, 79, 62, 0.72), 0 0 12px rgba(242, 213, 148, 0.7)`
              : '0 6px 18px rgba(0, 0, 0, 0.7)',
          }}
        >
          {/* Dark Ink Dial Backing */}
          <div className="absolute inset-1 rounded-full border border-[#d9a441]/50 bg-[#151319]/94" />
          {/* Cardinal Compass Ticks + Radial Progress Ring */}
          <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r={ringR}
              fill="none"
              stroke="rgba(217, 164, 65, 0.22)"
              strokeWidth="3.5"
            />
            <circle
              cx="32"
              cy="32"
              r={ringR}
              fill="none"
              stroke={ultReady ? '#e04f3e' : '#d9a441'}
              strokeWidth="3.8"
              strokeLinecap="butt"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringDashOffset}
            />
          </svg>
          <div className="relative z-10 flex flex-col items-center">
            <SpiritEmblem spiritId={run.spiritId} size={27} />
            <span
              className="mt-0.5 font-mono text-[8px] font-black tracking-wider uppercase"
              style={{ color: ultReady ? '#ffbfb5' : '#cfc4b3' }}
            >
              {run.ultimateActiveSec > 0 ? 'ACTIVE' : ultReady ? 'CAST' : `${ultPct}%`}
            </span>
          </div>
        </button>
      </div>
    </>
  );
}
