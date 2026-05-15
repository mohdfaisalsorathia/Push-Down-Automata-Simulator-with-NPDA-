# 🔀 Code Comparison: DPDA vs NPDA (Side-by-Side)

---

## 1️⃣ Simulator Initialization

### DPDA (OLD) ❌

```javascript
constructor(pda, inputString) {
    this.pda = pda;
    this.input = inputString;
    this.position = 0;

    this.currentState = pda.startState;
    this.stack = [pda.initialStack || "Z"];

    this.steps = [];
    this.finished = false;

    this.recordStep("Start");
}
```

### NPDA (NEW) ✅

```javascript
constructor(pda, inputString) {
    this.pda = pda;
    this.input = inputString;

    // 🔹 Multiple configurations instead of single state
    this.configurations = [
        {
            id: 1,
            state: pda.startState,
            stack: [pda.initialStack || "Z"],
            position: 0,
            path: ["Start"],
            status: "active"
        }
    ];

    this.nextConfigId = 2;
    this.steps = [];
    this.finished = false;
    this.maxSteps = 1000;        // Safety limit
    this.stepCount = 0;
    this.acceptingConfigs = [];   // Track accepting paths

    this.recordStep("Initialize", [...this.configurations]);
}
```

---

## 2️⃣ Single Step Execution

### DPDA (OLD) ❌

```javascript
nextStep() {
    if (this.finished) return;

    let currentSymbol = this.input[this.position] || "ε";
    let stackTop = this.stack[this.stack.length - 1];

    let moves = this.pda.getTransitions(
        this.currentState,
        currentSymbol,
        stackTop
    );

    if (moves.length === 0) {
        this.finished = true;
        this.recordStep("Rejected ❌");
        return;
    }

    // ❌ ONLY TAKE FIRST MOVE
    let move = moves[0];

    // Apply transition
    this.stack.pop();
    if (move.push !== "ε") {
        for (let i = move.push.length - 1; i >= 0; i--) {
            this.stack.push(move.push[i]);
        }
    }

    this.currentState = move.newState;

    if (move.consume && this.position < this.input.length) {
        this.position++;
    }

    this.recordStep(`Move to ${this.currentState}, push ${move.push}`);

    // Check acceptance
    if (this.position === this.input.length) {
        if (this.pda.isAccepting(this.currentState)) {
            this.finished = true;
            this.recordStep("Accepted ✅");
        }
    }
}
```

### NPDA (NEW) ✅

```javascript
nextStep() {
    if (this.finished) return;

    this.stepCount++;
    if (this.stepCount > this.maxSteps) {
        this.finished = true;
        this.recordStep("Max steps exceeded (1000) - Rejected ❌");
        return;
    }

    let newConfigurations = [];
    let hasActiveConfigs = false;

    // 🌳 PROCESS EACH CONFIGURATION IN PARALLEL
    for (let config of this.configurations) {
        if (config.status !== "active") continue;

        hasActiveConfigs = true;

        let currentSymbol = this.input[config.position] || "ε";
        let stackTop = config.stack[config.stack.length - 1];

        let moves = this.pda.getTransitions(
            config.state,
            currentSymbol,
            stackTop
        );

        if (moves.length === 0) {
            config.status = "rejected";
            newConfigurations.push(config);
            continue;
        }

        // ✅ CREATE NEW CONFIG FOR EACH TRANSITION (BRANCHING)
        for (let move of moves) {
            let newConfig = {
                id: this.nextConfigId++,
                state: move.newState,
                stack: [...config.stack],
                position: config.position,
                path: [...config.path],
                status: "active"
            };

            // Apply transition
            newConfig.stack.pop();
            if (move.push !== "ε") {
                for (let i = move.push.length - 1; i >= 0; i--) {
                    newConfig.stack.push(move.push[i]);
                }
            }

            if (move.consume && newConfig.position < this.input.length) {
                newConfig.position++;
            }

            newConfig.path.push(`→ ${move.newState} (push: ${move.push})`);

            // Check acceptance
            if (newConfig.position === this.input.length &&
                this.pda.isAccepting(newConfig.state)) {
                newConfig.status = "accepted";
                this.acceptingConfigs.push(newConfig);
            }

            newConfigurations.push(newConfig);
        }
    }

    this.configurations = newConfigurations;
    this.recordStep(`Step ${this.stepCount} (${newConfigurations.filter(c => c.status === 'active').length} active)`, newConfigurations);

    // Check if done
    let activeConfigs = newConfigurations.filter(c => c.status === "active");
    if (activeConfigs.length === 0) {
        this.finished = true;
        if (this.acceptingConfigs.length > 0) {
            this.recordStep(`Accepted ✅ (${this.acceptingConfigs.length} path(s))`);
        } else {
            this.recordStep("Rejected ❌ (all paths exhausted)");
        }
    }
}
```

