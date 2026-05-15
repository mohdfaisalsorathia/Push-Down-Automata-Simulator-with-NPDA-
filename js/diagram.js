/**
 * 📈 Transition Diagram Generator for PDA Simulator
 * 
 * Generates SVG-based state transition diagrams showing:
 * - States as circles (start state with incoming arrow, accept states with double circle)
 * - Transitions as arrows with labels (input, stackTop → stackPush)
 * - Self-loops for transitions that stay in the same state
 * - Color coding for different state types
 */

// State colors
const STATE_COLORS = {
    start: { fill: '#667eea', stroke: '#5a6fd6' },
    accept: { fill: '#43cea2', stroke: '#38b892' },
    startAccept: { fill: '#f7971e', stroke: '#e08a1a' },
    normal: { fill: '#764ba2', stroke: '#6a4193' }
};

const RADIUS = 30;
const ARROW_HEAD_SIZE = 8;

/**
 * Generate the transition diagram for a given PDA definition.
 * @param {Object} pdaDef - { states, transitions (raw text), startState, acceptStates }
 * @returns {string} SVG markup
 */
export function generateTransitionDiagram(pdaDef) {
    const { states, startState, acceptStates, transitions } = pdaDef;

    if (!states || states.length === 0) return '';

    const stateList = states.split(',').map(s => s.trim()).filter(s => s);
    const acceptList = acceptStates.split(',').map(s => s.trim()).filter(s => s);

    // Parse transitions
    const parsedTransitions = parseTransitionsForDiagram(transitions);

    // Group transitions by (fromState, toState) for label merging
    const edgeMap = {};
    for (const t of parsedTransitions) {
        const key = `${t.from}__${t.to}`;
        if (!edgeMap[key]) edgeMap[key] = [];
        edgeMap[key].push(t.label);
    }

    // Layout: arrange states in a smart layout
    const positions = computeStatePositions(stateList, startState, acceptList, edgeMap);

    // Compute SVG dimensions
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const pos of Object.values(positions)) {
        minX = Math.min(minX, pos.x);
        minY = Math.min(minY, pos.y);
        maxX = Math.max(maxX, pos.x);
        maxY = Math.max(maxY, pos.y);
    }

    const padding = 100;
    const svgWidth = (maxX - minX) + padding * 2;
    const svgHeight = (maxY - minY) + padding * 2;
    const offsetX = -minX + padding;
    const offsetY = -minY + padding;

    let svg = `<svg class="td-svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg">`;

    // Defs: arrowheads
    svg += `
    <defs>
        <marker id="arrowhead" markerWidth="${ARROW_HEAD_SIZE}" markerHeight="${ARROW_HEAD_SIZE}" 
                refX="${ARROW_HEAD_SIZE}" refY="${ARROW_HEAD_SIZE / 2}" orient="auto" markerUnits="userSpaceOnUse">
            <polygon points="0 0, ${ARROW_HEAD_SIZE} ${ARROW_HEAD_SIZE / 2}, 0 ${ARROW_HEAD_SIZE}" fill="#8892b0"/>
        </marker>
        <marker id="arrowhead-start" markerWidth="${ARROW_HEAD_SIZE}" markerHeight="${ARROW_HEAD_SIZE}" 
                refX="${ARROW_HEAD_SIZE}" refY="${ARROW_HEAD_SIZE / 2}" orient="auto" markerUnits="userSpaceOnUse">
            <polygon points="0 0, ${ARROW_HEAD_SIZE} ${ARROW_HEAD_SIZE / 2}, 0 ${ARROW_HEAD_SIZE}" fill="#667eea"/>
        </marker>
    </defs>`;

    // Draw edges first (so they appear behind nodes)
    const drawnSelfLoopOffsets = {};
    for (const key in edgeMap) {
        const [from, to] = key.split('__');
        const labels = edgeMap[key];
        const fromPos = { x: positions[from].x + offsetX, y: positions[from].y + offsetY };
        const toPos = { x: positions[to].x + offsetX, y: positions[to].y + offsetY };

        if (from === to) {
            // Self-loop
            if (!drawnSelfLoopOffsets[from]) drawnSelfLoopOffsets[from] = 0;
            svg += drawSelfLoop(fromPos, labels, drawnSelfLoopOffsets[from]);
            drawnSelfLoopOffsets[from]++;
        } else {
            // Check if reverse edge exists
            const reverseKey = `${to}__${from}`;
            const hasReverse = edgeMap[reverseKey] !== undefined;
            svg += drawEdge(fromPos, toPos, labels, hasReverse);
        }
    }

    // Draw start arrow
    const startPos = { x: positions[startState].x + offsetX, y: positions[startState].y + offsetY };
    svg += `<line x1="${startPos.x - 60}" y1="${startPos.y}" x2="${startPos.x - RADIUS - 2}" y2="${startPos.y}" class="td-start-arrow"/>`;
    svg += `<text x="${startPos.x - 60}" y="${startPos.y - 10}" class="td-legend" text-anchor="middle">start</text>`;

    // Draw states
    for (const state of stateList) {
        const pos = { x: positions[state].x + offsetX, y: positions[state].y + offsetY };
        const isStart = state === startState;
        const isAccept = acceptList.includes(state);

        let colorScheme;
        if (isStart && isAccept) colorScheme = STATE_COLORS.startAccept;
        else if (isStart) colorScheme = STATE_COLORS.start;
        else if (isAccept) colorScheme = STATE_COLORS.accept;
        else colorScheme = STATE_COLORS.normal;

        svg += `<g class="td-state">`;
        svg += `<circle cx="${pos.x}" cy="${pos.y}" r="${RADIUS}" fill="${colorScheme.fill}" stroke="${colorScheme.stroke}" class="td-state-circle"/>`;

        // Accept state double ring
        if (isAccept) {
            svg += `<circle cx="${pos.x}" cy="${pos.y}" r="${RADIUS - 5}" fill="none" stroke="white" class="td-accept-ring" stroke-width="2"/>`;
        }

        svg += `<text x="${pos.x}" y="${pos.y}" class="td-state-label">${state}</text>`;
        svg += `</g>`;
    }

    // Legend
    const legendY = svgHeight - 30;
    svg += `<text x="15" y="${legendY}" class="td-legend-title">Legend:</text>`;
    svg += `<circle cx="85" cy="${legendY - 4}" r="7" fill="${STATE_COLORS.start.fill}"/>`;
    svg += `<text x="97" y="${legendY}" class="td-legend">Start</text>`;
    svg += `<circle cx="145" cy="${legendY - 4}" r="7" fill="${STATE_COLORS.accept.fill}"/>`;
    svg += `<circle cx="145" cy="${legendY - 4}" r="4" fill="none" stroke="white" stroke-width="1.5"/>`;
    svg += `<text x="157" y="${legendY}" class="td-legend">Accept</text>`;
    svg += `<text x="215" y="${legendY}" class="td-legend">Transition: input, stackTop → push</text>`;

    svg += `</svg>`;
    return svg;
}

