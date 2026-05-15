/**
 * 🎨 UI Module for PDA Simulator
 * Displays configurations, visual stack, and computation tree
 * 
 * IMPROVEMENTS:
 * - Configs show the transition that created them
 * - Stack shows ALL active configs with tab selection
 * - Computation tree uses compact table/list format for readability
 */

function flash(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.classList.add("highlight");
    setTimeout(() => el.classList.remove("highlight"), 300);
}

let stepCounter = 0;
let selectedStackConfigId = null; // Which config's stack to display
let currentDisplayConfigs = []; // Store configs for tab re-render

/**
 * 🌳 Update UI with multiple configurations
 */
export function updateUI(step) {
    if (!step) return;

    stepCounter++;
    document.getElementById("stepCount").textContent = stepCounter;

    let configs = step.configurations || [];
    let activeConfigs = configs.filter(c => c.status === "active");
    let acceptedConfigs = configs.filter(c => c.status === "accepted");
    let rejectedConfigs = configs.filter(c => c.status === "rejected");

    document.getElementById("configCount").textContent = activeConfigs.length;
    document.getElementById("totalConfigCount").textContent = configs.length;
    document.getElementById("acceptedConfigCount").textContent = acceptedConfigs.length;

    renderConfigurations(activeConfigs, acceptedConfigs, rejectedConfigs);
    updateStackVisualization([...activeConfigs, ...acceptedConfigs]);
    updateResult(step.action, acceptedConfigs.length > 0);

    flash("configCount");
}


// ═══════════════════════════════════════════════════════════════════════
// 📚 STACK VISUALIZATION — Shows all configs with selectable tabs
// ═══════════════════════════════════════════════════════════════════════

function updateStackVisualization(displayConfigs) {
    const stackContainer = document.getElementById("stackVisual");
    if (!stackContainer) return;

    // Store for tab re-render
    currentDisplayConfigs = displayConfigs;

    if (displayConfigs.length === 0) {
        stackContainer.innerHTML = '<div class="stack-empty">Stack Empty</div>';
        return;
    }

    // Auto-select first if none selected or selected no longer exists
    if (!selectedStackConfigId || !displayConfigs.find(c => c.id === selectedStackConfigId)) {
        selectedStackConfigId = displayConfigs[0].id;
    }

    let html = '';

    // Tab buttons for each config (if multiple)
    if (displayConfigs.length > 1) {
        html += '<div class="stack-tabs">';
        for (const cfg of displayConfigs) {
            const isActive = cfg.id === selectedStackConfigId;
            const statusEmoji = cfg.status === 'accepted' ? '✅' : '🔵';
            html += `<button class="stack-tab ${isActive ? 'stack-tab-active' : ''}" 
                             onclick="window._selectStackConfig(${cfg.id})" 
                             title="State: ${cfg.state}, Pos: ${cfg.position}">
                ${statusEmoji} #${cfg.id} (${cfg.state})
            </button>`;
        }
        html += '</div>';
    }

    // Find selected config
    const displayConfig = displayConfigs.find(c => c.id === selectedStackConfigId) || displayConfigs[0];
    const stack = displayConfig.stack;

    // Stack label
    html += `<div class="stack-label">Config #${displayConfig.id} — State: <code>${displayConfig.state}</code> — Pos: ${displayConfig.position}</div>`;

    // Stack blocks
    html += '<div class="stack-blocks">';
    if (stack.length === 0) {
        html += '<div class="stack-empty">∅ Empty</div>';
    } else {
        for (let i = 0; i < stack.length; i++) {
            const symbol = stack[i];
            const isTop = i === stack.length - 1;
            const colorClass = getStackColorClass(symbol);
            const topClass = isTop ? 'stack-block-top' : '';

            html += `<div class="stack-block ${colorClass} stack-block-new ${topClass}" style="animation-delay: ${(stack.length - 1 - i) * 0.04}s">
                <span class="stack-symbol">${symbol}</span>
                ${isTop ? '<span class="stack-top-indicator">← TOP</span>' : ''}
            </div>`;
        }
    }
    html += '</div>';
    html += `<div class="stack-info">Depth: ${stack.length} symbol${stack.length !== 1 ? 's' : ''}</div>`;

    stackContainer.innerHTML = html;
}