---

## 3️⃣ UI Update Function

### DPDA (OLD) ❌

```javascript
export function updateUI(step) {
  if (!step) return;

  stepCounter++;

  document.getElementById("stepCount").textContent = stepCounter;
  document.getElementById("currentState").textContent = step.state;
  document.getElementById("remainingInput").textContent =
    step.remainingInput || "ε";

  renderStack(step.stack);
  updateResult(step.action);

  flash("currentState");
  flash("stackDisplay");
}
```

### NPDA (NEW) ✅

```javascript
export function updateUI(step) {
  if (!step) return;

  stepCounter++;
  document.getElementById("stepCount").textContent = stepCounter;

  // 🔹 Get all configurations grouped by status
  let configs = step.configurations || [];
  let activeConfigs = configs.filter((c) => c.status === "active");
  let acceptedConfigs = configs.filter((c) => c.status === "accepted");
  let rejectedConfigs = configs.filter((c) => c.status === "rejected");

  // Update counters
  document.getElementById("configCount").textContent = activeConfigs.length;
  document.getElementById("totalConfigCount").textContent = configs.length;
  document.getElementById("acceptedConfigCount").textContent =
    acceptedConfigs.length;

  // Render all configurations
  renderConfigurations(activeConfigs, acceptedConfigs, rejectedConfigs);

  // Update result
  updateResult(step.action, acceptedConfigs.length > 0);

  flash("configCount");
  flash("configurationsPanel");
}
```

---

## 4️⃣ Configuration Display (NEW)

### DPDA (OLD) ❌

```javascript
// Stack display only
function renderStack(stack) {
  const stackDiv = document.getElementById("stackDisplay");
  stackDiv.innerHTML = "";

  for (let i = stack.length - 1; i >= 0; i--) {
    let el = document.createElement("div");
    el.textContent = stack[i];
    el.style.animationDelay = `${(stack.length - i) * 0.1}s`;
    stackDiv.appendChild(el);
  }
}
```

### NPDA (NEW) ✅

