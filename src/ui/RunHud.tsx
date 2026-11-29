import type { RunState } from '../core/types';
import { getMapDefinition } from '../data/biomes';
import { getSkillsForSpirit } from '../data/skills';
import { SPIRIT_REGISTRY } from '../data/spirits';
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
  const spirit = SPIRIT_REGISTRY[run.spiritId];
  const mapDef = getMapDefinition(run.mapId);
  const activeSkills = getSkillsForSpirit(run.spiritId).filter((s) => run.skills[s.id] > 0);
  const ev = run.activeEvent;

  // Compact live RPG Class Mechanic readout for top telemetry bar
  let classTagLabel = spirit.classRole;
  let classTagHighlight = false;
  if (run.spiritId === 'sylva') {
    const fury = Math.round(run.furyGauge);
    classTagLabel = `FURY ${fury}%`;
    classTagHighlight = fury >= 70;
  } else if (run.spiritId === 'noctis') {
    const totalSummons = run.summons.length + run.totems.length;
    const overcharged = run.summons.some((s) => s.overchargedSec > 0);
    classTagLabel = overcharged ? `SUMMONS ${totalSummons} • OVERCHARGE` : `SUMMONS ${totalSummons}`;
    classTagHighlight = overcharged;
  } else if (run.spiritId === 'aurelia') {
    const step = run.arcaneCastCount % 4;
    classTagLabel = step === 3 ? 'ECHO READY 3/4' : `ECHO ${step}/4`;
    classTagHighlight = step === 3;
  } else if (run.spiritId === 'kori') {
    const marked = run.enemies.filter((e) => (e.markSec ?? 0) > 0).length;
    classTagLabel = marked > 0 ? `MARKED ${marked}` : 'SHADOW BLADE';
    classTagHighlight = marked >= 2;
  } else if (run.spiritId === 'mizu') {
    const chilled = run.enemies.filter((e) => e.soakedSec > 0).length;
    classTagLabel = chilled > 0 ? `CHILLED ${chilled}` : 'FROST SHATTER';
    classTagHighlight = chilled >= 3;
  } else if (run.spiritId === 'volt') {
    const constructs = run.summons.length;
    const charged = run.enemies.filter((e) => (e.staticStacks ?? 0) > 0).length;
    classTagLabel = constructs > 0 ? `COILS ${constructs} • CHARGED ${charged}` : charged > 0 ? `CHARGED ${charged}` : 'OVERLOAD COIL';
    classTagHighlight = charged >= 2 || constructs >= 2;
  }
  const evPct = ev
    ? ev.kind === 'meteor_shower'
      ? Math.max(0, Math.min(100, (ev.remainingSec / Math.max(0.1, ev.maxSec)) * 100))
      : Math.max(0, Math.min(100, (ev.progress / Math.max(0.1, ev.targetProgress)) * 100))
    : 0;

  // Radial SVG ring geometry for Celestial Ultimate Medallion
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
            boxShadow: 'inset 0 0 65px rgba(244, 63, 94, 0.5)',
          }}
        />
      )}

      {/* Top Celestial Instrument Bar */}
      <div className="pointer-events-none absolute top-0 right-0 left-0 z-10 flex flex-col gap-1.5 bg-gradient-to-b from-[#070612]/90 via-[#070612]/55 to-transparent px-3.5 pt-3 pb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {/* Gilded Level Diamond Crest */}
            <div className="btn-lacquer flex items-center gap-1 rounded-full px-2.5 py-1">
              <span className="text-[9px] font-black text-[#d4a853]">LV</span>
              <span className="font-display text-[11px] font-black text-[#fffdf6]">{run.level}</span>
            </div>
            <span className="btn-lacquer rounded-full px-2.5 py-1 font-mono text-[11px] font-bold text-[#e2d4b7]">
              {formatTime(run.runSec)}
            </span>
            {run.ascensionLevel > 0 && (
              <span className="rounded-full border border-[#f7df9c]/50 bg-[#d4a853]/20 px-2 py-1 text-[10px] font-black text-[#fbe8b6]">
                A{run.ascensionLevel}
              </span>
            )}
            {run.flowCombo > 1 && (
              <span className="rounded-full border border-[#f7df9c]/65 bg-gradient-to-r from-[#d4a853]/30 to-[#f472b6]/30 px-2.5 py-1 text-[10.5px] font-black tracking-wide text-[#fffbeb]">
                ✦ FLOW ×{run.flowCombo}
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <span className="btn-lacquer flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#fbe8b6]">
              <span className="text-[#d4a853]">✦</span>
              {Math.floor(run.runEssence)}
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              className="btn-lacquer grid h-7 w-7 place-items-center rounded-full text-xs text-[#e2d4b7] active:scale-90"
            >
              {muted ? '✕' : '♪'}
            </button>
            <button
              type="button"
              onClick={onPause}
              title="Pause"
              className="btn-lacquer grid h-7 w-7 place-items-center rounded-full text-[11px] text-[#e2d4b7] active:scale-90"
            >
              ⏸
            </button>
          </div>
        </div>

        {/* Sculpted Gilded Dual Vitality & Resonance Bars */}
        <div className="flex flex-col gap-1">
          <div className="h-2 w-full overflow-hidden rounded-full border border-[#d4a853]/30 bg-[#0b0a1a]/85 p-[1px]">
            <div
              className={`h-full rounded-full transition-all duration-100 ${
                hpPct < 30
                  ? 'bg-gradient-to-r from-rose-600 to-rose-400'
                  : 'bg-gradient-to-r from-emerald-500 via-teal-300 to-emerald-200'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full border border-[#d4a853]/22 bg-[#0b0a1a]/80 p-[1px]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#d4a853] via-[#f7df9c] to-[#fffbeb] transition-all duration-100"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>

        {/* Realm Label + Live RPG Class Mechanic Gauge + Active Shrine Blessing Tag */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span
              className="font-display text-[9px] font-bold tracking-[0.2em] uppercase opacity-90"
              style={{ color: mapDef.hexAccent }}
            >
              {mapDef.name}
            </span>
            <span
              className="rounded-full border px-2 py-0.5 text-[8.5px] font-black tracking-[0.12em] uppercase backdrop-blur-sm"
              style={{
                borderColor: classTagHighlight ? '#f7df9c' : `${spirit.hexPrimary}55`,
                backgroundColor: classTagHighlight ? `${spirit.hexPrimary}33` : 'rgba(11, 10, 26, 0.72)',
                color: classTagHighlight ? '#fffbeb' : spirit.hexSecondary,
              }}
            >
              ✦ {classTagLabel}
            </span>
          </div>
          {run.shrineBuff && (
            <span
              className="rounded-full border px-2 py-0.5 text-[9.5px] font-extrabold tracking-wide backdrop-blur-sm"
              style={{
                borderColor: `${run.shrineBuff.color}88`,
                backgroundColor: `${run.shrineBuff.color}22`,
                color: run.shrineBuff.color,
              }}
            >
              ✦ {run.shrineBuff.label} • {Math.ceil(run.shrineBuff.remainingSec)}s
            </span>
          )}
        </div>

        {/* Live Dynamic Mini-Event Proclamation Strip */}
        {ev && (
          <div className="sanctuary-card mt-0.5 rounded-2xl border-[#f7df9c]/50 px-3 py-1.5 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[10px] font-extrabold tracking-[0.14em] text-[#fbe8b6] uppercase">
                ✧ {ev.title}
              </span>
              <span className="font-mono text-[10px] font-bold text-[#f7df9c]">
                {Math.ceil(ev.remainingSec)}s
              </span>
            </div>
            <div className="text-[10px] text-[#d6cec2]">{ev.subtitle}</div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#d4a853] via-[#f7df9c] to-[#67e8f9] transition-all duration-100"
                style={{ width: `${evPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Gentle First-Run Onboarding Hint */}
      {run.phase === 'playing' && run.bestSnap === 0 && run.runSec < 14 && (
        <div className="pointer-events-none absolute right-6 bottom-24 left-6 z-10 flex justify-center">
          <div className="btn-lacquer rounded-full px-4 py-1.5 text-center text-[11px] font-bold text-[#f6f0e4] backdrop-blur-md">
            Drag to glide • Circle shadows & shrines to{' '}
            <span className="text-[#f7df9c]">LOOP SNAP!</span>
          </div>
        </div>
      )}

      {/* Bottom Bar: Compact Active Power Chips + Circular Celestial Astrolabe Ultimate Orb */}
      <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex items-end justify-between gap-2">
        <div className="flex flex-1 flex-wrap gap-1 pb-1">
          {activeSkills.map((s) => {
            const evolved = run.evolvedSkills.includes(s.id);
            return (
              <div
                key={s.id}
                style={{ borderColor: evolved ? '#f7df9c' : `${s.color}66` }}
                className="flex items-center gap-1 rounded-lg border bg-[#0c0b1c]/82 px-2 py-0.5 text-[9.5px] font-bold text-[#f6f0e4] backdrop-blur-sm"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: evolved ? '#f7df9c' : s.color }}
                />
                <span>{evolved ? `★ ${s.evolutionName}` : `${s.name} ${run.skills[s.id]}`}</span>
              </div>
            );
          })}
        </div>

        {/* Sculpted Circular Celestial Astrolabe Ultimate Medallion */}
        <button
          type="button"
          onClick={onTriggerUltimate}
          disabled={!ultReady}
          className={`pointer-events-auto relative grid h-[68px] w-[68px] shrink-0 place-items-center rounded-full transition active:scale-90 ${
            ultReady ? 'animate-pulse' : ''
          }`}
          style={{
            boxShadow: ultReady
              ? `0 0 28px ${spirit.hexPrimary}cc, 0 0 12px rgba(247,223,156,0.7)`
              : '0 6px 20px rgba(0,0,0,0.65)',
          }}
        >
          {/* Dark Lacquer Medallion Base */}
          <div className="absolute inset-1 rounded-full border border-[#d4a853]/40 bg-[#0b0a1a]/92 backdrop-blur-md" />
          {/* Radial Charge Progress Ring */}
          <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r={ringR}
              fill="none"
              stroke="rgba(212,168,83,0.18)"
              strokeWidth="3.5"
            />
            <circle
              cx="32"
              cy="32"
              r={ringR}
              fill="none"
              stroke={ultReady ? '#f7df9c' : spirit.hexPrimary}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringDashOffset}
            />
          </svg>
          {/* Spirit Emblem + Charge/Ready Label */}
          <div className="relative z-10 flex flex-col items-center">
            <SpiritEmblem spiritId={run.spiritId} size={28} />
            <span
              className="mt-0.5 text-[8px] font-black tracking-wider uppercase"
              style={{ color: ultReady ? '#fbe8b6' : '#c8c0b4' }}
            >
              {run.ultimateActiveSec > 0 ? 'BLAZE' : ultReady ? '★ ULT' : `${ultPct}%`}
            </span>
          </div>
        </button>
      </div>
    </>
  );
}
