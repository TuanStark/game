export type VenueId =
  | 'blossom_gym'
  | 'meadow_park'
  | 'coral_beach'
  | 'twilight_rooftop'
  | 'frosty_peak';

export interface VenueDef {
  id: VenueId;
  name: string;
  subtitle: string;
  windMode: 'none' | 'light' | 'steady' | 'gusty';
  windStrength: number; // m/s^2 lateral drift
  skyColor: number;
  fogColor: number;
  courtColor: number;
  kitchenColor: number;
  surroundColor: number;
  lineColor: number;
  netPostColor: number;
  thumbGradient: string;
  thumbEmoji: string;
}

export const VENUES: VenueDef[] = [
  {
    id: 'blossom_gym',
    name: 'Blossom Gym',
    subtitle: 'Nhà thi đấu trong nhà • Không gió',
    windMode: 'none',
    windStrength: 0,
    skyColor: 0xfce7f3,
    fogColor: 0xfce7f3,
    courtColor: 0x3ecf8e,
    kitchenColor: 0x26b376,
    surroundColor: 0xf4be82,
    lineColor: 0xffffff,
    netPostColor: 0xf472b6,
    thumbGradient: 'linear-gradient(135deg, #fbcfe8 0%, #3ecf8e 100%)',
    thumbEmoji: '🌸'
  },
  {
    id: 'meadow_park',
    name: 'Meadow Park',
    subtitle: 'Công viên nắng ấm • Gió nhẹ',
    windMode: 'light',
    windStrength: 0.7,
    skyColor: 0xbae6fd,
    fogColor: 0xdcfce7,
    courtColor: 0x4ade80,
    kitchenColor: 0x22c55e,
    surroundColor: 0x86efac,
    lineColor: 0xffffff,
    netPostColor: 0x334155,
    thumbGradient: 'linear-gradient(135deg, #7dd3fc 0%, #4ade80 100%)',
    thumbEmoji: '🌳'
  },
  {
    id: 'coral_beach',
    name: 'Coral Beach',
    subtitle: 'Bãi biển rực nắng • Gió biển ngang',
    windMode: 'steady',
    windStrength: 1.3,
    skyColor: 0x7dd3fc,
    fogColor: 0xe0f2fe,
    courtColor: 0x38bdf8,
    kitchenColor: 0xf59e0b,
    surroundColor: 0xfde68a,
    lineColor: 0xffffff,
    netPostColor: 0xf97316,
    thumbGradient: 'linear-gradient(135deg, #38bdf8 0%, #fde68a 100%)',
    thumbEmoji: '🏖️'
  },
  {
    id: 'twilight_rooftop',
    name: 'Twilight Rooftop',
    subtitle: 'Sân thượng hoàng hôn • Gió thoảng',
    windMode: 'light',
    windStrength: 0.8,
    skyColor: 0x4c1d95,
    fogColor: 0x3b0764,
    courtColor: 0x0f766e,
    kitchenColor: 0x7c3aed,
    surroundColor: 0x312e81,
    lineColor: 0x5eead4,
    netPostColor: 0x22d3ee,
    thumbGradient: 'linear-gradient(135deg, #6d28d9 0%, #0d9488 100%)',
    thumbEmoji: '🌆'
  },
  {
    id: 'frosty_peak',
    name: 'Frosty Peak',
    subtitle: 'Đỉnh núi tuyết • Gió giật đổi hướng',
    windMode: 'gusty',
    windStrength: 1.65,
    skyColor: 0xe0f2fe,
    fogColor: 0xf0f9ff,
    courtColor: 0x60a5fa,
    kitchenColor: 0x2563eb,
    surroundColor: 0xe2e8f0,
    lineColor: 0xffffff,
    netPostColor: 0xf43f5e,
    thumbGradient: 'linear-gradient(135deg, #e0f2fe 0%, #60a5fa 100%)',
    thumbEmoji: '❄️'
  }
];

export function getVenueById(id: VenueId): VenueDef {
  return VENUES.find((v) => v.id === id) ?? VENUES[0];
}