```javascript
// Multiple configurations display
function renderConfigurations(activeConfigs, acceptedConfigs, rejectedConfigs) {
  const configPanel = document.getElementById("configurationsPanel");
  configPanel.innerHTML = "";

  if (
    activeConfigs.length === 0 &&
    acceptedConfigs.length === 0 &&
    rejectedConfigs.length === 0
  ) {
    configPanel.innerHTML = "<p style='color: #999;'>No configurations</p>";
    return;
  }

  // 🟦 ACTIVE CONFIGURATIONS
  if (activeConfigs.length > 0) {
    let activeDiv = document.createElement("div");
    activeDiv.className = "config-group";
    activeDiv.innerHTML = `<strong style="color: #2196F3;">🟦 Active (${activeConfigs.length})</strong>`;

    for (let config of activeConfigs) {
      let configEl = createConfigElement(config, "active");
      activeDiv.appendChild(configEl);
    }

    configPanel.appendChild(activeDiv);
  }

  // 🟢 ACCEPTED CONFIGURATIONS
  if (acceptedConfigs.length > 0) {
    let acceptedDiv = document.createElement("div");
    acceptedDiv.className = "config-group";
    acceptedDiv.innerHTML = `<strong style="color: #4CAF50;">✅ Accepted (${acceptedConfigs.length})</strong>`;

    for (let config of acceptedConfigs) {
      let configEl = createConfigElement(config, "accepted");
      acceptedDiv.appendChild(configEl);
    }

    configPanel.appendChild(acceptedDiv);
  }

  // 🔴 REJECTED CONFIGURATIONS (limit to 5)
  if (rejectedConfigs.length > 0) {
    let rejectedDiv = document.createElement("div");
    rejectedDiv.className = "config-group";
    rejectedDiv.innerHTML = `<strong style="color: #f44336;">❌ Rejected (${rejectedConfigs.length})</strong>`;

    for (let i = 0; i < Math.min(5, rejectedConfigs.length); i++) {
      let configEl = createConfigElement(rejectedConfigs[i], "rejected");
      rejectedDiv.appendChild(configEl);
    }

    if (rejectedConfigs.length > 5) {
      let moreEl = document.createElement("p");
      moreEl.style.color = "#999";
      moreEl.textContent = `... and ${rejectedConfigs.length - 5} more`;
      rejectedDiv.appendChild(moreEl);
    }

    configPanel.appendChild(rejectedDiv);
  }
}

function createConfigElement(config, status) {
  let configEl = document.createElement("div");
  configEl.className = `config-item config-${status}`;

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
        <div style="border-left: 4px solid ${color}; padding-left: 10px; margin: 8px 0;">
            <strong>Config #${config.id}</strong><br>
            <small>State: <code>${config.state}</code></small><br>
            <small>Position: <code>${config.position}</code></small><br>
            <small>Stack: <code>${stackDisplay}</code></small>
        </div>
    `;

  return configEl;
}
```

---

## 5️⃣ Reset Function

### DPDA (OLD) ❌

```javascript
export function resetUI() {
  stepCounter = 0;

  document.getElementById("stepCount").textContent = "0";
  document.getElementById("currentState").textContent = "-";
  document.getElementById("remainingInput").textContent = "-";
  document.getElementById("stackDisplay").innerHTML = "";
  document.getElementById("result").textContent = "-";
}
```

### NPDA (NEW) ✅

```javascript
export function resetUI() {
  stepCounter = 0;

  document.getElementById("stepCount").textContent = "0";
  document.getElementById("configCount").textContent = "0";
  document.getElementById("totalConfigCount").textContent = "0";
  document.getElementById("acceptedConfigCount").textContent = "0";
  document.getElementById("configurationsPanel").innerHTML = "";
  document.getElementById("result").textContent = "-";
}
```

---

## 6️⃣ HTML Simulation Panel

### DPDA (OLD) ❌

```html
<div class="panel">
  <h2>Simulation</h2>

  <p><strong>Current State:</strong> <span id="currentState">-</span></p>
  <p><strong>Remaining Input:</strong> <span id="remainingInput">-</span></p>
  <p><strong>Step:</strong> <span id="stepCount">0</span></p>

  <h3>Stack</h3>
  <div id="stackDisplay" class="stack">
    <!-- stack elements will appear here -->
  </div>

  <h3>Result</h3>
  <p id="result">-</p>
</div>
```

### NPDA (NEW) ✅

```html
<div class="panel">
  <h2>NPDA Simulation</h2>

  <p><strong>Step:</strong> <span id="stepCount">0</span></p>
  <p>
    <strong>Active Configurations:</strong> <span id="configCount">0</span> /
    <span id="totalConfigCount">0</span>
  </p>
  <p><strong>Accepted:</strong> <span id="acceptedConfigCount">0</span></p>

  <h3>Configurations 🌳</h3>
  <div id="configurationsPanel" class="configurations-panel">
    <!-- configurations will appear here -->
  </div>

  <h3>Result</h3>
  <p id="result">-</p>
</div>
```

---

## 7️⃣ CSS Styling

### DPDA (OLD) ❌

```css
.stack {
  margin-top: 10px;
  min-height: 180px;
  border: 2px dashed #555;
  border-radius: 10px;
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  padding: 10px;
  background: #f9f9f9;
}

