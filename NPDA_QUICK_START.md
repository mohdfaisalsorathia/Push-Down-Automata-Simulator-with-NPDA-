# ⚡ NPDA Simulator - Quick Start Guide

## 🎮 How to Use

### 1. **Select an Example** (Optional)

- Click the **"Load Example"** dropdown
- Choose either **aⁿbⁿ** or **Balanced Parentheses**
- All fields auto-populate with PDA configuration

### 2. **Configure Your PDA** (If not using example)

- **States**: Comma-separated state names (e.g., `q0,q1,q2`)
- **Input Symbols**: Comma-separated input alphabet (e.g., `a,b`)
- **Stack Symbols**: Comma-separated stack alphabet (e.g., `A,Z`)
- **Start State**: Initial state (e.g., `q0`)
- **Accept States**: Final/accepting states (e.g., `q2`)
- **Initial Stack Symbol**: Bottom-of-stack marker (e.g., `Z`)
- **Transitions**: One per line in format `q0,a,Z -> q0,AZ`
- **Input String**: The string to test (e.g., `aaabbb`)

### 3. **Run Simulation**

- Click **"Start"** to initialize simulator
- Click **"Next Step"** to advance one step
- Watch configurations branch and explore all paths

### 4. **Interpret Results**

- **Accepted ✅**: String recognized by PDA
- **Rejected ❌**: String not recognized
- **Configurations**: Shows all active execution paths

---

## 📊 Understanding the Display

### Status Indicators

```
🟦 Active (3)          ← Blue: Still exploring these paths
Config #1: q0, pos=1, stack=[AZ]
Config #2: q0, pos=1, stack=[AZ]
Config #3: q1, pos=1, stack=[Z]

✅ Accepted (1)        ← Green: Reached final state!
Config #7: q2, pos=5, stack=[Z]

❌ Rejected (2)        ← Red: Dead ends (limited to 5 shown)
Config #4: q0, pos=3, stack=[A]
Config #5: q1, pos=2, stack=[]
... and 0 more
```

### Statistics

- **Active Configurations**: How many paths are still being explored
- **Accepted**: How many paths successfully reached a final state
- **Step**: Which step number we're on

---

## 🧪 Pre-configured Examples

### Example 1: aⁿbⁿ (Equal a's and b's)

**Accepts**: Strings with equal number of a's followed by b's

| Input    | Result | Why                    |
| -------- | ------ | ---------------------- |
| `aabb`   | ✅     | 2 a's, 2 b's           |
| `aaabbb` | ✅     | 3 a's, 3 b's           |
| `aabbb`  | ❌     | 2 a's, 3 b's (unequal) |
| `aaab`   | ❌     | 3 a's, 1 b (unequal)   |

**How it works**:

1. Push A for each 'a' seen
2. Pop A for each 'b' seen (must match)
3. Accept when stack is back to Z

### Example 2: Balanced Parentheses ()

**Accepts**: Strings with properly balanced parentheses

| Input    | Result | Why                 |
| -------- | ------ | ------------------- |
| `()`     | ✅     | Balanced            |
| `(())`   | ✅     | Nested balanced     |
| `(()())` | ✅     | Multiple balanced   |
| `(()))`  | ❌     | Extra closing paren |
| `(()`    | ❌     | Unclosed paren      |

**How it works**:

1. Push X for each '('
2. Pop X for each ')' (must match)
3. Accept when stack is back to Z

---

## 🌳 Branching Visualization

### What is "Branching"?

When multiple transitions are possible from the same (state, symbol, stack):

- **DPDA**: Takes only the first one
- **NPDA**: Creates a config for each one → explores all

### Example: Two Transitions from Same State

```
Config #1: state=q0, stack=[Z], pos=0
    ↓ Transitions from (q0, a, Z):
    ├→ Transition 1: q0,a,Z → q0,AZ
    ├→ Transition 2: q0,a,Z → q1,A
    └→ Transition 3: q0,a,Z → q2,Z

Result after step:
Config #1: q0, [AZ], pos=1 (from transition 1)
Config #2: q1, [A], pos=1 (from transition 2)
Config #3: q2, [Z], pos=1 (from transition 3)
```

All three explore independently!

---

## ⚠️ Important Notes

### Acceptance Criteria

✅ **ACCEPT** when:

- ANY configuration reaches a **final state** (accepting state)
- AND **input is fully consumed** (position == length)

❌ **REJECT** when:

- ALL configurations are exhausted (no more active paths)
- None reached a final state with consumed input

### Epsilon (ε) Transitions

