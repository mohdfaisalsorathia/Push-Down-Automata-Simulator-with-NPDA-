# 🤖 Non-Deterministic Pushdown Automaton (NPDA) Simulator

A full-featured web-based NPDA simulator that explores **all possible execution paths simultaneously**. Built with vanilla JavaScript, no frameworks needed!

---

## 🎯 What This Is

This simulator converts your DPDA (Deterministic PDA) simulator into a full **NPDA (Non-Deterministic PDA)** system:

- ✅ Explores ALL possible transitions in parallel
- ✅ Displays multiple execution paths in real-time
- ✅ Visual branching tree representation
- ✅ Color-coded configuration status (active/accepted/rejected)
- ✅ Accepts if ANY path reaches final state
- ✅ Safety features (1000 step limit, cycle prevention)
- ✅ Frontend-only (no backend needed)

---

## 📁 Project Structure

```
PDA/
├── index.html                    # Main HTML
├── css/
│   └── style.css                # Styling
├── js/
│   ├── main.js                  # Event handling & initialization
│   ├── pda.js                   # PDA definition & transitions
│   ├── simulator.js             # NPDA simulation engine ⭐ CHANGED
│   └── ui.js                    # UI updates ⭐ CHANGED
├── assets/
│   ├── icons/
│   └── images/
│
└── 📚 DOCUMENTATION
    ├── README.md                      (THIS FILE)
    ├── NPDA_QUICK_START.md           # How to use (start here!)
    ├── NPDA_CONVERSION_GUIDE.md      # High-level overview
    ├── NPDA_TECHNICAL_DOCS.md        # Deep dive into code
    ├── CODE_COMPARISON.md            # Old vs New side-by-side
    └── COMPLETE_CHANGE_SUMMARY.md    # Full change list
```

---

## 🚀 Quick Start

### 1. **Open the Simulator**

- Open `index.html` in a web browser
- You'll see the PDA Simulator interface

### 2. **Load a Predefined Example**

- Click the **"Load Example"** dropdown
- Select either **aⁿbⁿ** or **Balanced Parentheses**
- All fields auto-populate

### 3. **Run Simulation**

- Click **"Start"** to initialize
- Click **"Next Step"** to advance
- Watch configurations branch and explore

### 4. **Interpret Results**

- 🟦 **Blue** = Active (still exploring)
- ✅ **Green** = Accepted (reached final state!)
- ❌ **Red** = Rejected (dead end)
- **Accepted ✅** or **Rejected ❌** at the end

---

## 📚 Documentation Guide

| Document                       | Purpose                            | Best For                 |
| ------------------------------ | ---------------------------------- | ------------------------ |
| **NPDA_QUICK_START.md**        | How to use the simulator, examples | First-time users         |
| **NPDA_CONVERSION_GUIDE.md**   | What changed and why               | Understanding changes    |
| **NPDA_TECHNICAL_DOCS.md**     | Deep code explanation              | Developers               |
| **CODE_COMPARISON.md**         | Side-by-side old vs new            | Comparing implementation |
| **COMPLETE_CHANGE_SUMMARY.md** | Full change list                   | Developers               |
| **README.md**                  | Overview (this file)               | Getting oriented         |

### 🎓 Reading Path

**For Users (Want to use the simulator):**

1. This README.md
2. NPDA_QUICK_START.md
3. Try the examples
4. Create your own PDAs

**For Developers (Want to understand the code):**

1. This README.md
2. NPDA_CONVERSION_GUIDE.md
3. CODE_COMPARISON.md
4. NPDA_TECHNICAL_DOCS.md
5. Study the source files

---

## 🔑 Key Concepts

### What is Non-Determinism?

**Deterministic (OLD)**: One path

```
Input: aaabbb
       ↓
       →q0→q0→q0→q1→q1→q1→q2

Result: Accept (only 1 path)
```

**Non-Deterministic (NEW)**: All paths

```
Input: aaabbb
       ↓
      Branch 1: →q0→q0→... (may fail)
      Branch 2: →q0→q1→... (may fail)
      Branch 3: →q1→q0→... (may fail)

Result: Accept if ANY branch succeeds!
```

### How Branching Works

When multiple transitions exist from same state:

```
Config: (state=q0, stack=[Z])
  ↓ Available transitions:
  ├─ q0,a,Z → q0,AZ
  ├─ q0,a,Z → q1,A      ← Multiple!
  └─ q0,a,Z → q2,Z
  ↓
Result:
  ├─ Config#1: (q0, [AZ])
  ├─ Config#2: (q1, [A])
  └─ Config#3: (q2, [Z])  ← Each explores independently!
```

---

## 🎮 How to Use

### Basic Usage

```
1. Select Example dropdown → aⁿbⁿ
2. Click "Start"
3. Click "Next Step" repeatedly
4. Watch configurations in the "Configurations" panel
5. Result shows at the bottom
```

