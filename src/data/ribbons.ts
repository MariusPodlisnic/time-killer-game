import type { RibbonSkinDefinition, RibbonSkinId } from '../core/types';

export const RIBBON_SKINS: Record<RibbonSkinId, RibbonSkinDefinition> = {
  default: {
    id: 'default',
    name: 'Spirit Silk',
    description: 'Adapts naturally to your active Spirit Animal’s signature colors.',
    cost: 0,
    primaryColor: 0x38bdf8,
    secondaryColor: 0xc084fc,
    hexPrimary: '#38bdf8',
    hexSecondary: '#c084fc',
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura Silk',
    description: 'Soft rose-blossom silk woven from twilight cherry petals.',
    cost: 120,
    primaryColor: 0xf9a8d4,
    secondaryColor: 0xfef08a,
    hexPrimary: '#f9a8d4',
    hexSecondary: '#fef08a',
  },
  gold: {
    id: 'gold',
    name: 'Liquid Gold',
    description: 'Radiant molten-amber ribbon shimmering like starlight.',
    cost: 180,
    primaryColor: 0xfde047,
    secondaryColor: 0xf97316,
    hexPrimary: '#fde047',
    hexSecondary: '#f97316',
  },
  void: {
    id: 'void',
    name: 'Void Plasma',
    description: 'Deep electric violet & neon magenta ribbon crackling with stardust.',
    cost: 240,
    primaryColor: 0xe879f9,
    secondaryColor: 0x6366f1,
    hexPrimary: '#e879f9',
    hexSecondary: '#6366f1',
  },
  prismatic: {
    id: 'prismatic',
    name: 'Prismatic Aurora',
    description: 'Living rainbow silk that continuously shifts through spectral hues!',
    cost: 350,
    primaryColor: 0x38bdf8,
    secondaryColor: 0xf472b6,
    hexPrimary: '#38bdf8',
    hexSecondary: '#f472b6',
    animatedRainbow: true,
  },
};

export const RIBBON_SKIN_LIST: RibbonSkinDefinition[] = Object.values(RIBBON_SKINS);