/**
 * Parse transition text into structured objects
 */
function parseTransitionsForDiagram(text) {
    if (!text) return [];
    const lines = text.split('\n');
    const transitions = [];

    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        const parts = trimmed.split('->');
        if (parts.length !== 2) continue;

        const left = parts[0].trim();
        const right = parts[1].trim();

        const leftParts = left.split(',');
        if (leftParts.length < 3) continue;

        const fromState = leftParts[0].trim();
        const input = leftParts[1].trim();
        const stackTop = leftParts[2].trim();

        const rightParts = right.split(',');
        if (rightParts.length < 2) continue;

        const toState = rightParts[0].trim();
        const push = rightParts[1].trim();

        transitions.push({
            from: fromState,
            to: toState,
            label: `${input}, ${stackTop}→${push}`
        });
    }

    return transitions;
}

/**
 * Compute state positions using a force-directed-like layout.
 * Start state on the left, accept states on the right, others in between.
 */
function computeStatePositions(stateList, startState, acceptList, edgeMap) {
    const positions = {};
    const n = stateList.length;

    if (n === 1) {
        positions[stateList[0]] = { x: 0, y: 0 };
        return positions;
    }

    // Build adjacency for ordering
    const adjacency = {};
    for (const s of stateList) adjacency[s] = new Set();
    for (const key in edgeMap) {
        const [from, to] = key.split('__');
        if (from !== to) {
            adjacency[from].add(to);
            adjacency[to].add(from);
        }
    }

    // BFS from start state to determine order
    const visited = new Set();
    const order = [];
    const queue = [startState];
    visited.add(startState);

    while (queue.length > 0) {
        const current = queue.shift();
        order.push(current);
        // Sort neighbors for determinism
        const neighbors = [...adjacency[current]].sort();
        for (const neighbor of neighbors) {
            if (!visited.has(neighbor)) {
                visited.add(neighbor);
                queue.push(neighbor);
            }
        }
    }

    // Add any unvisited states
    for (const s of stateList) {
        if (!visited.has(s)) order.push(s);
    }

    // Layout strategy based on state count
    if (n <= 3) {
        // Linear layout
        const spacing = 160;
        for (let i = 0; i < order.length; i++) {
            positions[order[i]] = { x: i * spacing, y: 0 };
        }
    } else if (n <= 4) {
        // Two rows or arc
        const spacing = 180;
        for (let i = 0; i < order.length; i++) {
            const row = i < Math.ceil(n / 2) ? 0 : 1;
            const col = row === 0 ? i : i - Math.ceil(n / 2);
            positions[order[i]] = { 
                x: col * spacing + (row === 1 ? spacing / 2 : 0), 
                y: row * 140 
            };
        }
    } else {
        // Arc/circular layout for more states
        // Put start at left, then arc through to accept states
        const radius = Math.max(140, n * 35);
        const angleStep = Math.PI / (n - 1);
        
        for (let i = 0; i < order.length; i++) {
            const angle = Math.PI + i * angleStep; // from left to right in a semicircle
            positions[order[i]] = {
                x: radius * Math.cos(angle),
                y: radius * Math.sin(angle) * 0.6
            };
        }
    }

    return positions;
}

