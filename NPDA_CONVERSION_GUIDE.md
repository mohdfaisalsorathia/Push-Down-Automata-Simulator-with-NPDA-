# 🤖 NPDA Conversion Guide

## 🎯 Overview

Your PDA simulator has been converted from a **Deterministic PDA (DPDA)** to a **Non-Deterministic PDA (NPDA)** system. This means the simulator can now explore **ALL possible transitions simultaneously** rather than just the first one.

---

## 🔄 Key Architecture Changes

### 1. **Single State → Multiple Configurations**

**Before (DPDA):**

```javascript
this.currentState = "q0"; // Only one state
this.stack = [Z]; // Only one stack
this.position = 0; // Only one input pointer
```

**After (NPDA):**

```javascript
this.configurations = [
  {
    id: 1,
    state: "q0", // State for this path
    stack: [Z], // Stack for this path
    position: 0, // Input position for this path
    path: ["Start"], // Execution history
    status: "active", // Status: active | accepted | rejected
  },
];
```

Each configuration represents a **separate execution path** through the PDA.

---

### 2. **Deterministic Selection → Branching**

**Before (DPDA):**

```javascript
let moves = this.pda.getTransitions(state, input, stackTop);
let move = moves[0]; // ❌ Only take first transition
```

**After (NPDA):**

```javascript
let moves = this.pda.getTransitions(state, input, stackTop);

// ✅ Create new configuration for EACH transition
for (let move of moves) {
  let newConfig = {
    /* ... */
  };
  newConfigurations.push(newConfig);
}
```

### 3. **Single Acceptance → ANY Accepting Configuration**

**Before (DPDA):**

```javascript
if (
  this.position === this.input.length &&
  this.pda.isAccepting(this.currentState)
) {
  // Accept
}
```

**After (NPDA):**

```javascript
let acceptingConfigs = configurations.filter((c) => c.status === "accepted");
if (acceptingConfigs.length > 0) {
  // Accept (ANY path leads to final state with consumed input)
}
```

---

## 📊 How the Simulator Works Now

### Step-by-Step Execution

```
Step 0: [Config 1: q0, [Z], pos=0]
            ↓
       Find all transitions from q0
            ↓
Step 1: [Config 1: q0, [AZ], pos=1]     (if transition 1)
        [Config 2: q0, [AZ], pos=1]     (if transition 2)
        [Config 3: q1, ..., pos=1]      (if transition 3)
            ↓ (for each active config)
       Find all transitions
            ↓
Step 2: [Multiple branches...]
            ↓ (repeat until...)
            ↓
        Any config reaches (final_state, consumed_input) → ACCEPT ✅
        OR all configs exhausted → REJECT ❌
```

### Execution Flow in `nextStep()`

```javascript
for (let config of this.configurations) {
  if (config.status !== "active") continue;

  // Get ALL possible moves
  let moves = this.pda.getTransitions(state, symbol, stackTop);

  // Create new config for EACH move
  for (let move of moves) {
    // Branch: generate new path
    newConfigurations.push(newConfig);
  }
}

// Replace old configs with new ones
this.configurations = newConfigurations;
```

---

## 🛡️ Safety Features

### 1. **Max Step Limit (1000 steps)**

Prevents infinite loops from epsilon transitions:

```javascript
if (this.stepCount > this.maxSteps) {
  this.finished = true;
  // Reject
}
```

### 2. **Configuration ID Tracking**

Each configuration has unique ID for identification:

```javascript
{
    id: 1,      // Unique identifier
    state: "q0",
    // ...
}
```

### 3. **Status Management**

Configurations have explicit status:

- `"active"` - Still exploring
- `"accepted"` - Reached final state with consumed input
- `"rejected"` - No valid transitions

---

## 🎨 UI Changes

### New Displays

1. **Configuration Count**: Shows active configurations / total

   ```
   Active Configurations: 3 / 5
   ```

2. **Configurations Panel**: Lists all current paths

   ```
   🟦 Active (3)
   Config #1: q0, pos=1, stack=[AZ]
   Config #2: q0, pos=1, stack=[AZ]
   Config #3: q1, pos=1, stack=[Z]

   ✅ Accepted (1)
   Config #7: q2, pos=5, stack=[Z]
   ```

3. **Accepted Count**: Shows how many configurations are accepting
   ```
   Accepted: 1
   ```

### Visual Indicators

- 🟦 **Blue** = Active configurations (still exploring)
- ✅ **Green** = Accepted configurations (reached final state)
- ❌ **Red** = Rejected configurations (dead end)

---

## 📝 File Changes Summary

### **simulator.js** (Complete Rewrite)

- ✅ Replaced single state/stack with `configurations` array
- ✅ Implemented branching logic (for loop over all transitions)
- ✅ Added configuration management (id, status, path tracking)
- ✅ Added max step limit (1000) for safety
- ✅ Track accepting configurations separately
- ✅ Added `getSummary()` method for statistics