### Creating Custom PDAs

1. **Define States**: `q0,q1,q2`
2. **Define Alphabet**: `a,b`
3. **Define Stack Symbols**: `A,Z`
4. **Enter Transitions** (one per line):
   ```
   q0,a,Z -> q0,AZ
   q0,b,A -> q1,ε
   q1,ε,Z -> q2,Z
   ```
5. **Set Start State**: `q0`
6. **Set Accept States**: `q2`
7. **Enter Test String**: `aabb`
8. Click "Start" → "Next Step"

### Transition Format

```
state,input,stackTop -> newState,push

Examples:
q0,a,Z -> q0,AZ        ← Push A onto stack
q0,b,A -> q1,ε         ← Pop A (don't push)
q1,ε,Z -> q2,Z         ← Epsilon (no input)
```

---

## 🔧 What Changed

### Files Modified

- ✅ **simulator.js** - Complete rewrite for NPDA
- ✅ **ui.js** - Complete rewrite for multiple configs
- ✅ **index.html** - Updated simulation panel
- ✅ **style.css** - Added config styling

### Files Unchanged

- ❌ **pda.js** - Already compatible
- ❌ **main.js** - Already compatible

### New Features

- ✅ Multiple configurations display
- ✅ Configuration branching visualization
- ✅ Color-coded status indicators
- ✅ Configuration statistics
- ✅ 1000-step safety limit
- ✅ Acceptance path tracking

---

## 📊 Example: aⁿbⁿ Language

**Configuration**:

```
States: q0, q1, q2
Start State: q0
Accept States: q2
Initial Stack: Z
Alphabet: a, b
Stack Symbols: A, Z

Transitions:
q0,a,Z -> q0,AZ     (Read a, push A)
q0,a,A -> q0,AA     (Read a, push A)
q0,b,A -> q1,ε      (Read b, pop A, go to q1)
q1,b,A -> q1,ε      (Read b, pop A)
q1,ε,Z -> q2,Z      (Epsilon to accept state)
```

**Test Cases**:

- `aabb` → ✅ Accept
- `aaabbb` → ✅ Accept
- `aabbb` → ❌ Reject (3 b's, 2 a's)
- `ab` → ✅ Accept

---

## 🛡️ Safety Features

### 1. Step Limit (1000)

Prevents infinite loops from epsilon transitions

```javascript
if (stepCount > 1000) {
    REJECT and stop
}
```

### 2. Configuration Status Tracking

Each config has status: active, accepted, rejected

- Only active configs process further
- Prevents redundant work

### 3. Display Limiting

- Show max 5 rejected configs (avoid clutter)
- Scrollable configurations panel
- Efficient rendering

---

## 🎯 NPDA vs DPDA

| Feature          | DPDA           | NPDA              |
| ---------------- | -------------- | ----------------- |
| **Transitions**  | First only     | All               |
| **Paths**        | 1              | Multiple          |
| **Acceptance**   | First success  | Any success       |
| **Speed**        | Fast           | Slower            |
| **Completeness** | Limited        | Full              |
| **Use**          | Demonstrations | Theory & practice |

---

## 🧪 Test It Out

### Test 1: Simple Acceptance

```
Load: aⁿbⁿ example
Input: aabb
Expected: Accept ✅
What happens:
- Step 1-2: Push A's
- Step 3-4: Pop A's
- Step 5: Accept (q2)
```

### Test 2: Rejection

```
Load: aⁿbⁿ example
Input: aabbb
Expected: Reject ❌
What happens:
- Step 1-2: Push 2 A's
- Step 3-4: Pop 2 A's
- Step 5: Stack has Z, need to match with extra b
- No transition → Reject
```

### Test 3: Balanced Parentheses

```
Load: Balanced Parentheses example
Input: (())
Expected: Accept ✅
What happens:
- Step 1: Read (, push X
- Step 2: Read (, push X
- Step 3: Read ), pop X
- Step 4: Read ), pop X
- Step 5: Epsilon to accept
```

---

## 📈 Visualizing Branching

### When Does Branching Happen?

Multiple transitions from **same (state, symbol, stackTop)**:

```
getTransitions(q0, a, Z) returns:
[
    { newState: q0, push: "AZ" },
    { newState: q1, push: "A" },
    { newState: q2, push: "Z" }
]
↓
Creates 3 new configurations!
```

### Configuration ID System

Each config gets unique ID:

```
Config #1, #2, #3 (from branching)
Config #4, #5, #6 (from further branching)
...
```

Helps track all paths!

---

## 🔍 Debugging Tips

### Check Configuration Count

- Should grow with branching
- Should decrease as paths end
- Shows non-determinism in action

### Watch Stack Display

- Last 5 elements shown (truncated for brevity)
- Reverse order (bottom to top)
- Each config has independent stack

