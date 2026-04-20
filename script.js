const gridElement = document.getElementById('grid');
const runBtn = document.getElementById('run-btn');
const clearWallsBtn = document.getElementById('clear-walls-btn');
const resetBtn = document.getElementById('reset-btn');
const visitedCountEl = document.getElementById('visited-count');
const pathLengthEl = document.getElementById('path-length');
const statusMsgEl = document.getElementById('status-msg');

const COLS = 30;
const ROWS = 30;
let grid = [];
let startNode = { r: 5, c: 5 };
let endNode = { r: 25, c: 25 };
let isDraggingStart = false;
let isDraggingEnd = false;
let isDrawingWalls = false;
let running = false;

// Initialize Grid
function initGrid() {
    gridElement.style.gridTemplateColumns = `repeat(${COLS}, 15px)`;
    gridElement.style.gridTemplateRows = `repeat(${ROWS}, 15px)`;
    gridElement.innerHTML = '';
    grid = [];

    for (let r = 0; r < ROWS; r++) {
        const row = [];
        for (let c = 0; c < COLS; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.r = r;
            cell.dataset.c = c;
            
            cell.addEventListener('mousedown', (e) => handleMouseDown(r, c, cell, e));
            cell.addEventListener('mouseenter', () => handleMouseEnter(r, c, cell));
            cell.addEventListener('mouseup', handleMouseUp);
            
            gridElement.appendChild(cell);
            row.push({
                r, c,
                element: cell,
                isWall: false,
                isStart: (r === startNode.r && c === startNode.c),
                isEnd: (r === endNode.r && c === endNode.c),
                g: Infinity,
                h: Infinity,
                f: Infinity,
                parent: null
            });

            if (row[c].isStart) cell.classList.add('start');
            if (row[c].isEnd) cell.classList.add('end');
        }
        grid.push(row);
    }
}

function handleMouseDown(r, c, element, e) {
    if (running) return;
    if (r === startNode.r && c === startNode.c) {
        isDraggingStart = true;
    } else if (r === endNode.r && c === endNode.c) {
        isDraggingEnd = true;
    } else {
        isDrawingWalls = true;
        toggleWall(r, c);
    }
}

function handleMouseEnter(r, c, element) {
    if (running) return;
    if (isDraggingStart) {
        moveStart(r, c);
    } else if (isDraggingEnd) {
        moveEnd(r, c);
    } else if (isDrawingWalls) {
        toggleWall(r, c);
    }
}

function handleMouseUp() {
    isDraggingStart = false;
    isDraggingEnd = false;
    isDrawingWalls = false;
}

function toggleWall(r, c) {
    if ((r === startNode.r && c === startNode.c) || (r === endNode.r && c === endNode.c)) return;
    grid[r][c].isWall = !grid[r][c].isWall;
    grid[r][c].element.classList.toggle('wall', grid[r][c].isWall);
}

function moveStart(r, c) {
    if (grid[r][c].isWall || (r === endNode.r && c === endNode.c)) return;
    grid[startNode.r][startNode.c].isStart = false;
    grid[startNode.r][startNode.c].element.classList.remove('start');
    
    startNode = { r, c };
    grid[r][c].isStart = true;
    grid[r][c].element.classList.add('start');
}

function moveEnd(r, c) {
    if (grid[r][c].isWall || (r === startNode.r && c === startNode.c)) return;
    grid[endNode.r][endNode.c].isEnd = false;
    grid[endNode.r][endNode.c].element.classList.remove('end');
    
    endNode = { r, c };
    grid[r][c].isEnd = true;
    grid[r][c].element.classList.add('end');
}

// A* Algorithm
async function runAStar() {
    if (running) return;
    running = true;
    statusMsgEl.innerText = 'Searching...';
    statusMsgEl.style.color = 'var(--secondary-color)';
    resetSearchUI();

    const openSet = [grid[startNode.r][startNode.c]];
    grid[startNode.r][startNode.c].g = 0;
    grid[startNode.r][startNode.c].f = heuristic(startNode, endNode);

    let visitedCount = 0;

    while (openSet.length > 0) {
        // Find node with lowest f score
        let currentIdx = 0;
        for (let i = 1; i < openSet.length; i++) {
            if (openSet[i].f < openSet[currentIdx].f) currentIdx = i;
        }
        
        const current = openSet[currentIdx];

        if (current.r === endNode.r && current.c === endNode.c) {
            await drawPath(current);
            statusMsgEl.innerText = 'Path Found!';
            statusMsgEl.style.color = 'var(--secondary-color)';
            running = false;
            return;
        }

        openSet.splice(currentIdx, 1);
        
        if (!current.isStart && !current.isEnd) {
            current.element.classList.add('visited');
            visitedCount++;
            visitedCountEl.innerText = visitedCount;
        }

        // Neighbors
        const neighbors = getNeighbors(current);
        for (const neighbor of neighbors) {
            const tempG = current.g + 1;

            if (tempG < neighbor.g) {
                neighbor.parent = current;
                neighbor.g = tempG;
                neighbor.f = neighbor.g + heuristic(neighbor, endNode);
                if (!openSet.includes(neighbor)) {
                    openSet.push(neighbor);
                }
            }
        }

        await new Promise(r => setTimeout(r, 1)); // Faster animation delay
    }
    
    console.log("Search complete. No path found.");
    statusMsgEl.innerText = 'No Path Found!';
    statusMsgEl.style.color = 'var(--accent-color)';
    alert("No path found!");
    running = false;
}

function getNeighbors(node) {
    const neighbors = [];
    const dr = [-1, 1, 0, 0];
    const dc = [0, 0, -1, 1];

    for (let i = 0; i < 4; i++) {
        const r = node.r + dr[i];
        const c = node.c + dc[i];

        if (r >= 0 && r < ROWS && c >= 0 && c < COLS && !grid[r][c].isWall) {
            neighbors.push(grid[r][c]);
        }
    }
    return neighbors;
}

function heuristic(a, b) {
    return Math.abs(a.r - b.r) + Math.abs(a.c - b.c); // Manhattan
}

async function drawPath(endNode) {
    let current = endNode;
    let pathLen = 0;
    while (current.parent) {
        if (!current.isStart && !current.isEnd) {
            current.element.classList.remove('visited');
            current.element.classList.add('path');
        }
        current = current.parent;
        pathLen++;
        pathLengthEl.innerText = pathLen;
        await new Promise(r => setTimeout(r, 20));
    }
}

function resetSearchUI() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            grid[r][c].element.classList.remove('visited', 'path');
            grid[r][c].g = Infinity;
            grid[r][c].f = Infinity;
            grid[r][c].parent = null;
        }
    }
    visitedCountEl.innerText = '0';
    pathLengthEl.innerText = '0';
    statusMsgEl.innerText = '';
}

clearWallsBtn.addEventListener('click', () => {
    if (running) return;
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            grid[r][c].isWall = false;
            grid[r][c].element.classList.remove('wall');
        }
    }
    resetSearchUI();
});

resetBtn.addEventListener('click', () => {
    if (running) return;
    resetSearchUI();
});

runBtn.addEventListener('click', runAStar);

initGrid();