// Global handler for tab clicks
window._selectStackConfig = function(id) {
    selectedStackConfigId = id;
    updateStackVisualization(currentDisplayConfigs);
};

function getStackColorClass(symbol) {
    const colorMap = {
        'Z': 'stack-color-z', 'A': 'stack-color-a',
        'B': 'stack-color-b', 'X': 'stack-color-x',
    };
    return colorMap[symbol] || 'stack-color-default';
}


// ═══════════════════════════════════════════════════════════════════════
// 🌳 COMPUTATION TREE — Vertical top-to-bottom tree layout
// ═══════════════════════════════════════════════════════════════════════

export function updateComputationTree(simulator) {
    const treeContainer = document.getElementById("computationTree");
    if (!treeContainer) return;

    const history = simulator.getConfigHistory();
    if (!history || history.length === 0) return;

    // Update statuses from simulator's current configs
    const finalStatuses = {};
    for (const cfg of simulator.configurations) {
        finalStatuses[cfg.id] = cfg.status;
    }
    for (const h of history) {
        if (finalStatuses[h.id]) h.status = finalStatuses[h.id];
    }

    // Build tree structure
    const nodeMap = {};
    let root = null;

    for (const cfg of history) {
        nodeMap[cfg.id] = { ...cfg, children: [] };
    }
    for (const cfg of history) {
        if (cfg.parentId === null) {
            root = nodeMap[cfg.id];
        } else if (nodeMap[cfg.parentId]) {
            nodeMap[cfg.parentId].children.push(nodeMap[cfg.id]);
        }
    }
    if (!root) return;

    // Count stats
    const totalNodes = history.length;
    const acceptedNodes = history.filter(h => finalStatuses[h.id] === 'accepted').length;
    const rejectedNodes = history.filter(h => finalStatuses[h.id] === 'rejected').length;
    const activeNodes = history.filter(h => (finalStatuses[h.id] || h.status) === 'active').length;

    // Compute tree depth for info display
    const treeDepth = computeTreeDepth(root);

    // Render vertical tree
    let html = `
        <div class="tree-stats">
            <span class="tree-stat">📊 Total: <strong>${totalNodes}</strong></span>
            <span class="tree-stat tree-stat-active">🔵 Active: <strong>${activeNodes}</strong></span>
            <span class="tree-stat tree-stat-accepted">✅ Accepted: <strong>${acceptedNodes}</strong></span>
            <span class="tree-stat tree-stat-rejected">❌ Dead: <strong>${rejectedNodes}</strong></span>
            <span class="tree-stat">📏 Depth: <strong>${treeDepth}</strong></span>
        </div>
        <div class="vtree-wrapper">
            ${renderVerticalTree(root)}
        </div>
    `;

    treeContainer.innerHTML = html;

    // Post-render: draw horizontal connector bars between sibling branches
    requestAnimationFrame(() => drawHorizontalConnectors(treeContainer));
}

/**
 * After the tree is rendered, find all .vtree-children with 2+ children
 * and draw a horizontal bar from center of first child to center of last child.
 */
function drawHorizontalConnectors(container) {
    const childrenContainers = container.querySelectorAll('.vtree-children');
    for (const childrenEl of childrenContainers) {
        const branches = childrenEl.querySelectorAll(':scope > .vtree-child-branch');
        if (branches.length < 2) continue;

        const firstBranch = branches[0];
        const lastBranch = branches[branches.length - 1];

        const parentRect = childrenEl.getBoundingClientRect();
        const firstRect = firstBranch.getBoundingClientRect();
        const lastRect = lastBranch.getBoundingClientRect();

        const left = (firstRect.left + firstRect.right) / 2 - parentRect.left;
        const right = (lastRect.left + lastRect.right) / 2 - parentRect.left;

        const bar = document.createElement('div');
        bar.style.position = 'absolute';
        bar.style.top = '0';
        bar.style.left = left + 'px';
        bar.style.width = (right - left) + 'px';
        bar.style.height = '2px';
        bar.style.background = '#bfc6de';
        bar.style.zIndex = '1';
        bar.className = 'vtree-hbar';

        // Ensure parent is positioned
        childrenEl.style.position = 'relative';
        childrenEl.appendChild(bar);
    }
}

