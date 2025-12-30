export const WORLD_CONFIG = {
  size: 20,
  wallHeight: 5,
  wallThickness: 0.5,
} as const

// パチンコゲーム設定
export const PACHINKO_CONFIG = {
  // 盤面サイズ
  boardWidth: 4,
  boardHeight: 6,
  boardDepth: 0.5,

  // ピン設定
  pinRadius: 0.1,
  pinHeight: 0.3,
  pinRowCount: 8,
  pinColCount: 6,
  pinSpacingX: 0.5,
  pinSpacingY: 0.6,

  // ボール設定
  ballRadius: 0.15,
  ballRestitution: 0.6, // 跳ね返り係数
  ballFriction: 0.1,
  ballLinearDamping: 0.1,
  ballGravityScale: 1.1, // 重力スケール（1.0がデフォルト、小さいほど軽く、大きいほど重い）

  // 壁設定
  wallThickness: 0.2,

  // ゴールエリア設定
  goalCount: 5,
  goalWidth: 0.7,
  goalHeight: 0.4,

  // ゲーム設定
  dropHeight: 3.5,
  maxBalls: 10,
} as const

export const COLORS = {
  ground: '#02d81b',
  wall: '#6d0404',
  decorations: {
    box: '#FFFF00',
    cylinder: '#4169E1',
    sphere: '#FFD700',
  },
  lightPost: '#696969',
  // パチンコ用カラー
  pachinko: {
    board: '#4c4c4d',
    boardEdge: '#3d3d5c',
    pin: '#ffd700',
    pinHit: '#ff6b6b',
    ball: '#ff4757',
    ballGlow: '#ff6b8a',
    wall: '#9baaae',
    goals: ['#ff6b6b', '#feca57', '#48dbfb', '#1dd1a1', '#ff9ff3'],
    goalDivider: '#5f5f7f',
  },
} as const
