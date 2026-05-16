export const CELL_SIZE = 48;
export const COLS = 20;
export const ROWS = 13;
export const CANVAS_W = COLS * CELL_SIZE;
export const CANVAS_H = ROWS * CELL_SIZE;

// Path: list of [col, row] waypoints
export const PATH = [
  [0,6],[1,6],[2,6],[3,6],[4,6],[4,5],[4,4],[4,3],
  [5,3],[6,3],[7,3],[8,3],[8,4],[8,5],[8,6],[8,7],
  [9,7],[10,7],[11,7],[11,6],[11,5],[11,4],[11,3],
  [12,3],[13,3],[14,3],[14,4],[14,5],[14,6],[14,7],[14,8],[14,9],
  [13,9],[12,9],[11,9],[10,9],[9,9],[8,9],[7,9],[7,10],
  [7,11],[8,11],[9,11],[10,11],[11,11],[12,11],[13,11],
  [14,11],[15,11],[16,11],[16,10],[16,9],[16,8],[16,7],
  [17,7],[18,7],[19,7]
];

export const TOWER_TYPES = {
  basic: {
    name: '기본 포탑',
    cost: 50,
    damage: 20,
    range: 2.5,
    fireRate: 60, // frames between shots
    color: '#4fc3f7',
    projectileColor: '#4fc3f7',
    projectileSpeed: 5,
  },
  sniper: {
    name: '저격 포탑',
    cost: 100,
    damage: 80,
    range: 5,
    fireRate: 120,
    color: '#ef5350',
    projectileColor: '#ef5350',
    projectileSpeed: 8,
  },
  splash: {
    name: '폭발 포탑',
    cost: 150,
    damage: 40,
    range: 2,
    fireRate: 90,
    splashRadius: 1.2,
    color: '#ff9800',
    projectileColor: '#ff9800',
    projectileSpeed: 4,
  },
  slow: {
    name: '냉각 포탑',
    cost: 80,
    damage: 10,
    range: 2.5,
    fireRate: 50,
    slowFactor: 0.4,
    slowDuration: 120,
    color: '#b39ddb',
    projectileColor: '#b39ddb',
    projectileSpeed: 4,
  },
};

export const WAVE_CONFIGS = [
  { count: 10, hp: 60,  speed: 1.0, reward: 8,  color: '#66bb6a' },
  { count: 15, hp: 100, speed: 1.2, reward: 10, color: '#26c6da' },
  { count: 20, hp: 160, speed: 1.0, reward: 12, color: '#ab47bc' },
  { count: 15, hp: 200, speed: 1.5, reward: 15, color: '#ef5350' },
  { count: 25, hp: 300, speed: 1.2, reward: 20, color: '#ffa726' },
  { count: 20, hp: 500, speed: 1.0, reward: 30, color: '#ec407a' },
  { count: 30, hp: 400, speed: 1.8, reward: 25, color: '#42a5f5' },
  { count: 15, hp: 1000,speed: 1.2, reward: 50, color: '#ff7043' },
];
