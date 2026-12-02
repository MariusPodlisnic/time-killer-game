import type { RunState } from '../core/types';
import { getSkillsForSpirit } from '../data/skills';
import { EssenceIcon, PauseIcon, SoundIcon, SpellTagIcon } from './CraftIcons';
import { SpiritEmblem } from './SpiritEmblem';

interface RunHudProps {
  run: RunState;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RunHud({
  run,
  muted,
  onToggleMute,
  onPause,
}: RunHudProps) {
  const xpPct = Math.min(100, (run.xp / Math.max(1, run.xpNeed)) * 100);
  const hpPct = Math.max(0, (run.player.hp / Math.max(1, run.player.maxHp)) * 100);
  const lowHp = hpPct < 28 && run.phase === 'playing';
  const feverActive = run.feverSec > 0;
  const feverPct = Math.min(100, Math.round(run.feverGauge));
  const activeSkills = getSkillsForSpirit(run.spiritId).filter((s) => run.skills[s.id] > 0);
  const activeBoss = run.enemies.find((e) => e.kind === 'boss' && e.hp > 0) ?? null;
  const bossPct = activeBoss ? Math.max(0, Math.min(100, (activeBoss.hp / Math.max(1, activeBoss.maxHp)) * 100)) : 0;
  const ev = run.activeEvent;

  // Live Class Mechanic Telemetry
  const furyPct = Math.min(100, Math.round(run.furyGauge));
  const heatPct = Math.min(100, Math.round(run.heatGauge));
  const totalSummons = run.summons.length + run.totems.length;
  const summonOvercharged = run.summons.some((s) => s.overchargedSec > 0);
  const markedCount = run.enemies.filter((e) => (e.markSec ?? 0) > 0).length;
  const frozenCount = run.enemies.filter((e) => (e.frozenSec ?? 0) > 0 || (e.brittleSec ?? 0) > 0).length;
  const rimePct = Math.min(100, Math.round((run.rimeFocus / 50) * 100));
  const kineticPct = Math.min(100, Math.round(run.kineticCharge));
  const prismCount = run.summons.filter((s) => s.kind === 'prism').length;

  // Escalating Threat Tier (increments every 30s)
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

  return (
    <>
      {/* Subtle Breathing Low-HP Edge Vignette */}
      {lowHp && (
        <div
          className="pointer-events-none absolute inset-0 z-10 animate-pulse"
          style={{
            boxShadow: 'inset 0 0 70px rgba(207, 58, 43, 0.56)',
          }}
        />
      )}

      {/* Top Diegetic Corner HUD — Portrait fused to Bars (Left), Floating Clock (Center), Controls (Right) */}
      <div className="pointer-events-none absolute top-0 right-0 left-0 z-10 flex flex-col gap-1.5 bg-gradient-to-b from-[#141117]/82 via-[#141117]/32 to-transparent px-3 pt-2.5 pb-4">
        <div className="flex items-start justify-between gap-2">
          {/* LEFT: Hades/Okami-Inspired Portrait Medallion + Tapered Vitality/XP + Class Meter */}
          <div className="flex items-center gap-2">
            <div className="relative shrink-0">
              <div className="rounded-lg border border-[#c9963a]/70 bg-[#18141e] p-0.5 shadow-[0_3px_10px_rgba(0,0,0,0.65)]">
                <SpiritEmblem spiritId={run.spiritId} size={34} />
              </div>
              {/* Vermilion Level Stamp tucked on portrait corner */}
              <span className="hanko-seal absolute -right-1.5 -bottom-1.5 rounded-[3px] px-1 py-0 font-mono text-[9px] leading-[14px] font-black">
                {run.level}
              </span>
            </div>

            <div className="flex w-[122px] flex-col gap-1">
              {/* Notched Vitality Bar */}
              <div className="relative h-2.5 w-full overflow-hidden rounded-[3px] border border-[#f4ead6]/28 bg-[#141117]/92 p-[1px]">
                <div
                  className={`h-full rounded-[1.5px] transition-all duration-100 ${
                    hpPct < 30
                      ? 'bg-gradient-to-r from-[#a81d14] to-[#f87171]'
                      : 'bg-gradient-to-r from-[#13796a] via-[#34d399] to-[#a7f3d0]'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
                {run.stoneShield > 1 && (
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-[1.5px] bg-gradient-to-r from-[#f59e0b]/75 to-[#fef08a]/90 transition-all duration-100"
                    style={{
                      width: `${Math.min(100, Math.round((run.stoneShield / Math.max(1, run.player.maxHp)) * 100))}%`,
                    }}
                  />
                )}
                {run.arcaneShield > 1 && (
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-[1.5px] bg-gradient-to-r from-[#9333ea]/75 to-[#e879f9]/90 transition-all duration-100"
                    style={{
                      width: `${Math.min(100, Math.round((run.arcaneShield / Math.max(1, run.player.maxHp)) * 100))}%`,
                    }}
                  />
                )}
                <div className="pointer-events-none absolute inset-0 flex justify-evenly">
                  <span className="h-full w-[1px] bg-[#141117]/55" />
                  <span className="h-full w-[1px] bg-[#141117]/55" />
                  <span className="h-full w-[1px] bg-[#141117]/55" />
                </div>
              </div>

              {/* Brass Resonance XP Bar */}
              <div className="h-1.5 w-full overflow-hidden rounded-[2px] border border-[#c9963a]/35 bg-[#141117]/88">
                <div
                  className="h-full bg-gradient-to-r from-[#a87725] via-[#d9a441] to-[#faf0cf] transition-all duration-100"
                  style={{ width: `${xpPct}%` }}
                />
              </div>

              {/* Integrated Live Class Mechanic Gauge */}
              <div className="flex items-center gap-1.5">
                {run.spiritId === 'sylva' && (
                  <div className="flex flex-1 items-center gap-1">
                    {run.rampageSec > 0 ? (
                      <span className="animate-pulse font-mono text-[8.5px] font-black tracking-wider text-[#fb923c] uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                        RAMPAGE {run.rampageSec.toFixed(1)}s
                      </span>
                    ) : run.gritMax > 0 ? (
                      <>
                        <span className="font-mono text-[8px] font-extrabold tracking-wider text-[#fde047]">
                          GRIT
                        </span>
                        <div className="h-1 flex-1 overflow-hidden rounded-[1px] bg-white/15">
                          <div
                            className="h-full bg-gradient-to-r from-[#f59e0b] to-[#fef08a] transition-all duration-100"
                            style={{
                              width: `${Math.min(100, Math.round((run.gritGauge / Math.max(1, run.gritMax)) * 100))}%`,
                            }}
                          />
                        </div>
                        <span className="font-mono text-[8px] font-extrabold text-[#a7f3d0]">
                          A{run.sylvaArmor}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-mono text-[8px] font-extrabold tracking-wider text-[#a7f3d0]">
                          ARM {run.sylvaArmor}
                        </span>
                        <div className="h-1 flex-1 overflow-hidden rounded-[1px] bg-white/15">
                          <div
                            className="h-full bg-gradient-to-r from-[#34d399] to-[#f59e0b]"
                            style={{ width: `${furyPct}%` }}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}

                {run.spiritId === 'aurelia' && (
                  <div className="flex flex-1 items-center gap-1">
                    {run.phoenixFormSec > 0 ? (
                      <span className="animate-pulse font-mono text-[8.5px] font-black tracking-wider text-[#fde047] uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                        PHOENIX {run.phoenixFormSec.toFixed(1)}s
                      </span>
                    ) : (
                      <>
                        <span
                          className={`font-mono text-[8px] font-extrabold tracking-wider ${
                            heatPct >= 99 ? 'animate-pulse text-[#fde047]' : 'text-[#fb923c]'
                          }`}
                        >
                          {heatPct >= 99 ? '2× HEAT' : 'HEAT'}
                        </span>
                        <div className="h-1 flex-1 overflow-hidden rounded-[1px] bg-white/15">
                          <div
                            className="h-full bg-gradient-to-r from-[#f97316] via-[#fbbf24] to-[#fef08a] transition-all duration-100"
                            style={{ width: `${heatPct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[8px] font-extrabold text-[#fef08a]">
                          {heatPct}%
                        </span>
                      </>
                    )}
                  </div>
                )}

                {run.spiritId === 'noctis' && (
                  <span
                    className={`font-mono text-[8.5px] font-extrabold uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
                      summonOvercharged ? 'text-[#ebd08c]' : 'text-[#d8cef8]'
                    }`}
                  >
                    {summonOvercharged ? `OVERDRIVE · ${totalSummons}` : `ARMY ${totalSummons}`}
                    {run.scrapGears > 0 ? ` · ${run.scrapGears}⚙` : ''}
                    {run.crystalHasteSec > 0 ? ' · HASTE' : ''}
                  </span>
                )}

                {run.spiritId === 'kori' && (
                  <span className="font-mono text-[8.5px] font-extrabold text-[#fda4af] uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                    {run.wardCharges > 0 ? `WARD ${run.wardCharges} · ` : ''}
                    {markedCount > 0 ? `MARKED ${markedCount}` : 'SHADOW MARKS'}
                    {run.shadowShardStacks > 0 ? ` · ×${run.shadowShardStacks}` : ''}
                  </span>
                )}

                {run.spiritId === 'mizu' && (
                  <div className="flex flex-1 items-center gap-1">
                    {run.stasisSec > 0 ? (
                      <span className="animate-pulse font-mono text-[8.5px] font-black tracking-wider text-[#e0f2fe] uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                        STASIS {run.stasisSec.toFixed(1)}s
                      </span>
                    ) : (
                      <>
                        <span className="font-mono text-[8px] font-extrabold tracking-wider text-[#67e8f9]">
                          {run.stasisHasteSec > 0 ? 'HASTE' : 'RIME'}
                        </span>
                        <div className="h-1 flex-1 overflow-hidden rounded-[1px] bg-white/15">
                          <div
                            className="h-full bg-gradient-to-r from-[#0ea5e9] via-[#67e8f9] to-[#e0f2fe] transition-all duration-100"
                            style={{ width: `${rimePct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[8px] font-extrabold text-[#e0f2fe]">
                          {run.rimeFocus > 0
                            ? `${run.rimeFocus}`
                            : frozenCount > 0
                              ? `❄${frozenCount}`
                              : `×${run.shatterCount}`}
                        </span>
                      </>
                    )}
                  </div>
                )}

                {run.spiritId === 'volt' && (
                  <div className="flex flex-1 items-center gap-1">
                    {run.overdriveSec > 0 ? (
                      <span className="animate-pulse font-mono text-[8.5px] font-black tracking-wider text-[#fde047] uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                        OVERDRIVE {run.overdriveSec.toFixed(1)}s
                      </span>
                    ) : (
                      <>
                        <span
                          className={`font-mono text-[8px] font-extrabold tracking-wider ${
                            kineticPct >= 99 ? 'animate-pulse text-[#fde047]' : 'text-[#22d3ee]'
                          }`}
                        >
                          {kineticPct >= 99 ? '2× ARC' : run.faradayReady ? 'SHIELD' : 'CHARGE'}
                        </span>
                        <div className="h-1 flex-1 overflow-hidden rounded-[1px] bg-white/15">
                          <div
                            className="h-full bg-gradient-to-r from-[#22d3ee] via-[#67e8f9] to-[#fde047] transition-all duration-100"
                            style={{ width: `${kineticPct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[8px] font-extrabold text-[#bae6fd]">
                          {prismCount > 0 ? `▲${prismCount}` : `${kineticPct}%`}
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* CENTER: Clean Frameless Floating Run Clock + Threat Tier */}
          <div className="flex flex-col items-center">
            <div className="font-mono text-[15px] leading-none font-black tracking-tight text-[#faf3e6] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              {formatTime(run.runSec)}
            </div>
            <div className="mt-1 flex items-center gap-1">
              <span
                className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[8.5px] leading-none font-black uppercase ${
                  threatTier >= 4
                    ? 'hanko-seal'
                    : threatTier >= 2
                      ? 'border border-[#c9963a]/70 bg-[#18141e]/85 text-[#ebd08c]'
                      : 'border border-white/15 bg-[#18141e]/75 text-[#cfc4b3]'
                }`}
              >
                T{threatRoman}
              </span>
              {run.ascensionLevel > 0 && (
                <span className="rounded-[3px] border border-[#c9963a]/60 bg-[#18141e]/85 px-1 py-0.5 font-mono text-[8.5px] leading-none font-black text-[#ebd08c]">
                  A{run.ascensionLevel}
                </span>
              )}
              {run.flowCombo > 1 && (
                <span className="hanko-seal rounded-[3px] px-1.5 py-0.5 font-mono text-[8.5px] leading-none font-black">
                  ×{run.flowCombo}
                </span>
              )}
            </div>

            {/* Compact Silk Fever Overdrive Gauge */}
            {(feverActive || feverPct >= 10) && (
              <div className="mt-1 flex items-center gap-1">
                {feverActive ? (
                  <span className="hanko-seal animate-pulse rounded-[3px] px-1.5 py-0.5 font-mono text-[8px] leading-none font-black tracking-wider uppercase">
                    FEVER · {Math.ceil(run.feverSec)}s
                  </span>
                ) : (
                  <div className="h-1 w-14 overflow-hidden rounded-[1px] border border-[#c9963a]/40 bg-[#141117]/80">
                    <div
                      className="h-full bg-gradient-to-r from-[#c9963a] to-[#e4503f] transition-all duration-100"
                      style={{ width: `${feverPct}%` }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT: Compact Essence Ledger + Clean Icon Controls */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <div className="cedar-plaque flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[10.5px] font-extrabold text-[#ebd08c]">
              <EssenceIcon size={12} className="text-[#18141e]" />
              {Math.floor(run.runEssence)}
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Unmute' : 'Mute'}
              className="cedar-plaque grid h-7 w-7 place-items-center rounded-md text-[#f4ead6]"
            >
              <SoundIcon muted={muted} size={14} />
            </button>
            <button
              type="button"
              onClick={onPause}
              title="Pause"
              className="cedar-plaque grid h-7 w-7 place-items-center rounded-md text-[#f4ead6]"
            >
              <PauseIcon size={13} />
            </button>
          </div>
        </div>

        {/* Active Shrine Blessing, Blood Pact & Greed Frenzy Badges */}
        {(run.shrineBuff || run.bloodPactStacks > 0 || run.greedFrenzySec > 0) && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {run.greedFrenzySec > 0 && (
              <span className="hanko-seal animate-pulse rounded-[4px] px-2 py-0.5 font-mono text-[9px] font-black tracking-wider uppercase">
                GREED 2× · {Math.ceil(run.greedFrenzySec)}s
              </span>
            )}
            {run.bloodPactStacks > 0 && (
              <span className="rounded-[4px] border border-[#e4503f]/75 bg-[#181218]/90 px-2 py-0.5 font-mono text-[9px] font-black text-[#ffb3a7] uppercase">
                BLOOD PACT ×{run.bloodPactStacks}
              </span>
            )}
            {run.shrineBuff && (
              <span
                className="rounded-md border bg-[#16121b]/88 px-2.5 py-0.5 text-[9.5px] font-extrabold tracking-wider uppercase"
                style={{
                  borderColor: `${run.shrineBuff.color}88`,
                  color: run.shrineBuff.color,
                }}
              >
                {run.shrineBuff.label} · {Math.ceil(run.shrineBuff.remainingSec)}s
              </span>
            )}
          </div>
        )}

        {/* Top-Screen Multi-Phase Boss Nameplate & Segmented Phase II Bar */}
        {activeBoss && (
          <div className="cedar-plaque mx-auto mt-0.5 w-full max-w-[330px] rounded-md px-3 py-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-[11.5px] font-black tracking-wide text-[#faf3e6]">
                  {activeBoss.bossName ?? 'Eclipse Boss'}
                </span>
                {activeBoss.isFinalBoss && (
                  <span className="rounded-[3px] bg-[#d9a441] px-1 py-0.5 font-mono text-[7.5px] leading-none font-black text-[#1c161f] uppercase">
                    GUARDIAN
                  </span>
                )}
              </div>
              <span
                className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[8px] leading-none font-black uppercase ${
                  activeBoss.bossPhase === 2
                    ? 'hanko-seal'
                    : 'border border-[#c9963a]/50 text-[#ebd08c]'
                }`}
              >
                {activeBoss.bossPhase === 2 ? 'PHASE II · ENRAGED' : 'PHASE I'}
              </span>
            </div>
            <div className="relative mt-1 h-2 w-full overflow-hidden rounded-[2px] border border-[#f4ead6]/25 bg-[#120e16]">
              <div
                className={`h-full transition-all duration-100 ${
                  activeBoss.bossPhase === 2
                    ? 'bg-gradient-to-r from-[#991b1b] via-[#e4503f] to-[#fbbf24]'
                    : 'bg-gradient-to-r from-[#b91c1c] to-[#f43f5e]'
                }`}
                style={{ width: `${bossPct}%` }}
              />
              {/* 50% Phase II Enrage Divider Tick */}
              <span className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-[1.5px] bg-[#faf3e6]/80" />
            </div>
          </div>
        )}

        {/* Dramatic Rare World Event Herald Banner (first ~5.5s when an event occurs!) */}
        {ev && ev.alertSec > 0 && (
          <div className="herald-banner washi-scroll mx-auto mt-1 w-full max-w-[340px] rounded-md border-2 border-[#cf3a2b] px-3.5 py-2 shadow-[0_0_24px_rgba(235,208,140,0.45)]">
            <div className="flex items-center justify-between gap-2">
              <span className="hanko-seal rounded-[3px] px-1.5 py-0.5 font-mono text-[8.5px] font-black tracking-widest uppercase">
                ✦ WORLD EVENT OCCURRED
              </span>
              <span className="font-mono text-[9px] font-black text-[#cf3a2b] uppercase">
                FOLLOW ARROW ▸
              </span>
            </div>
            <div className="font-display mt-1 text-[14px] leading-tight font-black text-[#1c161f]">
              {ev.title}
            </div>
            <div className="mt-0.5 text-[10px] font-semibold text-[#4a4037]">{ev.subtitle}</div>
          </div>
        )}

        {/* Boss Relic Chest Dropped Herald Banner + Persistent Reminder while uncollected */}
        {run.chests.length > 0 && run.chestAlertSec > 0 && (
          <div className="herald-banner cedar-plaque mx-auto mt-1 w-full max-w-[340px] rounded-md border-2 border-[#ebd08c] px-3.5 py-2 shadow-[0_0_24px_rgba(253,224,71,0.42)]">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-[3px] bg-[#ebd08c] px-1.5 py-0.5 font-mono text-[8.5px] font-black tracking-widest text-[#1c161f] uppercase">
                ★ BOSS CHEST DROPPED
              </span>
              <span className="font-mono text-[9px] font-black text-[#fde047] uppercase">
                FOLLOW GOLD ARROW ▸
              </span>
            </div>
            <div className="mt-1 text-[10.5px] font-bold text-[#faf3e6]">
              Walk over the <span className="text-[#fde047]">{run.chestAlertLabel || 'Boss'}</span> Relic Chest to claim an upgrade!
            </div>
          </div>
        )}

        {run.chests.length > 0 && run.chestAlertSec <= 0 && (
          <div className="flex justify-center">
            <span className="cedar-plaque animate-pulse rounded-[4px] border border-[#ebd08c]/85 px-2.5 py-0.5 font-mono text-[9px] font-black tracking-wider text-[#fde047] uppercase">
              ★ RELIC CHEST WAITING ({run.chests.length}) · FOLLOW GOLD ARROW ▸
            </span>
          </div>
        )}

        {/* Compact Active World Event Progress Strip (after initial 5.5s herald) */}
        {ev && ev.alertSec <= 0 && (
          <div className="washi-scroll mx-auto mt-0.5 w-full max-w-[330px] rounded-md px-3 py-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[11px] font-black text-[#1c161f]">
                {ev.title}
              </span>
              <span className="font-mono text-[10px] font-black text-[#cf3a2b]">
                {Math.ceil(ev.remainingSec)}s
              </span>
            </div>
            <div className="text-[9.5px] font-medium text-[#5a4e42]">{ev.subtitle}</div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-[2px] bg-[#261e29]/15">
              <div
                className="h-full bg-gradient-to-r from-[#cf3a2b] to-[#c9963a] transition-all duration-100"
                style={{ width: `${evPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Gentle First-Run Hint */}
      {run.phase === 'playing' && run.bestSnap === 0 && run.runSec < 14 && (
        <div className="pointer-events-none absolute right-6 bottom-24 left-6 z-10 flex justify-center">
          <div className="washi-scroll rounded-md px-3.5 py-1.5 text-center text-[11px] font-bold text-[#1c161f]">
            Drag to glide — Circle foes or turrets to{' '}
            <span className="font-black text-[#cf3a2b]">LOOP SNAP</span>
          </div>
        </div>
      )}

      {/* Bottom Bar: Compact Carved Spell Talisman Slots (Pure 1-Thumb Gameplay — No Dash/Ult Buttons) */}
      <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex items-end justify-start gap-2">
        <div className="flex flex-1 flex-wrap gap-1.5 pb-0.5">
          {activeSkills.map((s) => {
            const evolved = run.evolvedSkills.includes(s.id);
            return (
              <div
                key={s.id}
                title={evolved ? s.evolutionName : `${s.name} Lv.${run.skills[s.id]}`}
                style={{
                  borderColor: evolved ? '#ebd08c' : `${s.color}77`,
                }}
                className={`relative grid h-8 w-8 place-items-center rounded-md border bg-[#18141e]/90 shadow-[0_2px_6px_rgba(0,0,0,0.6)] ${
                  evolved ? 'ring-1 ring-[#cf3a2b]' : ''
                }`}
              >
                <SpellTagIcon tag={s.tag} color={evolved ? '#ebd08c' : s.color} size={16} />
                <span
                  className={`absolute -right-1 -bottom-1 rounded-[3px] px-1 font-mono text-[8px] leading-[12px] font-black ${
                    evolved
                      ? 'hanko-seal'
                      : 'border border-[#c9963a]/50 bg-[#141117] text-[#f4ead6]'
                  }`}
                >
                  {evolved ? 'V' : run.skills[s.id]}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