/**
 * Compute maximum depth of the tree
 */
function computeTreeDepth(node) {
    if (!node.children || node.children.length === 0) return 1;
    let maxChildDepth = 0;
    for (const child of node.children) {
        maxChildDepth = Math.max(maxChildDepth, computeTreeDepth(child));
    }
    return 1 + maxChildDepth;
}

/**
 * Render the tree as a vertical top-to-bottom structure.
 * Each node is a card; children are arranged horizontally below the parent
 * with SVG connector lines drawn between them.
 */
function renderVerticalTree(node) {
    const status = node.status || 'active';
    const statusIcon = status === 'accepted' ? '✅' : status === 'rejected' ? '❌' : '🔵';
    const statusClass = `vtree-node-${status}`;
    const stackStr = node.stack ? node.stack.slice().reverse().join('') : '';
    const transLabel = node.transitionLabel || '';
    const isEpsilon = transLabel.startsWith('ε');

    let html = `<div class="vtree-group">`;

    // Transition label edge (shown above the node, except for root)
    if (transLabel) {
        html += `<div class="vtree-edge-label ${isEpsilon ? 'vtree-edge-epsilon' : ''}">${transLabel}</div>`;
    }

    // The node card
    html += `<div class="vtree-node ${statusClass}">
        <div class="vtree-node-header">
            <span class="vtree-node-icon">${statusIcon}</span>
            <span class="vtree-node-state">${node.state}</span>
        </div>
        <div class="vtree-node-details">
            <span class="vtree-node-pos">pos: ${node.position}</span>
            <span class="vtree-node-stack" title="Stack: [${stackStr}]">[${stackStr.length > 8 ? stackStr.substring(0, 8) + '…' : stackStr}]</span>
        </div>
    </div>`;

    // Children
    if (node.children && node.children.length > 0) {
        // Vertical connector line from parent down
        html += `<div class="vtree-connector-down"></div>`;

        html += `<div class="vtree-children">`;
        for (const child of node.children) {
            html += `<div class="vtree-child-branch">`;
            // Vertical connector line into each child
            html += `<div class="vtree-connector-down vtree-connector-child"></div>`;
            html += renderVerticalTree(child);
            html += `</div>`;
        }
        html += `</div>`;
    }

    html += `</div>`;
    return html;
}


// ═══════════════════════════════════════════════════════════════════════
// 📋 CONFIGURATIONS — Now shows transition info
// ═══════════════════════════════════════════════════════════════════════

function renderConfigurations(activeConfigs, acceptedConfigs, rejectedConfigs) {
    const configPanel = document.getElementById("configurationsPanel");
    configPanel.innerHTML = "";

    if (activeConfigs.length === 0 && acceptedConfigs.length === 0 && rejectedConfigs.length === 0) {
        configPanel.innerHTML = "<p style='color: #999;'>No configurations</p>";
        return;
    }

    // ACTIVE
    if (activeConfigs.length > 0) {
        let activeDiv = document.createElement("div");
        activeDiv.className = "config-group";
        activeDiv.innerHTML = `<strong style="color: #2196F3;">🟦 Active (${activeConfigs.length})</strong>`;
        for (let config of activeConfigs) {
            activeDiv.appendChild(createConfigElement(config, "active"));
        }
        configPanel.appendChild(activeDiv);
    }

    // ACCEPTED
    if (acceptedConfigs.length > 0) {
        let acceptedDiv = document.createElement("div");
        acceptedDiv.className = "config-group";
        acceptedDiv.innerHTML = `<strong style="color: #4CAF50;">✅ Accepted (${acceptedConfigs.length})</strong>`;
        for (let config of acceptedConfigs) {
            acceptedDiv.appendChild(createConfigElement(config, "accepted"));
        }
        configPanel.appendChild(acceptedDiv);
    }

    // REJECTED (max 5)
    if (rejectedConfigs.length > 0) {
        let rejectedDiv = document.createElement("div");
        rejectedDiv.className = "config-group";
        rejectedDiv.innerHTML = `<strong style="color: #f44336;">❌ Rejected (${rejectedConfigs.length})</strong>`;
        for (let i = 0; i < Math.min(5, rejectedConfigs.length); i++) {
            rejectedDiv.appendChild(createConfigElement(rejectedConfigs[i], "rejected"));
        }
        if (rejectedConfigs.length > 5) {
            let moreEl = document.createElement("p");
            moreEl.style.cssText = "color: #999; font-size: 12px;";
            moreEl.textContent = `... and ${rejectedConfigs.length - 5} more`;
            rejectedDiv.appendChild(moreEl);
        }
        configPanel.appendChild(rejectedDiv);
    }
}

