import { useEffect, useRef, useState } from 'react';
import { attachHaptics } from './audio/haptics';
import { SynthEngine } from './audio/synthEngine';
import type {
  MapId,
  RibbonSkinId,
  RunState,
  SanctuaryUpgradeId,
  SaveData,
  SkillId,
  SpiritId,
  UserSettings,
} from './core/types';
import { LumenWeaveEngine } from './engine/gameEngine';
import { showRewardedAd } from './platform/ads';
import { attachAndroidLifecycle } from './platform/androidLifecycle';
import { type ProductId, purchaseProduct, restorePurchases, STORE_PRODUCTS } from './platform/billing';
import { PixiStageRenderer } from './renderer/pixiStage';
import { CodexModal } from './ui/CodexModal';
import { LevelUpDraft } from './ui/LevelUpDraft';
import { MainMenu } from './ui/MainMenu';
import { PauseModal } from './ui/PauseModal';
import { RealmVictoryModal } from './ui/RealmVictoryModal';
import { RelicChestModal } from './ui/RelicChestModal';
import { RunHud } from './ui/RunHud';
import { RunSummary } from './ui/RunSummary';
import { SanctuaryShop } from './ui/SanctuaryShop';
import { SettingsModal } from './ui/SettingsModal';
import { SpiritSelect } from './ui/SpiritSelect';
import { StoreModal } from './ui/StoreModal';

type MenuModal = 'none' | 'spirits' | 'shop' | 'codex' | 'store' | 'settings';

