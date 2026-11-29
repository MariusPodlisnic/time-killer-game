export type RewardPlacement = 'revive' | 'reroll' | 'double_run' | 'double_shrine';

/**
 * Platform Rewarded-Ad abstraction.
 * In web/dev mode (or if user owns the Remove-Ads Sanctuary Pass), resolves cleanly;
 * in Phase 4 Android build, swap the body to call @capacitor-community/admob.
 */
export async function showRewardedAd(
  _placement: RewardPlacement,
  hasRemoveAdsPass: boolean,
): Promise<boolean> {
  if (hasRemoveAdsPass) return true;
  // Clean instant dev mock so every monetization hook can be playtested without SDK friction
  await new Promise((resolve) => setTimeout(resolve, 180));
  return true;
}