- Do NOT consume input (position doesn't advance)
- Useful for moving between states "for free"
- Can create infinite loops → limited by 1000 step maximum

### Max Steps

- Simulation stops after 1000 steps
- Prevents infinite loops from epsilon transitions
- Normal strings terminate much sooner (< 50 steps typical)

---

## 🔍 Troubleshooting

### Simulation Doesn't Terminate

- **Cause**: Likely infinite epsilon loop
- **Fix**:
  - Check for epsilon cycles in transitions
  - Simulator limits to 1000 steps automatically

### No Configurations Show

- **Cause**: All configs rejected on first step
- **Fix**: Check transition definitions
  - Do you have transitions from start state?
  - Do they match the input symbol?

### Wrong Accept/Reject Result

- **Cause**: Logic error in transitions
- **Fix**:
  - Manually trace a configuration
  - Verify stack operations (pop then push)
  - Check final states are defined

### Stack Shows Odd Values

- **Cause**: Transition push value incorrect
- **Fix**:
  - Use `ε` (epsilon) to pop without pushing
  - Use multi-character strings: `AA` pushes two A's
  - Order matters: pushed in reverse

---

## 📝 Transition Format Rules

### Syntax

```
state , input , stackTop -> newState , push
```

### Details

- **state**: Current state name
- **input**: Input symbol (or `ε` for epsilon transition)
- **stackTop**: Current top-of-stack symbol
- **newState**: Next state
- **push**: What to push onto stack (or `ε` to just pop)

### Examples

```
q0,a,Z -> q0,AZ          ← Read 'a', push A
q0,b,A -> q1,ε           ← Read 'b', pop A
q1,ε,Z -> q2,Z           ← Epsilon (no input), move to q2
q0,(,Z -> q0,XZ          ← Read '(', push X
q1,),X -> q1,ε           ← Read ')', pop X
```

### Common Mistakes

```
❌ q0,a,Z -> q0,ZA       (Wrong order - should be AZ)
❌ q0,a,Z -> q0,eps      (Use ε not "eps")
❌ q0 a Z -> q0 AZ       (Use commas not spaces)
✅ q0,a,Z -> q0,AZ       (Correct!)
```

---

## 🎯 Expected Behaviors

### NPDA vs DPDA Differences

#### Deterministic PDA (OLD)

- At each step: **1 configuration**
- Takes first valid transition
- Explores only one path
- Fast but limited

#### Non-Deterministic PDA (NEW)

- At each step: **Multiple configurations**
- Takes ALL valid transitions
- Explores all paths in parallel
- Slower but more powerful

### When Configurations Branch

```javascript
// Branching happens when:
this.pda.getTransitions(state, input, stackTop).length > 1;

// Example:
// Transitions from (q0, a, Z):
// 1. q0,a,Z -> q0,AZ
// 2. q0,a,Z -> q1,A
// 3. q0,a,Z -> q2,Z
//
// → Creates 3 new configurations from 1 old one
```

### When Configurations Merge

```javascript
// Not actually "merge" but:
// - Multiple configs might reach same state/stack
// - They're still separate configs
// - Each has independent ID
// - Both continue exploring
```

---

## 🚀 Advanced Tips

### 1. Watch Configuration Growth

- If count grows exponentially → many transitions
- If count stays ~1 → mostly deterministic paths
- Expected: Usually 1-5 concurrent configs for reasonable inputs

### 2. Check Accept/Reject Count

- **Accept Count > 0**: String is accepted
- **Accept Count = 0**: String is rejected
- **Accept Count > 1**: Multiple accepting paths (interesting!)

### 3. Use "Next Step" Strategically

- Watch ONE step at a time to understand branching
- See how each transition creates new configs
- Understand the exploration order

### 4. Transition Naming Convention

```
Input symbols: a, b (or (, ))
States: q0, q1, q2
Stack symbols: A, Z, X

Keep them short and consistent!
```

---

## 📚 Learning Path

### Beginner

1. Load **Balanced Parentheses** example
2. Try input: `()`
3. Click **"Next Step"** 3-4 times
4. See configuration go from q0 → q1 (accept)

### Intermediate

1. Load **aⁿbⁿ** example
2. Try input: `aabb`
3. Follow configs through all steps
4. See how transitions work in sequence

### Advanced

1. Create custom PDA from scratch
2. Test with multiple valid/invalid inputs
3. Study how epsilon transitions work
4. Create PDA that accepts non-deterministically (multiple valid paths)

---

## 💡 Example: Creating Your Own PDA

**Goal**: Accept strings with one or more 'a' followed by one or more 'b'

**Configuration**:

```
States: q0,q1,q2
Input Symbols: a,b
Stack Symbols: Z
Start State: q0
Accept States: q2
Initial Stack: Z
Transitions:
q0,a,Z -> q0,Z
q0,b,Z -> q1,Z
q1,b,Z -> q1,Z
q1,ε,Z -> q2,Z

Input String: aabb
```

**How it works**:

1. Read a's (stay in q0, don't change stack)
2. Read first b (move to q1)
3. Read more b's (stay in q1)
4. Epsilon transition to accepting state q2

**Result**: ✅ Accepted

---

## 🎓 Key Takeaways

1. ✅ NPDA explores ALL possible transitions
2. ✅ Multiple configurations show branching
3. ✅ Accepts if ANY config succeeds
4. ✅ Limited to 1000 steps for safety
5. ✅ Visual display helps understand behavior
6. ✅ Can test any context-free language

Happy simulating! 🚀
