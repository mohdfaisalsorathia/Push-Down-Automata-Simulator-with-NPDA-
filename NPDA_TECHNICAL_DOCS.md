# 🔧 NPDA Technical Documentation

## File-by-File Implementation Details

---

## 1️⃣ simulator.js - Core NPDA Logic

### Key Changes

```javascript
// OLD (DPDA):
this.currentState = pda.startState;
this.stack = [pda.initialStack];
this.position = 0;

// NEW (NPDA):
this.configurations = [
  {
    id: 1,
    state: pda.startState,
    stack: [pda.initialStack],
    position: 0,
    path: ["Start"],
    status: "active",
  },
];
```

### Configuration Object Structure

Each configuration represents one execution path:

```javascript
{
    id: 1,                    // Unique identifier (incremented for each new config)
    state: "q0",             // Current state
    stack: ["Z", "A"],       // Stack (reversed: top is last element)
    position: 0,             // Position in input string
    path: ["Start", "→ q0"], // History of transitions taken
    status: "active"         // "active" | "accepted" | "rejected"
}
```

### nextStep() - The Branching Engine

```javascript
nextStep() {
    // 1. Increment step counter (safety: max 1000)
    this.stepCount++;
    if (this.stepCount > this.maxSteps) {
        this.finished = true;
        return;
    }

    let newConfigurations = [];

    // 2. PROCESS EACH CONFIGURATION IN PARALLEL
    for (let config of this.configurations) {
        if (config.status !== "active") continue;  // Skip done configs

        let currentSymbol = this.input[config.position] || "ε";
        let stackTop = config.stack[config.stack.length - 1];

        // 3. GET ALL POSSIBLE TRANSITIONS
        let moves = this.pda.getTransitions(config.state, currentSymbol, stackTop);

        if (moves.length === 0) {
            // No transitions: mark as rejected
            config.status = "rejected";
            newConfigurations.push(config);
            continue;
        }

        // 4. BRANCH: CREATE NEW CONFIG FOR EACH TRANSITION
        for (let move of moves) {
            let newConfig = {
                id: this.nextConfigId++,
                state: move.newState,
                stack: [...config.stack],      // Copy stack
                position: config.position,
                path: [...config.path],         // Copy path history
                status: "active"
            };

            // Pop and push stack operations
            newConfig.stack.pop();
            if (move.push !== "ε") {
                for (let i = move.push.length - 1; i >= 0; i--) {
                    newConfig.stack.push(move.push[i]);
                }
            }

            // Consume input if not epsilon transition
            if (move.consume && newConfig.position < this.input.length) {
                newConfig.position++;
            }

            // Add transition to path
            newConfig.path.push(`→ ${move.newState} (push: ${move.push})`);

            // 5. CHECK ACCEPTANCE
            if (newConfig.position === this.input.length &&
                this.pda.isAccepting(newConfig.state)) {
                newConfig.status = "accepted";
                this.acceptingConfigs.push(newConfig);  // Track for UI
            }

            newConfigurations.push(newConfig);
        }
    }

    // 6. REPLACE OLD CONFIGURATIONS WITH NEW ONES
    this.configurations = newConfigurations;
    this.recordStep(...);

    // 7. CHECK IF SIMULATION IS DONE
    let activeConfigs = newConfigurations.filter(c => c.status === "active");
    if (activeConfigs.length === 0) {
        this.finished = true;
        // Result: accepted or rejected based on acceptingConfigs
    }
}
```

### Why This Works

1. **Branching**: Each transition creates a new config
   - If a state has 3 transitions, we get 3 new configs
   - Each explores independently

2. **Parallel Exploration**: All configs advance simultaneously
   - Like exploring a tree BFS (breadth-first search)

3. **Acceptance**: ANY accepting config = ACCEPT
   - We don't stop at first accepting path
   - We continue to find all accepting paths

4. **Safety**: Max 1000 steps + status tracking prevents infinite loops

---

## 2️⃣ ui.js - Multiple Configuration Display

### Key Changes

```javascript
// OLD (DPDA):
export function updateUI(step) {
  document.getElementById("currentState").textContent = step.state;
  document.getElementById("remainingInput").textContent = step.remainingInput;
  renderStack(step.stack);
}

// NEW (NPDA):
export function updateUI(step) {
  let configs = step.configurations || [];
  let activeConfigs = configs.filter((c) => c.status === "active");
  let acceptedConfigs = configs.filter((c) => c.status === "accepted");
  let rejectedConfigs = configs.filter((c) => c.status === "rejected");

  renderConfigurations(activeConfigs, acceptedConfigs, rejectedConfigs);
}
```

### renderConfigurations() - Display All Paths