/**
 * Create a configuration element — now shows the transition that created it
 */
function createConfigElement(config, status) {
    let configEl = document.createElement("div");
    configEl.className = `config-item config-${status}`;

    let stackDisplay = config.stack.length > 0
        ? config.stack.slice(-5).reverse().join(" | ")
        : "Empty";

    let color = status === "accepted" ? "#4CAF50" : (status === "active" ? "#2196F3" : "#ccc");

    // Show transition label if available
    let transInfo = '';
    if (config.transitionLabel) {
        const isEpsilon = config.transitionLabel.startsWith('ε');
        transInfo = `<small style="color: ${isEpsilon ? '#e67e22' : '#667eea'}; font-weight: 600;">
            Via: <code>${config.transitionLabel}</code>${isEpsilon ? ' (ε-move, no input read)' : ''}
        </small><br>`;
    }

    configEl.innerHTML = `
        <div style="border-left: 4px solid ${color}; padding-left: 10px; margin: 8px 0;">
            <strong>Config #${config.id}</strong><br>
            ${transInfo}
            <small>State: <code>${config.state}</code></small><br>
            <small>Position: <code>${config.position}</code></small><br>
            <small>Stack: <code>${stackDisplay}</code></small>
        </div>
    `;

    // Click to show this config's stack
    configEl.style.cursor = 'pointer';
    configEl.title = 'Click to view this config\'s stack';
    configEl.addEventListener('click', () => {
        selectedStackConfigId = config.id;
        // Get all configs for re-render
        const allConfigs = [...document.querySelectorAll('.config-item')].length;
        updateStackVisualization(
            Array.from(document.querySelectorAll('.config-item')).map(() => config)
        );
    });

    return configEl;
}


// ═══════════════════════════════════════════════════════════════════════
// 🎯 RESULT + RESET
// ═══════════════════════════════════════════════════════════════════════

function updateResult(action, isAccepted) {
    const resultEl = document.getElementById("result");
    if (action.includes("Accepted")) {
        resultEl.textContent = "🎉 Accepted ✅";
        resultEl.style.cssText = "font-weight: bold; font-size: 18px; color: #4CAF50;";
    } else if (action.includes("Rejected")) {
        resultEl.textContent = "❌ Rejected";
        resultEl.style.cssText = "font-weight: bold; font-size: 18px; color: #f44336;";
    } else {
        resultEl.textContent = action;
        resultEl.style.cssText = "font-weight: normal; font-size: 14px; color: #333;";
    }
}

export function resetUI() {
    stepCounter = 0;
    selectedStackConfigId = null;

    document.getElementById("stepCount").textContent = "0";
    document.getElementById("configCount").textContent = "0";
    document.getElementById("totalConfigCount").textContent = "0";
    document.getElementById("acceptedConfigCount").textContent = "0";
    document.getElementById("configurationsPanel").innerHTML = "";
    document.getElementById("result").textContent = "-";

    const stackVisual = document.getElementById("stackVisual");
    if (stackVisual) stackVisual.innerHTML = '<div class="stack-empty">No simulation running</div>';

    const treeContainer = document.getElementById("computationTree");
    if (treeContainer) treeContainer.innerHTML = '<p style="color: #999; text-align: center; padding: 20px;">Run a simulation to see the computation tree</p>';
}
