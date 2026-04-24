export const BOARD_COLS = 8;
export const BOARD_ROWS = 8;
export const CELL_SIZE = 45; // 8x45 = 360px width

// Colors Map (1: Coral, 2: Sky, 3: Mint, 4: Lemon, 5: Lavender)
export const COLORS = {
    1: '#ff8fab', // 珊瑚红
    2: '#74b9ff', // 天蓝
    3: '#55efc4', // 薄荷绿
    4: '#fdcb6e', // 柠檬黄
    5: '#a29bfe', // 淡紫
    6: '#fd79a8', // 粉钻
};

export const SHADOW_COLORS = {
    1: '#c9174a', 
    2: '#0652a8', 
    3: '#00876a', 
    4: '#c67c00', 
    5: '#4834d4', 
    6: '#e84393', 
};

export const LEVEL_GOALS = [500, 800, 1500, 2500, 3500, 5000, 7000, 10000, 12000, 15000];

export const SCORE = {
    BLOCK_PLACE: 10,
    BOMB_CLEAR: 20,
    LINE_CLEAR: 100,
};

export const BOMB = {
    MAX: 3,
    LINES_TO_EARN: 10,
};