```javascript
function renderConfigurations(activeConfigs, acceptedConfigs, rejectedConfigs) {
  const configPanel = document.getElementById("configurationsPanel");
  configPanel.innerHTML = "";

  // 1. DISPLAY ACTIVE CONFIGURATIONS (blue)
  if (activeConfigs.length > 0) {
    let activeDiv = document.createElement("div");
    activeDiv.className = "config-group";
    activeDiv.innerHTML = `<strong>🟦 Active (${activeConfigs.length})</strong>`;

    for (let config of activeConfigs) {
      let configEl = createConfigElement(config, "active");
      activeDiv.appendChild(configEl);
    }

    configPanel.appendChild(activeDiv);
  }

  // 2. DISPLAY ACCEPTED CONFIGURATIONS (green)
  if (acceptedConfigs.length > 0) {
    // Similar structure but with "accepted" class and green color
  }

  // 3. DISPLAY REJECTED CONFIGURATIONS (red, limited to 5)
  if (rejectedConfigs.length > 0) {
    // Show only first 5 to avoid UI clutter
    // Display count of hidden ones
  }
}
```

### createConfigElement() - Individual Config Card

```javascript
function createConfigElement(config, status) {
  let configEl = document.createElement("div");
  configEl.className = `config-item config-${status}`;

  // Show last 5 stack elements for brevity
  let stackDisplay =
    config.stack.length > 0
      ? config.stack.slice(-5).reverse().join(" | ")
      : "Empty";

  let color =
    status === "accepted"
      ? "#4CAF50"
      : status === "active"
        ? "#2196F3"
        : "#ccc";

  configEl.innerHTML = `
        <div style="border-left: 4px solid ${color}; padding-left: 10px;">
            <strong>Config #${config.id}</strong>
            <small>State: <code>${config.state}</code></small>
            <small>Position: <code>${config.position}</code></small>
            <small>Stack: <code>${stackDisplay}</code></small>
        </div>
    `;

  return configEl;
}
```

### CSS Classes

```css
/* Container for all configurations */
.configurations-panel {
  max-height: 500px;
  overflow-y: auto;
  border: 2px solid #f0f0f0;
  border-radius: 10px;
  padding: 10px;
  background: #fafafa;
}

/* Group header (Active, Accepted, Rejected) */
.config-group {
  margin-bottom: 15px;
  padding: 10px;
  background: white;
  border-radius: 8px;
}

/* Individual configuration card */
.config-item {
  padding: 10px;
  margin: 8px 0;
  background: white;
  border-radius: 6px;
  font-family: "Courier New", monospace;
}

/* Status-specific styling */
.config-active {
  background: #e3f2fd; /* Light blue */
  border-left: 4px solid #2196f3;
}

.config-accepted {
  background: #e8f5e9; /* Light green */
  border-left: 4px solid #4caf50;
  font-weight: bold;
}

.config-rejected {
  background: #ffebee; /* Light red */
  border-left: 4px solid #f44336;
  opacity: 0.7;
}
```

---

## 3️⃣ HTML Changes - New UI Elements

### Old Simulation Panel

```html
<p><strong>Current State:</strong> <span id="currentState">-</span></p>
<p><strong>Remaining Input:</strong> <span id="remainingInput">-</span></p>
<h3>Stack</h3>
<div id="stackDisplay" class="stack"></div>
```

### New Simulation Panel

```html
<p><strong>Step:</strong> <span id="stepCount">0</span></p>
<p>
  <strong>Active Configurations:</strong> <span id="configCount">0</span> /
  <span id="totalConfigCount">0</span>
</p>
<p><strong>Accepted:</strong> <span id="acceptedConfigCount">0</span></p>

<h3>Configurations 🌳</h3>
<div id="configurationsPanel" class="configurations-panel">
  <!-- Dynamically populated by ui.js -->
</div>

<h3>Result</h3>
<p id="result">-</p>
```

### New IDs Used

| ID                    | Purpose                                             |
| --------------------- | --------------------------------------------------- |
| `stepCount`           | Current step number                                 |
| `configCount`         | Number of active configurations                     |
| `totalConfigCount`    | Total configurations (active + accepted + rejected) |
| `acceptedConfigCount` | Number of accepted configurations                   |
| `configurationsPanel` | Container for all configuration displays            |

---

## 4️⃣ pda.js - No Major Changes

The PDA class already supports multiple transitions:

```javascript
class PDA {
  // getTransitions already returns ARRAY
  getTransitions(state, inputSymbol, stackTop) {
    const key = `${state},${inputSymbol},${stackTop}`;
    const epsilonKey = `${state},ε,${stackTop}`;

    let moves = [];

    // Collect ALL transitions for this key
    if (this.transitions[key]) {
      moves.push(
        ...this.transitions[key].map((t) => ({
          ...t,
          consume: true,
        })),
      );
    }

    // Also check epsilon transitions
    if (this.transitions[epsilonKey]) {
      moves.push(
        ...this.transitions[epsilonKey].map((t) => ({
          ...t,
          consume: false,
        })),
      );
    }

    return moves; // Returns array of ALL possible moves
  }
}
```

No changes needed - it was already designed for NPDA!

---

## 5️⃣ Execution Flow Diagram

