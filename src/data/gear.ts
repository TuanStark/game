export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type PaddleId = 'wood' | 'carbon' | 'frying_pan' | 'cat_paw' | 'mech_keyboard';
export type BallSkinId = 'classic' | 'watermelon' | 'donut' | 'disco';
export type TrailId = 'coral' | 'rainbow' | 'blue_fire' | 'sakura';
export type AccessoryId = 'none' | 'sunglasses' | 'crown' | 'angel_wings' | 'pineapple_pack';
export type EmoteId = 'wave' | 'thumbs_up' | 'fire' | 'wink' | 'sweat' | 'gg';

export interface PaddleDef {
  id: PaddleId;
  name: string;
  rarity: Rarity;
  perkLabel: string;
  perkDesc: string;
  color: number;
  accentColor: number;
  costFeathers: number;
  perk: {
    perfectBonus?: number;
    driveBonus?: number;
    smashBonus?: number;
    dinkSpinBonus?: number;
    ultChargeBonus?: number;
  };
}

export interface BallSkinDef {
  id: BallSkinId;
  name: string;
  rarity: Rarity;
  desc: string;
  primaryColor: number;
  secondaryColor: number;
  costFeathers: number;
}

export interface TrailDef {
  id: TrailId;
  name: string;
  rarity: Rarity;
  desc: string;
  hexColor: number;
  costFeathers: number;
}

export interface AccessoryDef {
  id: AccessoryId;
  name: string;
  rarity: Rarity;
  desc: string;
  costFeathers: number;
}

export interface EmoteDef {
  id: EmoteId;
  emoji: string;
  text: string;
}

export const RARITY_LABELS: Record<Rarity, string> = {
  common: 'Thường',
  rare: 'Hiếm',
  epic: 'Sử Thi',
  legendary: 'Huyền Thoại'
};

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#94a3b8',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#facc15'
};

export const PADDLES: PaddleDef[] = [
  {
    id: 'wood',
    name: 'Vợt Xanh Cổ Điển',
    rarity: 'common',
    perkLabel: '+5% Vùng Perfect',
    perkDesc: 'Mở rộng nhẹ vùng canh Perfect Timing.',
    color: 0x67c3f3,
    accentColor: 0x3b5998,
    costFeathers: 0,
    perk: { perfectBonus: 0.05 }
  },
  {
    id: 'carbon',
    name: 'Vợt Carbon Pro',
    rarity: 'rare',
    perkLabel: '+5% Tốc độ Drive',
    perkDesc: 'Đường bóng thẳng căng và chuẩn xác hơn.',
    color: 0x1e293b,
    accentColor: 0xf45c96,
    costFeathers: 0,
    perk: { driveBonus: 0.05 }
  },
  {
    id: 'frying_pan',
    name: 'Vợt Chảo Rán',
    rarity: 'epic',
    perkLabel: '+8% Lực Smash',
    perkDesc: 'Phát tiếng "Keng!" vang dội khi đập bóng.',
    color: 0x334155,
    accentColor: 0xef4444,
    costFeathers: 280,
    perk: { smashBonus: 0.08 }
  },
  {
    id: 'cat_paw',
    name: 'Vợt Thú Bông Mèo',
    rarity: 'epic',
    perkLabel: '+8% Xoáy Dink',
    perkDesc: 'Phát tiếng "Meow!" dễ thương khi chạm bóng.',
    color: 0xffafcc,
    accentColor: 0xffffff,
    costFeathers: 280,
    perk: { dinkSpinBonus: 0.08 }
  },
  {
    id: 'mech_keyboard',
    name: 'Vợt Bàn Phím Cơ',
    rarity: 'legendary',
    perkLabel: '+10% Hồi Ultimate',
    perkDesc: 'Phát tiếng phím cơ Clicky RGB vui tai.',
    color: 0x0f172a,
    accentColor: 0x22d3ee,
    costFeathers: 480,
    perk: { ultChargeBonus: 0.1 }
  }
];

