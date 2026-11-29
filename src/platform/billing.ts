export type ProductId = 'sanctuary_pass' | 'essence_pouch' | 'essence_vault';

export interface StoreProduct {
  id: ProductId;
  title: string;
  priceDisplay: string;
  badge?: string;
  description: string;
  essenceGrant?: number;
  grantsRemoveAds?: boolean;
}

export const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: 'sanctuary_pass',
    title: 'Sanctuary Pass (No Ads)',
    priceDisplay: '$4.99',
    badge: 'BEST VALUE',
    description:
      'Removes all ads forever! Every Revive, Reroll, 2× Run Essence & 2× Offline Shrine becomes an instant 1-tap free claim + 300 ✦ bonus.',
    essenceGrant: 300,
    grantsRemoveAds: true,
  },
  {
    id: 'essence_pouch',
    title: 'Starlight Pouch',
    priceDisplay: '$1.99',
    description: 'Instant +600 ✦ Essence to unlock new Spirit Animals, Ribbon Skins & Sanctuary upgrades.',
    essenceGrant: 600,
  },
  {
    id: 'essence_vault',
    title: 'Astral Vault',
    priceDisplay: '$4.99',
    badge: '+40% BONUS',
    description: 'Instant +1,800 ✦ Essence to awaken your Sanctuary and unlock endgame Spirits.',
    essenceGrant: 1800,
  },
];

/**
 * Google Play Billing abstraction.
 * In local dev / web preview, resolves cleanly as a sandbox test purchase.
 * When publishing on Google Play (Milestone 7B), wire this to RevenueCat or capacitor-billing.
 */
export async function purchaseProduct(_productId: ProductId): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, 220));
  return true;
}

export async function restorePurchases(): Promise<ProductId[]> {
  await new Promise((resolve) => setTimeout(resolve, 180));
  return [];
}