### Monitor Step Count

- Normal: < 50 steps
- Long: 50-200 steps (complex PDA)
- Max: 1000 steps (safety limit)

### Trace a Path

- Look at Config #X through all steps
- See how state changes
- Understand the execution

---

## 🚀 Performance

### Typical Scenarios

- Simple PDAs (< 10 states): Very fast
- 1-3 concurrent configs: Very responsive
- 5-10 concurrent configs: Still fast
- 50+ concurrent configs: May slow down

### Optimization Tips

1. Keep transitions minimal
2. Avoid unnecessary epsilon transitions
3. Use clear state names
4. Test with reasonable input lengths

---

## 📞 Common Questions

### Q: Why is it slower now?

**A**: NPDA explores ALL paths, not just the first. More work = more time. But you get complete results!

### Q: Can I switch back to DPDA?

**A**: No - it's fully NPDA. But you can create PDAs with single transitions per (state, symbol, stackTop).

### Q: What if my PDA has 1000+ step simulation?

**A**: It will stop at 1000 and reject. Likely has infinite epsilon loop. Redesign transitions.

### Q: Can I export/save configurations?

**A**: Not yet - would be a great feature! Consider it future work.

### Q: Why do some configs disappear?

**A**: They reached end (accepted) or had no more transitions (rejected). Check "Accepted" or "Rejected" groups.

---

## 🎓 Learning Resources

### Inside This Project

- See all `.md` files in project root for documentation
- Code examples in all docs
- Try the predefined examples first

### External Resources

- PDA theory: Look up "Pushdown Automaton"
- NPDA specifics: Research "Non-deterministic PDA"
- Context-free languages: Study formal language theory

---

## 🛠️ Architecture

### Modular Design

```
main.js          Event handlers & initialization
├── simulator.js Core NPDA logic
├── pda.js       PDA configuration & transitions
└── ui.js        Display & updates

style.css        Styling
index.html       HTML structure
```

### Data Flow

```
User Input → main.js
           → Simulator.nextStep()
           → ui.updateUI()
           → Display configurations
```

### Key Classes

- **Simulator**: Manages configurations & execution
- **PDA**: Stores transitions & logic
- **UI**: Updates HTML display

---

## ✨ Features

### Current

- ✅ NPDA simulation
- ✅ Multiple configurations
- ✅ Branching visualization
- ✅ Color-coded status
- ✅ Statistics display
- ✅ Predefined examples
- ✅ Custom PDA support
- ✅ Step-by-step execution
- ✅ Safety features

### Potential Future

- [ ] Configuration tree diagram
- [ ] Backtracking/history
- [ ] Accept by empty stack option
- [ ] DPDA vs NPDA toggle
- [ ] Export/import PDAs
- [ ] Configuration heatmap
- [ ] Performance metrics
- [ ] Animated transitions

---

## 📝 Notes

### Important

- **Frontend only**: No server needed, runs in browser
- **Modern browser**: Works in Chrome, Firefox, Edge, Safari
- **No dependencies**: Pure JavaScript
- **Modular**: Clean separation of concerns

### Limitations

- Max 1000 steps (prevents infinite loops)
- Max 5 rejected configs shown (UI readability)
- Stack display shows last 5 elements (truncated)
- Best for small-to-medium PDAs

---

## 🎉 Summary

You now have a **full NPDA simulator** that:

- Explores all paths in parallel
- Shows branching in real-time
- Accepts if ANY path succeeds
- Safely handles epsilon transitions
- Provides clear visual feedback
- Maintains clean modular code

Perfect for **understanding non-determinism** and **testing context-free languages**!

---

## 📚 File Reference

```
Code Files (4 JavaScript)
├── js/main.js         ~100 lines (unchanged)
├── js/pda.js          ~50 lines (unchanged)
├── js/simulator.js    ~220 lines (REWRITTEN)
└── js/ui.js           ~150 lines (REWRITTEN)

Configuration
├── index.html         ~80 lines (updated)
└── css/style.css      ~85 lines (updated)

Documentation (5 guides)
├── NPDA_QUICK_START.md           (User guide)
├── NPDA_CONVERSION_GUIDE.md      (Overview)
├── NPDA_TECHNICAL_DOCS.md        (Deep dive)
├── CODE_COMPARISON.md            (Before/after)
└── COMPLETE_CHANGE_SUMMARY.md    (Full list)
```

---

## 🚀 Get Started Now!

1. **Open** `index.html` in your browser
2. **Load** an example from the dropdown
3. **Click Start** then **Next Step**
4. **Watch** configurations branch and explore!

Happy simulating! 🎓🤖

---

**Questions?** Check the documentation files or review the source code. Everything is well-commented!

**Ready to learn more?** Start with `NPDA_QUICK_START.md`!