export function App() {
  const engineRef = useRef<LumenWeaveEngine | null>(null);
  if (!engineRef.current) engineRef.current = new LumenWeaveEngine();
  const engine = engineRef.current;

  const synthRef = useRef<SynthEngine | null>(null);
  if (!synthRef.current) synthRef.current = new SynthEngine();
  const synth = synthRef.current;

  const stageHostRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<PixiStageRenderer | null>(null);
  const stickRef = useRef({ active: false, originX: 0, originY: 0, dx: 0, dy: 0 });

  const [runSnap, setRunSnap] = useState<RunState>(() => ({ ...engine.getRun() }));
  const [saveSnap, setSaveSnap] = useState<SaveData>(() => ({ ...engine.getSave() }));
  const [offlineEssence, setOfflineEssence] = useState<number>(() =>
    engine.getOfflineShrineEssence(),
  );
  const [modal, setModal] = useState<MenuModal>('none');
  const [previewSpirit, setPreviewSpirit] = useState<SpiritId>(() => engine.getSave().selectedSpirit);
  const [muted, setMuted] = useState(false);
  const [doubledClaimed, setDoubledClaimed] = useState(false);

  const syncUi = () => {
    setRunSnap({ ...engine.getRun() });
    setSaveSnap({ ...engine.getSave() });
    setOfflineEssence(engine.getOfflineShrineEssence());
  };

  useEffect(() => {
    const host = stageHostRef.current;
    if (!host) return;

    const renderer = new PixiStageRenderer();
    rendererRef.current = renderer;
    renderer.setReducedMotion(engine.getSave().settings.reducedMotion);
    synth.applySettings(engine.getSave().settings);
    let destroyed = false;
    let rafId = 0;

    const detachAudio = synth.attachToEngine(engine.events);
    const detachHaptics = attachHaptics(engine.events, () => engine.getSave().settings.hapticsEnabled);
    const detachAndroid = attachAndroidLifecycle({
      onBackButton: () => {
        const phase = engine.getRun().phase;
        if (phase === 'playing') {
          stickRef.current.active = false;
          stickRef.current.dx = 0;
          stickRef.current.dy = 0;
          engine.pauseRun();
          syncUi();
        } else if (phase === 'paused') {
          engine.resumeRun();
          syncUi();
        } else {
          setModal('none');
        }
      },
      onBackground: () => {
        if (engine.getRun().phase === 'playing') {
          stickRef.current.active = false;
          stickRef.current.dx = 0;
          stickRef.current.dy = 0;
          engine.pauseRun();
          syncUi();
        }
      },
    });
    const detachPhaseSync = engine.events.onAny((ev) => {
      if (
        ev.type === 'level_up' ||
        ev.type === 'chest_opened' ||
        ev.type === 'realm_conquered' ||
        ev.type === 'run_over'
      ) {
        stickRef.current.active = false;
        stickRef.current.dx = 0;
        stickRef.current.dy = 0;
        syncUi();
      }
    });

    renderer.mount(host, engine.events).then(() => {
      if (destroyed) {
        renderer.destroy();
        return;
      }

      let last = performance.now();
      let hudAccum = 0;

      const loop = (now: number) => {
        if (destroyed) return;
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;

        const frozen = renderer.consumeHitStop(dt);
        if (!frozen) {
          engine.tick(dt, stickRef.current);
        }
        renderer.render(engine.getRun(), dt, stickRef.current);

        // Update adaptive Lo-Fi music context & refresh HUD cleanly at ~16fps
        hudAccum += dt;
        if (hudAccum >= 0.06) {
          hudAccum = 0;
          const r = engine.getRun();
          synth.setMusicContext({
            playing: r.phase === 'playing',
            flowCombo: r.flowCombo,
            bossActive: r.enemies.some((e) => e.kind === 'boss'),
            bossPhase2: r.enemies.some((e) => e.kind === 'boss' && e.bossPhase === 2),
            feverActive: r.feverSec > 0,
            mapId: r.mapId,
          });
          if (r.phase === 'playing') {
            setRunSnap({ ...r });
          }
        }

        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (engine.getRun().phase !== 'playing') return;
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        synth.unlock();
        if (engine.triggerDash(stickRef.current)) syncUi();
      } else if (e.code === 'KeyE' || e.code === 'KeyQ') {
        synth.unlock();
        if (engine.triggerUltimate()) syncUi();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      destroyed = true;
      cancelAnimationFrame(rafId);
      detachAudio();
      detachHaptics();
      detachAndroid();
      detachPhaseSync();
      synth.destroy();
      renderer.destroy();
      rendererRef.current = null;
    };
  }, [engine, synth]);

  // 1-Thumb Floating Virtual Joystick pointer wiring
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    synth.unlock();
    if (engine.getRun().phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    stickRef.current = {
      active: true,
      originX: e.clientX - rect.left,
      originY: e.clientY - rect.top,
      dx: 0,
      dy: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stickRef.current.active || engine.getRun().phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const vx = x - stickRef.current.originX;
    const vy = y - stickRef.current.originY;
    const d = Math.hypot(vx, vy);
    const maxR = 42;
    if (d > 3) {
      const mag = Math.min(1, d / maxR);
      stickRef.current.dx = (vx / d) * mag;
      stickRef.current.dy = (vy / d) * mag;
    } else {
      stickRef.current.dx = 0;
      stickRef.current.dy = 0;
    }
  };

  const endStick = () => {
    stickRef.current.active = false;
    stickRef.current.dx = 0;
    stickRef.current.dy = 0;
  };

  const handleStartRun = (overrideSpiritId?: SpiritId, isDaily = false) => {
    synth.unlock();
    setModal('none');
    setDoubledClaimed(false);
    engine.startRun(overrideSpiritId, isDaily);
    synth.chord([0, 2, 4], 0.09);
    syncUi();
  };

  const handleClaimLogin = () => {
    synth.unlock();
    if (engine.claimDailyLogin()) {
      synth.chord([0, 2, 4, 6, 8], 0.11);
      syncUi();
    }
  };

  const handleClaimMilestone = (id: string) => {
    synth.unlock();
    if (engine.claimMilestone(id) > 0) {
      synth.chord([1, 3, 5, 7], 0.1);
      syncUi();
    }
  };

  const handleSelectOrUnlockRibbon = (id: RibbonSkinId) => {
    synth.unlock();
    if (engine.selectOrUnlockRibbon(id)) {
      synth.chord([0, 2, 4, 6], 0.09);
      syncUi();
    }
  };

  const handleUpdateSettings = (partial: Partial<UserSettings>) => {
    const next = engine.updateSettings(partial);
    synth.applySettings(next);
    rendererRef.current?.setReducedMotion(next.reducedMotion);
    syncUi();
  };

  const handlePurchase = async (productId: ProductId) => {
    synth.unlock();
    const ok = await purchaseProduct(productId);
    if (!ok) return;
    const prod = STORE_PRODUCTS.find((p) => p.id === productId);
    if (prod) {
      engine.grantStoreReward(prod.essenceGrant ?? 0, Boolean(prod.grantsRemoveAds));
      synth.chord([0, 2, 4, 6, 8], 0.12);
      syncUi();
    }
  };

  const handleRestorePurchases = async () => {
    const ids = await restorePurchases();
    if (ids.includes('sanctuary_pass')) {
      engine.grantStoreReward(0, true);
      syncUi();
    }
  };

  const handleTriggerDash = () => {
    synth.unlock();
    if (engine.triggerDash(stickRef.current)) {
      syncUi();
    }
  };

  const handleTriggerUltimate = () => {
    synth.unlock();
    if (engine.triggerUltimate()) {
      syncUi();
    }
  };

  const handleClaimShrine = async (doubled: boolean) => {
    synth.unlock();
    if (doubled) {
      const ok = await showRewardedAd('double_shrine', saveSnap.removeAds);
      if (!ok) return;
    }
    engine.claimOfflineShrine(doubled);
    synth.chord([1, 3, 5, 7], 0.1);
    syncUi();
  };

  const handleSelectOrUnlockSpirit = (id: SpiritId) => {
    synth.unlock();
    if (engine.selectOrUnlockSpirit(id)) {
      synth.chord([0, 2, 4, 6], 0.1);
      syncUi();
    }
  };

  const handleBuySanctuaryUpgrade = (id: SanctuaryUpgradeId) => {
    synth.unlock();
    if (engine.buySanctuaryUpgrade(id)) {
      synth.chord([0, 2, 4], 0.09);
      syncUi();
    }
  };

  const handlePickDraft = (id: SkillId) => {
    synth.unlock();
    engine.pickDraftChoice(id);
    synth.templeBell(0.14);
    synth.chord([0, 2, 4, 7, 9], 0.13);
    syncUi();
  };

  const handleRerollDraft = async () => {
    synth.unlock();
    if (engine.getRun().freeRerollsLeft > 0) {
      engine.rerollDraftChoices(true);
      synth.glass(5, 0.08);
      syncUi();
      return;
    }
    const ok = await showRewardedAd('reroll', saveSnap.removeAds);
    if (!ok) return;
    engine.rerollDraftChoices(false);
    synth.glass(5, 0.08);
    syncUi();
  };

  const handleRevive = async () => {
    synth.unlock();
    const ok = await showRewardedAd('revive', saveSnap.removeAds);
    if (!ok) return;
    engine.reviveRun();
    synth.chord([2, 4, 6, 8], 0.11);
    syncUi();
  };

  const handleDoubleEssence = async () => {
    synth.unlock();
    const ok = await showRewardedAd('double_run', saveSnap.removeAds);
    if (!ok) return;
    engine.claimDoubleRunEssence();
    setDoubledClaimed(true);
    synth.chord([0, 3, 5, 7], 0.11);
    syncUi();
  };

  return (
    <div className="flex h-full w-full items-center justify-center bg-[#0e0c11] sm:p-3">
      <div className="relative h-full w-full max-w-[430px] overflow-hidden bg-[#141117] shadow-[0_32px_90px_rgba(0,0,0,0.88)] sm:max-h-[850px] sm:rounded-[28px] sm:ring-1 sm:ring-[#c9963a]/40">
        {/* PixiJS WebGL Canvas Stage */}
        <div
          ref={stageHostRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endStick}
          onPointerCancel={endStick}
          className="h-full w-full touch-none"
        />

        {/* Phase Overlays */}
        {runSnap.phase === 'menu' && (
          <MainMenu
            save={saveSnap}
            offlineEssence={offlineEssence}
            dailyChallenge={engine.getTodayChallenge()}
            dailyDone={saveSnap.completedDailyDate === engine.getTodayChallenge().dateKey}
            canClaimLogin={engine.canClaimDailyLogin()}
            nextLoginDay={engine.getNextLoginDay()}
            onPlay={() => handleStartRun()}
            onPlayDaily={() => handleStartRun(undefined, true)}
            onSelectMap={(mapId: MapId) => {
              synth.unlock();
              engine.selectMap(mapId);
              synth.glass(5, 0.06);
              syncUi();
            }}
            onOpenSpirits={() => setModal('spirits')}
            onOpenShop={() => setModal('shop')}
            onOpenCodex={() => setModal('codex')}
            onOpenStore={() => setModal('store')}
            onOpenSettings={() => setModal('settings')}
            onClaimShrine={handleClaimShrine}
            onClaimLogin={handleClaimLogin}
            onChangeAscension={(next) => {
              engine.setSelectedAscension(next);
              synth.glass(4 + next, 0.06);
              syncUi();
            }}
          />
        )}

        {(runSnap.phase === 'playing' ||
          runSnap.phase === 'paused' ||
          runSnap.phase === 'draft' ||
          runSnap.phase === 'chest' ||
          runSnap.phase === 'victory') && (
          <RunHud
            run={runSnap}
            muted={muted}
            onToggleMute={() => {
              synth.unlock();
              setMuted(synth.toggleMute());
            }}
            onTriggerDash={handleTriggerDash}
            onTriggerUltimate={handleTriggerUltimate}
            onPause={() => {
              endStick();
              engine.pauseRun();
              syncUi();
            }}
          />
        )}

        {runSnap.phase === 'paused' && (
          <PauseModal
            run={runSnap}
            settings={saveSnap.settings}
            onUpdateSettings={handleUpdateSettings}
            onResume={() => {
              engine.resumeRun();
              syncUi();
            }}
            onEndAndBank={() => {
              engine.returnToMenu(true);
              syncUi();
            }}
          />
        )}

        {runSnap.phase === 'draft' && (
          <LevelUpDraft
            run={runSnap}
            hasRemoveAds={saveSnap.removeAds}
            onPick={handlePickDraft}
            onReroll={handleRerollDraft}
          />
        )}

        {runSnap.phase === 'chest' && runSnap.pendingChestReward && (
          <RelicChestModal
            reward={runSnap.pendingChestReward}
            onClaim={() => {
              synth.unlock();
              engine.dismissChest();
              synth.note(7, 0.1, 0.5);
              syncUi();
            }}
          />
        )}

        {runSnap.phase === 'victory' && (
          <RealmVictoryModal
            run={runSnap}
            onExtract={() => {
              synth.unlock();
              engine.extractVictory();
              synth.chord([0, 2, 4, 6, 8], 0.13);
              syncUi();
            }}
            onEndless={() => {
              synth.unlock();
              engine.continueEndless();
              synth.chord([2, 4, 6, 9], 0.12);
              syncUi();
            }}
          />
        )}

        {runSnap.phase === 'gameover' && (
          <RunSummary
            run={runSnap}
            hasRemoveAds={saveSnap.removeAds}
            doubledClaimed={doubledClaimed}
            onRevive={handleRevive}
            onDoubleEssence={handleDoubleEssence}
            onRetry={() => handleStartRun(runSnap.spiritId)}
            onOpenSanctuary={() => {
              engine.returnToMenu(false);
              setModal('shop');
              syncUi();
            }}
          />
        )}

        {modal === 'spirits' && (
          <SpiritSelect
            save={saveSnap}
            previewSpirit={previewSpirit}
            onPreviewSpirit={(id) => {
              setPreviewSpirit(id);
              engine.getRun().spiritId = id;
              synth.glass(4, 0.06);
            }}
            onSelectOrUnlock={(id) => {
              handleSelectOrUnlockSpirit(id);
              setPreviewSpirit(id);
            }}
            onTryPreview={(id) => handleStartRun(id)}
            onClose={() => {
              const eq = engine.getSave().selectedSpirit;
              setPreviewSpirit(eq);
              engine.getRun().spiritId = eq;
              setModal('none');
            }}
          />
        )}

        {modal === 'shop' && (
          <SanctuaryShop
            save={saveSnap}
            onBuy={handleBuySanctuaryUpgrade}
            onClose={() => setModal('none')}
          />
        )}

        {modal === 'codex' && (
          <CodexModal
            save={saveSnap}
            onClaimMilestone={handleClaimMilestone}
            onSelectOrUnlockRibbon={handleSelectOrUnlockRibbon}
            onClose={() => setModal('none')}
          />
        )}

        {modal === 'store' && (
          <StoreModal
            save={saveSnap}
            onPurchase={handlePurchase}
            onRestore={handleRestorePurchases}
            onClose={() => setModal('none')}
          />
        )}

        {modal === 'settings' && (
          <SettingsModal
            settings={saveSnap.settings}
            onUpdateSettings={handleUpdateSettings}
            onResetSave={() => {
              engine.resetProgress();
              setPreviewSpirit('kori');
              syncUi();
            }}
            onClose={() => setModal('none')}
          />
        )}
      </div>
    </div>
  );
}
