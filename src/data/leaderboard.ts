import type { CharacterId } from './characters';

export interface LeaderboardEntry {
  name: string;
  characterId: CharacterId;
  rankPoints: number;
  wins: number;
  isPlayer?: boolean;
}

const SEASONAL_RIVALS: LeaderboardEntry[] = [
  { name: 'Minh Khôi', characterId: 'mochi', rankPoints: 1640, wins: 84 },
  { name: 'Thảo Vy', characterId: 'pomu', rankPoints: 1420, wins: 61 },
  { name: 'Tuấn Kiệt', characterId: 'barnaby', rankPoints: 1290, wins: 43 },
  { name: 'Ngọc Hân', characterId: 'pip', rankPoints: 1120, wins: 22 },
  { name: 'Gia Bảo', characterId: 'sunny', rankPoints: 1045, wins: 11 }
];

export function getLeaderboard(
  tab: 'ranked' | 'wins',
  playerName: string,
  playerChar: CharacterId,
  playerRankPoints: number,
  playerWins: number
): LeaderboardEntry[] {
  const all: LeaderboardEntry[] = [
    ...SEASONAL_RIVALS,
    {
      name: playerName || 'Bạn',
      characterId: playerChar,
      rankPoints: playerRankPoints,
      wins: playerWins,
      isPlayer: true
    }
  ];

  all.sort((a, b) =>
    tab === 'ranked' ? b.rankPoints - a.rankPoints : b.wins - a.wins
  );
  return all;
}