export const BALL_SKINS: BallSkinDef[] = [
  {
    id: 'classic',
    name: 'Bóng Vàng Tiêu Chuẩn',
    rarity: 'common',
    desc: 'Quả bóng nhựa có lỗ cổ điển sáng rõ.',
    primaryColor: 0xd9f919,
    secondaryColor: 0x849b0a,
    costFeathers: 0
  },
  {
    id: 'watermelon',
    name: 'Bóng Dưa Hấu',
    rarity: 'rare',
    desc: 'Tươi mát cho những trận đấu mùa hè.',
    primaryColor: 0x2dc653,
    secondaryColor: 0x14532d,
    costFeathers: 150
  },
  {
    id: 'donut',
    name: 'Bánh Donut Cốm',
    rarity: 'epic',
    desc: 'Phủ kem dâu ngọt ngào đầy màu sắc.',
    primaryColor: 0xf472b6,
    secondaryColor: 0xfbbf24,
    costFeathers: 260
  },
  {
    id: 'disco',
    name: 'Quả Cầu Disco',
    rarity: 'legendary',
    desc: 'Lấp lánh ánh sáng giữa nhà thi đấu.',
    primaryColor: 0xe2e8f0,
    secondaryColor: 0x38bdf8,
    costFeathers: 420
  }
];

export const TRAILS: TrailDef[] = [
  {
    id: 'coral',
    name: 'Dải Hồng Pastel',
    rarity: 'common',
    desc: 'Dải ruy-băng hồng mượt mà đặc trưng.',
    hexColor: 0xf45c96,
    costFeathers: 0
  },
  {
    id: 'rainbow',
    name: 'Dải Vàng Nắng',
    rarity: 'rare',
    desc: 'Ánh vàng rực rỡ theo từng đường bóng.',
    hexColor: 0xfacc15,
    costFeathers: 0
  },
  {
    id: 'blue_fire',
    name: 'Dải Xanh Ngọc',
    rarity: 'epic',
    desc: 'Sắc xanh mát mắt cực nổi trên sân.',
    hexColor: 0x38bdf8,
    costFeathers: 200
  },
  {
    id: 'sakura',
    name: 'Cánh Hoa Anh Đào',
    rarity: 'legendary',
    desc: 'Hồng phấn mềm mại như sân Blossom Gym.',
    hexColor: 0xf9a8d4,
    costFeathers: 320
  }
];

export const ACCESSORIES: AccessoryDef[] = [
  { id: 'none', name: 'Mặc định', rarity: 'common', desc: 'Gọn gàng tối giản.', costFeathers: 0 },
  { id: 'sunglasses', name: 'Kính Râm Ngầu', rarity: 'rare', desc: 'Phong cách cực chất.', costFeathers: 160 },
  { id: 'pineapple_pack', name: 'Balo Quả Dứa', rarity: 'rare', desc: 'Dễ thương hết nấc.', costFeathers: 200 },
  { id: 'angel_wings', name: 'Cánh Thiên Thần', rarity: 'epic', desc: 'Cặp cánh trắng nhỏ xinh.', costFeathers: 300 },
  { id: 'crown', name: 'Vương Miện Vàng', rarity: 'legendary', desc: 'Biểu tượng nhà vô địch.', costFeathers: 450 }
];

export const EMOTES: EmoteDef[] = [
  { id: 'wave', emoji: '👋', text: 'Xin chào!' },
  { id: 'thumbs_up', emoji: '👍', text: 'Đánh hay lắm!' },
  { id: 'fire', emoji: '🔥', text: 'Cháy lên!' },
  { id: 'wink', emoji: '😉', text: 'Dễ ợt!' },
  { id: 'sweat', emoji: '😅', text: 'Suýt nữa!' },
  { id: 'gg', emoji: '🏆', text: 'GG!' }
];

export function getPaddleById(id: PaddleId): PaddleDef {
  return PADDLES.find((p) => p.id === id) ?? PADDLES[0];
}

export function getBallSkinById(id: BallSkinId): BallSkinDef {
  return BALL_SKINS.find((b) => b.id === id) ?? BALL_SKINS[0];
}

export function getTrailById(id: TrailId): TrailDef {
  return TRAILS.find((t) => t.id === id) ?? TRAILS[0];
}
