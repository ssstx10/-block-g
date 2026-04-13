export const SHAPES = {
    '1x1': { id: 1, matrix: [[1]], color: 1 },
    '1x2': { id: 2, matrix: [[1],[1]], color: 2 },
    '1x3': { id: 3, matrix: [[1],[1],[1]], color: 3 },
    '2x2': { id: 4, matrix: [[1,1],[1,1]], color: 4 },
    '2x3': { id: 5, matrix: [[1,1],[1,1],[1,1]], color: 5 },
    'L3':  { id: 6, matrix: [[1,0],[1,1]], color: 6 },
    'L3_rev': { id: 7, matrix: [[0,1],[1,1]], color: 1 },
    'T4':  { id: 8, matrix: [[1,1,1],[0,1,0]], color: 2 },
    'L5':  { id: 9, matrix: [[1,0,0],[1,0,0],[1,1,1]], color: 3 },
    'T5':  { id: 10, matrix: [[1,1,1],[0,1,0],[0,1,0]], color: 4 },
    'Cross': { id: 11, matrix: [[0,1,0],[1,1,1],[0,1,0]], color: 5 },
    '3x3': { id: 12, matrix: [[1,1,1],[1,1,1],[1,1,1]], color: 6 },
};

export const STAGE_POOLS = {
    1: ['1x1', '1x2', '1x3', '2x2', '2x3'], // Level 1-3
    2: ['1x1', '1x2', '1x3', '2x2', '2x3', 'L3', 'L3_rev', 'T4'], // Level 4-6
    3: Object.keys(SHAPES) // Level 7-10 (all shapes)
};

export function getRandomPieceForStage(stage) {
    let pool = STAGE_POOLS[1];
    if (stage >= 2) pool = STAGE_POOLS[2];
    if (stage >= 3) pool = STAGE_POOLS[3];

    const randomShapeKey = pool[Math.floor(Math.random() * pool.length)];
    const shapeDef = SHAPES[randomShapeKey];

    return Object.assign({}, shapeDef, { key: randomShapeKey });
}
