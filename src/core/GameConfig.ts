export type SportType = 'pickleball' | 'badminton';
export type MatchMode = '1v1' | '2v2';
export type BotDifficulty = 'rookie' | 'pro' | 'ace';
export type TargetScore = 7 | 11 | 21;

export interface SportRules {
  sport: SportType;
  label: string;
  tagline: string;
  courtWidth: number;
  courtLength: number;
  halfW: number;
  halfL: number;
  doublesExtraW: number;
  netHeight: number;
  kitchenDepth: number;
  projectileRadius: number;
  gravity: number;
  airDrag: number;
  allowsBounce: boolean;
  bounceRestitution: number;
  enforceDoubleBounce: boolean;
  enforceKitchen: boolean;
}

export const SPORT_CONFIGS: Record<SportType, SportRules> = {
  pickleball: {
    sport: 'pickleball',
    label: 'Pickleball',
    tagline: 'Bóng có nảy • Luật 2 nảy & Kitchen',
    courtWidth: 6.1,
    courtLength: 13.4,
    halfW: 3.05,
    halfL: 6.7,
    doublesExtraW: 0.35,
    netHeight: 0.91,
    kitchenDepth: 2.13,
    projectileRadius: 0.135,
    gravity: -19.2,
    airDrag: 0.08,
    allowsBounce: true,
    bounceRestitution: 0.72,
    enforceDoubleBounce: true,
    enforceKitchen: true
  },
  badminton: {
    sport: 'badminton',
    label: 'Cầu Lông',
    tagline: 'Không nảy sân • Cầu bay bổng & Đập cháy lưới',
    courtWidth: 5.18,
    courtLength: 13.4,
    halfW: 2.59,
    halfL: 6.7,
    doublesExtraW: 0.46,
    netHeight: 1.55,
    kitchenDepth: 1.98, // Short service line
    projectileRadius: 0.13,
    gravity: -13.8,
    airDrag: 0.62,
    allowsBounce: false,
    bounceRestitution: 0.0,
    enforceDoubleBounce: false,
    enforceKitchen: false
  }
};

export interface DifficultyPreset {
  id: BotDifficulty;
  name: string;
  desc: string;
  speedScale: number;
  reactionDelay: number;
  aimError: number;
  smashChance: number;
  diveChance: number;
  perfectChance: number;
}

export const DIFFICULTIES: Record<BotDifficulty, DifficultyPreset> = {
  rookie: {
    id: 'rookie',
    name: 'Rookie',
    desc: 'Dễ thở',
    speedScale: 0.76,
    reactionDelay: 0.3,
    aimError: 0.75,
    smashChance: 0.35,
    diveChance: 0.08,
    perfectChance: 0.15
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    desc: 'Chắc tay',
    speedScale: 0.95,
    reactionDelay: 0.16,
    aimError: 0.35,
    smashChance: 0.72,
    diveChance: 0.32,
    perfectChance: 0.42
  },
  ace: {
    id: 'ace',
    name: 'Ace',
    desc: 'Không khoan nhượng',
    speedScale: 1.12,
    reactionDelay: 0.06,
    aimError: 0.12,
    smashChance: 0.92,
    diveChance: 0.6,
    perfectChance: 0.72
  }
};

export const SERVE_CLOCK_SECONDS = 25;
export const INPUT_BUFFER_MS = 230;
export const SPLIT_STEP_WINDOW_S = 0.2;