### **ui.js** (Complete Rewrite)

- ✅ Updated to render multiple configurations
- ✅ Display active/accepted/rejected groups
- ✅ Show configuration count and statistics
- ✅ Highlight accepting paths in green
- ✅ Limit rejected configs display (show max 5 to avoid clutter)

### **index.html** (Updated Simulation Panel)

- ✅ Replaced single state/stack display with configurations panel
- ✅ Added configuration count display
- ✅ Added accepted count display
- ✅ Added configurations list area (id="configurationsPanel")

### **style.css** (Added NPDA Styles)

- ✅ `.configurations-panel` - Container with scrolling
- ✅ `.config-group` - Group of configurations by status
- ✅ `.config-item` - Individual configuration display
- ✅ `.config-active`, `.config-accepted`, `.config-rejected` - Status colors

### **pda.js** (No Changes)

- ✅ Already supports multiple transitions
- ✅ `getTransitions()` returns array of ALL possible moves

---

## 🧪 Example Walkthrough: `a^n b^n`

### Configuration:

```
States: q0, q1, q2
Transitions:
  q0, a, Z → q0, AZ
  q0, a, A → q0, AA
  q0, b, A → q1, ε
  q1, b, A → q1, ε
  q1, ε, Z → q2, Z
```

### Input: `"aab"`

**Step 0: Initialize**

```
Config #1: state=q0, stack=[Z], pos=0, status=active
```

**Step 1: Process 'a'**

```
Transitions from (q0, a, Z): moves = [q0,AZ]
→ Config #1 → q0,AZ,pos=1
Active: 1
```

**Step 2: Process 'a'**

```
Transitions from (q0, a, A): moves = [q0,AA]
→ Config #1 → q0,AAZ,pos=2
Active: 1
```

**Step 3: Process 'b'**

```
Transitions from (q0, b, A): moves = [q1,ε]
→ Config #1 → q1,AZ,pos=3
Active: 1
```

**Step 4: Input Consumed, Check Epsilon**

```
Transitions from (q1, ε, Z): moves = [q2,Z]
→ Config #1 → q2,Z,pos=3
Active: 0 (input consumed, reached final state)
Accepted: 1 ✅
```

---

## 💡 Key Concepts

### **Epsilon (ε) Transitions**

- Do NOT consume input
- Position stays the same
- Used for moving between states without reading symbols
- Safely handled by step limit

### **Branching**

- When multiple transitions exist for (state, input, stackTop)
- Each creates a separate configuration
- Configurations explore independently
- Exponential growth possible (but limited by step limit)

### **Acceptance Criteria (NPDA)**

1. ANY configuration reaches final state
2. AND input is fully consumed (position == input.length)
3. → String is ACCEPTED

---

## 🚀 Optimizations & Future Improvements

### Current Safeguards

- ✅ Max 1000 steps (prevents infinite loops)
- ✅ Configuration ID tracking
- ✅ Status management (active/accepted/rejected)
- ✅ Limited rejected configs display (show max 5)

### Possible Future Improvements

- [ ] Configuration set for cycle detection (advanced)
- [ ] Branching tree visualization
- [ ] Accept by empty stack option
- [ ] Mode toggle (DPDA vs NPDA)
- [ ] Step history/backtracking
- [ ] Performance metrics

---

## ✅ Testing

### Test Cases to Try:

**1. aⁿbⁿ (Already Predefined)**

- Input: `aaabbb` → Should **ACCEPT**
- Input: `aabb` → Should **ACCEPT**
- Input: `aaabbbx` → Should **REJECT** (extra input)

**2. Balanced Parentheses (Already Predefined)**

- Input: `()` → Should **ACCEPT**
- Input: `(())` → Should **ACCEPT**
- Input: `(` → Should **REJECT**
- Input: `)(` → Should **REJECT**

---

## 📖 Code Structure

```
simulator.js
├── Constructor
│   └── Initialize single configuration
├── getCurrentStep()
│   └── Get current step for UI
├── recordStep()
│   └── Store step in history
├── nextStep()
│   └── Execute one simulation step
│       ├── For each active configuration
│       ├── Get all possible transitions
│       ├── Create new configurations
│       ├── Check acceptance
│       └── Update status
├── getSummary()
│   └── Get statistics
└── getConfigKey()
    └── Generate unique identifier (for future use)
```

---

## 🎓 Summary

Your simulator now:

1. ✅ Explores ALL possible transitions (non-deterministic)
2. ✅ Maintains multiple execution paths simultaneously
3. ✅ Accepts if ANY path reaches final state
4. ✅ Displays all active/accepted/rejected configurations
5. ✅ Safely handles epsilon transitions and prevents infinite loops
6. ✅ Remains modular and frontend-only
7. ✅ Provides clear visual feedback

The conversion maintains your original code structure while adding full NPDA support! 🚀