/**
 * Draw an edge between two states
 */
function drawEdge(from, to, labels, isCurved) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist === 0) return '';

    const nx = dx / dist;
    const ny = dy / dist;

    // Start and end points on circle boundary
    let startX, startY, endX, endY;

    if (isCurved) {
        // Offset perpendicular for curved arrow
        const perpX = -ny * 8;
        const perpY = nx * 8;
        startX = from.x + nx * RADIUS + perpX;
        startY = from.y + ny * RADIUS + perpY;
        endX = to.x - nx * (RADIUS + ARROW_HEAD_SIZE) + perpX;
        endY = to.y - ny * (RADIUS + ARROW_HEAD_SIZE) + perpY;

        // Control point
        const midX = (startX + endX) / 2 + perpX * 3;
        const midY = (startY + endY) / 2 + perpY * 3;

        let svg = `<path d="M ${startX} ${startY} Q ${midX} ${midY} ${endX} ${endY}" class="td-arrow"/>`;

        // Label at midpoint of curve
        const labelX = midX;
        const labelY = midY;
        svg += drawTransitionLabels(labelX, labelY, labels);

        return svg;
    } else {
        startX = from.x + nx * RADIUS;
        startY = from.y + ny * RADIUS;
        endX = to.x - nx * (RADIUS + ARROW_HEAD_SIZE);
        endY = to.y - ny * (RADIUS + ARROW_HEAD_SIZE);

        let svg = `<line x1="${startX}" y1="${startY}" x2="${endX}" y2="${endY}" class="td-arrow"/>`;

        // Label at midpoint
        const labelX = (startX + endX) / 2;
        const labelY = (startY + endY) / 2 - 10;
        svg += drawTransitionLabels(labelX, labelY, labels);

        return svg;
    }
}

/**
 * Draw a self-loop above a state
 */
function drawSelfLoop(pos, labels, offsetIndex) {
    const loopRadius = 22;
    const baseOffsetY = -RADIUS - loopRadius - 5 - (offsetIndex * 30);

    // Self-loop path
    const startAngle = -0.5;
    const endAngle = Math.PI + 0.5;
    const sx = pos.x + Math.cos(startAngle) * RADIUS * 0.5 - 12;
    const sy = pos.y - RADIUS + 2;
    const ex = pos.x + Math.cos(endAngle) * RADIUS * 0.5 + 12;
    const ey = pos.y - RADIUS + 2;

    const cpY = pos.y + baseOffsetY - 10;
    const cp1x = sx - 15;
    const cp2x = ex + 15;

    let svg = `<path d="M ${sx} ${sy} C ${cp1x} ${cpY}, ${cp2x} ${cpY}, ${ex} ${ey}" class="td-self-arrow"/>`;

    // Label
    const labelY = cpY - 5;
    svg += drawTransitionLabels(pos.x, labelY, labels);

    return svg;
}

/**
 * Draw transition labels with background
 */
function drawTransitionLabels(x, y, labels) {
    let svg = '';
    const lineHeight = 13;
    const totalHeight = labels.length * lineHeight;
    const startY = y - totalHeight / 2;

    // Max label width estimate (characters * ~6.5px for monospace at 10px)
    const maxLen = Math.max(...labels.map(l => l.length));
    const bgWidth = maxLen * 6.5 + 12;
    const bgHeight = totalHeight + 8;

    // Background rect
    svg += `<rect x="${x - bgWidth / 2}" y="${startY - lineHeight / 2 - 2}" width="${bgWidth}" height="${bgHeight}" class="td-transition-bg" stroke="rgba(102,126,234,0.15)" stroke-width="1"/>`;

    for (let i = 0; i < labels.length; i++) {
        const ly = startY + i * lineHeight + 4;
        svg += `<text x="${x}" y="${ly}" class="td-transition-label">${escapeHtml(labels[i])}</text>`;
    }

    return svg;
}

/**
 * Escape HTML special characters for SVG text
 */
function escapeHtml(str) {
    return str.replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#39;');
}