```
User clicks "Start"
    ↓
Create PDA, create Simulator with initial config
    ↓
Initialize: configurations = [{state: q0, stack: [Z], pos: 0}]
    ↓
User clicks "Next Step"
    ↓
simulator.nextStep() called
    ↓
FOR EACH active configuration:
    ├─ Get current symbol from input
    ├─ Get stack top
    ├─ Query PDA.getTransitions() → returns ALL possible moves
    └─ FOR EACH move:
        ├─ Create new configuration (branch)
        ├─ Apply transition (modify stack, position)
        ├─ Check if accepting
        └─ Add to newConfigurations
    ↓
Replace configurations with newConfigurations
    ↓
Record step in history
    ↓
Update UI with updateUI(step)
    ↓
UI.js filters configurations by status
    ├─ Active (blue)
    ├─ Accepted (green)
    └─ Rejected (red, limited to 5)
    ↓
Render HTML elements with color-coded boxes
    ↓
Display updated counts and result
```

---

## 6️⃣ Performance Considerations

### Exponential Growth

In worst case, configurations can grow exponentially:

- Step 1: 1 config
- Step 2: 2 configs (if 2 transitions)
- Step 3: 4 configs (if each has 2 transitions)
- Step n: 2^n configs

### Mitigation Strategies

1. **Max 1000 Steps**: Stops exploration
2. **Rejected Config Limit**: Show only 5 rejected configs in UI
3. **Scrollable Panel**: configurations-panel has `max-height: 500px`
4. **Filtering**: Show active/accepted/rejected separately

### Example: Realistic Scenario

For `input="aaabbb"` with balanced parentheses:

- Step 1: 1 config
- Step 2: ~2 configs
- Step 3: ~2 configs
- Final: Usually 1-2 accepting configs

Not exponential in practice for most inputs!

---

## 7️⃣ Key Differences: DPDA vs NPDA

| Feature        | DPDA                            | NPDA                             |
| -------------- | ------------------------------- | -------------------------------- |
| Transitions    | Take first only                 | Take ALL                         |
| Configurations | Single                          | Multiple                         |
| Branching      | None                            | Full tree exploration            |
| Acceptance     | First path reaching final state | ANY path reaching final state    |
| Performance    | Fast                            | Slower (more configs to explore) |
| Implementation | Simpler                         | More complex (array management)  |
| Real-world     | Not common                      | Used in theory/practice          |

---

## 8️⃣ Testing Epsilon Transitions

Epsilon transitions are crucial for NPDA:

```javascript
// Example: Transition without consuming input
{
    state: "q1",
    inputSymbol: "ε",      // NO input consumed
    stackTop: "Z",
    → newState: "q2",
    → push: "Z"
}
```

Handled in simulator:

```javascript
let move = moves[0]; // Epsilon transition

if (move.consume && newConfig.position < this.input.length) {
  newConfig.position++; // Only advance if consume: true
}
// For epsilon: consume: false → position stays same
```

---

## 9️⃣ Debugging Tips

### 1. Check Configuration Count

- Should grow when multiple transitions exist
- Should decrease when configs reach end or dead ends

### 2. Monitor Step Count

- Should stop at max 1000 steps
- Normal strings should terminate in < 50 steps

### 3. Inspect Stack Display

- Stack shows last 5 elements
- Reverse order (bottom to top)

### 4. Watch for Epsilon Loops

- If step count reaches 1000 without terminating
- Likely infinite epsilon transitions
- Mitigation: More strict loop detection (future enhancement)

### 5. Test Accept/Reject

- ACCEPT: At least one config reaches (final state, consumed input)
- REJECT: All configs exhausted (active count → 0)

---

## 🔟 Future Enhancement Ideas

### 1. **Cycle Detection**

```javascript
let visited = new Set();
let configKey = `${config.state},${config.position},${config.stack.join("|")}`;

if (visited.has(configKey)) {
  // Skip this config (already visited)
}
visited.add(configKey);
```

### 2. **Accept by Empty Stack**

```javascript
// Current: Accept by final state
// Future: Also accept if stack is empty

if (
  newConfig.position === this.input.length &&
  (this.pda.isAccepting(newConfig.state) || newConfig.stack.length === 0)
) {
  newConfig.status = "accepted";
}
```

### 3. **Branching Tree Visualization**

- Tree diagram showing all paths
- Highlight accepting paths
- Show at each step

### 4. **Mode Toggle (DPDA vs NPDA)**

```javascript
if (this.npdaMode) {
    // Use all transitions
    for (let move of moves) { ... }
} else {
    // Use only first transition
    let move = moves[0];
}
```

### 5. **Performance Metrics**

```javascript
getSummary() {
    return {
        maxConfigsAtOnce: Math.max(...this.maxConfigsPerStep),
        avgBranchingFactor: this.totalBranches / this.steps.length,
        totalTransitionsExplored: this.transitionCount
    };
}
```

---

## Summary

The conversion to NPDA involved:

1. ✅ **Data Structure**: Single state → Multiple configurations array
2. ✅ **Algorithm**: First transition → All transitions (branching)
3. ✅ **UI**: Single display → Multiple configuration cards
4. ✅ **Safety**: Step limit + status tracking
5. ✅ **Modularity**: Maintained clean separation of concerns

Result: Full NPDA simulator with visual branching exploration! 🚀