.stack div {
  width: 60px;
  height: 35px;
  margin: 5px;
  background: linear-gradient(135deg, #43cea2, #185a9d);
  color: white;
  text-align: center;
  line-height: 35px;
  border-radius: 8px;
  font-weight: bold;
}
```

### NPDA (NEW) ✅

```css
/* Container for all configurations */
.configurations-panel {
  max-height: 500px;
  overflow-y: auto;
  border: 2px solid #f0f0f0;
  border-radius: 10px;
  padding: 10px;
  background: #fafafa;
  margin-bottom: 15px;
}

/* Group header (Active, Accepted, Rejected) */
.config-group {
  margin-bottom: 15px;
  padding: 10px;
  background: white;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

/* Individual configuration card */
.config-item {
  padding: 10px;
  margin: 8px 0;
  background: white;
  border-radius: 6px;
  font-size: 13px;
  font-family: "Courier New", monospace;
}

/* Status-specific styling */
.config-active {
  background: #e3f2fd;
  border-left: 4px solid #2196f3;
}

.config-accepted {
  background: #e8f5e9;
  border-left: 4px solid #4caf50;
  font-weight: bold;
}

.config-rejected {
  background: #ffebee;
  border-left: 4px solid #f44336;
  opacity: 0.7;
}
```

---

## 8️⃣ Key Algorithmic Difference

### DPDA Algorithm (OLD) ❌

```
1. Get current symbol, stack top
2. Query transitions
3. Take ONLY first transition
4. Apply it
5. Check if accepting
6. Done
```

### NPDA Algorithm (NEW) ✅

```
1. For each active configuration:
   a. Get current symbol, stack top
   b. Query transitions
   c. For EACH transition:
      - Create new configuration (branch)
      - Apply transition
      - Check if accepting
      - Add to new configurations
2. Replace old with new configurations
3. Check if all done
4. Done
```

---

## 9️⃣ Configuration Life Cycle

### DPDA (OLD) ❌

```
Step 0: currentState = q0
        ↓
Step 1: currentState = q1 (only one path)
        ↓
Step 2: currentState = q2 (only one path)
        ↓
Result: Accept or Reject
```

### NPDA (NEW) ✅

```
Step 0: [Config #1: q0 (active)]
        ↓
Step 1: [Config #1: q0 (active), Config #2: q1 (active), Config #3: q2 (active)]
        ↓
Step 2: [Config #4: q0 (active), Config #5: q1 (accepted), Config #3: q2 (rejected)]
        ↓
Result: ANY accepted config → Accept
        ALL exhausted → Reject
```

---

## 🔟 Acceptance Condition

### DPDA (OLD) ❌

```javascript
if (
  this.position === this.input.length &&
  this.pda.isAccepting(this.currentState)
) {
  ACCEPT;
}
```

### NPDA (NEW) ✅

```javascript
let acceptingConfigs = this.configurations.filter(
  (c) => c.position === this.input.length && c.status === "accepted",
);

if (acceptingConfigs.length > 0) {
  ACCEPT; // ANY path succeeds
}
```

---

## 🎯 Summary of Key Changes

| Aspect              | DPDA               | NPDA                              |
| ------------------- | ------------------ | --------------------------------- |
| **State Storage**   | Single variable    | Array of objects                  |
| **Transitions**     | Take first only    | Take all                          |
| **Branching**       | None               | Full exploration                  |
| **Configurations**  | 1                  | Multiple (N)                      |
| **Acceptance**      | First to reach     | Any to reach                      |
| **Loop Prevention** | None               | 1000 step limit                   |
| **UI Display**      | Single state/stack | Multiple configs, color-coded     |
| **Complexity**      | O(n)               | O(b^n) worst case (b = branching) |

---

## 💡 Why These Changes Matter

1. **Multiple Configurations**: Each path is independent
2. **Branching**: Explores all possibilities in parallel
3. **Color-Coding**: Visually understand state of each path
4. **Step Limit**: Prevents infinite epsilon loops
5. **Statistics**: Know how many paths are active/accepted
6. **Documentation**: Each config has history and ID

---

This side-by-side comparison shows exactly what changed and why! 🚀
