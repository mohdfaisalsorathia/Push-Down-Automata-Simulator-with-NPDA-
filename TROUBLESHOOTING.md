# 🔧 Troubleshooting Guide - NPDA Simulator

---

## ❌ Simulator Not Starting

### Problem: Click "Start" but nothing happens

**Possible Causes:**

1. Missing required fields
2. Invalid transition format
3. Browser console error

**Solutions:**

1. ✅ Fill all fields:
   - States
   - Input Symbols
   - Stack Symbols
   - Start State
   - Accept States
   - Initial Stack
   - Transitions
   - Input String

2. ✅ Check transition format:

   ```
   ✓ Correct:    q0,a,Z -> q0,AZ
   ✗ Wrong:      q0 a Z -> q0 AZ
   ✗ Wrong:      q0,a,Z->q0,AZ (no spaces)
   ```

3. ✅ Open browser console (F12):
   - Look for red error messages
   - Check JavaScript errors
   - Report exact error message

---

## ❌ Configurations Not Showing

### Problem: Start simulation but no configurations appear

**Possible Causes:**

1. No transitions from start state
2. No matching transition for input symbol
3. Invalid stack symbol

**Solutions:**

1. ✅ Verify start state has transitions:

   ```
   If startState = q0, you need at least:
   q0,a,Z -> ...
   OR
   q0,ε,Z -> ...
   ```

2. ✅ Check first symbol matches:

   ```
   Input: "aabb"
   First symbol: 'a'
   You need: q0,a,Z -> ... (or ε)
   ```

3. ✅ Verify stack symbols:
   ```
   Initial stack: Z
   In transitions: use Z
   Not: z, Zeta, or other
   ```

---

## ⚠️ Simulation Stops Immediately

### Problem: Click "Next Step" once and simulation ends

**Possible Causes:**

1. No valid transitions
2. Immediate acceptance (empty input)
3. Wrong accept state

**Solutions:**

1. ✅ Check transitions exist:

   ```
   From (q0, 'a', Z):
   Ensure you have:
   q0,a,Z -> somewhere
   ```

2. ✅ Check with empty input:

   ```
   Input String: "" (empty)
   With ε transitions, might accept immediately
   Normal behavior!
   ```

3. ✅ Verify accept states:
   ```
   Accept States: q2
   But step 1 goes to q1?
   Then it's not accepting yet
   That's normal!
   ```

---

## 🔄 Simulation Runs 1000 Steps

### Problem: Step count reaches 1000 and rejects

**Possible Causes:**

1. Infinite epsilon loop
2. Epsilon transitions without consuming input
3. Broken transition logic

**Solutions:**

1. ✅ Check epsilon transitions:

   ```
   ✗ Bad:   q0,ε,Z -> q0,Z  (infinite loop!)
   ✓ Good:  q0,ε,Z -> q1,Z  (moves to different state)
   ```

2. ✅ Ensure progress:
   - Each epsilon should change state OR stack
   - Eventually must consume input

3. ✅ Redesign transitions:

   ```
   Instead of:
   q0,ε,Z -> q0,Z  (stays in q0!)

   Use:
   q0,ε,Z -> q1,Z  (moves forward)
   ```

4. ✅ Example fix:

   ```
   OLD (bad):
   q0,ε,Z -> q0,Z    ← Gets stuck
   q0,a,Z -> q0,AZ

   NEW (good):
   q0,a,Z -> q0,AZ
   q0,b,A -> q1,ε
   q1,ε,Z -> q2,Z    ← Changes state
   ```

---

## ❌ Wrong Accept/Reject Result

### Problem: PDA accepts when it should reject (or vice versa)

**Possible Causes:**

1. Wrong transitions
2. Wrong accept states
3. Wrong stack operations
4. Misunderstanding non-determinism

**Solutions:**

1. ✅ Manually trace execution:

   ```
   Input: "aabb"
   Initial: state=q0, stack=[Z], pos=0

   Step 1: symbol='a', top='Z'
           Transition: q0,a,Z -> q0,AZ
           Result: state=q0, stack=[Z,A], pos=1

   Step 2: symbol='a', top='A'
           Transition: q0,a,A -> q0,AA
           Result: state=q0, stack=[Z,A,A], pos=2

   ... continue manually
   ```

2. ✅ Check stack operations:

   ```
   Push order matters!
   q0,a,Z -> q0,AZ
   means: pop Z, push A, push Z
   Stack becomes: [A,Z]

   Show as:
   Initial:  [Z]
   After:    [A,Z]
   ```

3. ✅ Verify final state check:
   ```
   Input fully consumed? position === input.length
   In accept state? acceptStates.includes(currentState)
   Both must be TRUE to accept!
   ```

---

## 🌳 Weird Branching Behavior

### Problem: Configurations branch unexpectedly

**Possible Causes:**

1. Multiple transitions for same (state, symbol, stackTop)
2. Misunderstanding non-determinism
3. Epsilon transitions

**Solutions:**

1. ✅ Check for duplicate keys:

   ```
   If you have:
   q0,a,Z -> q0,AZ
   q0,a,Z -> q1,A

   This is non-determinism! Both are valid!
   The simulator will explore both paths.
   That's correct behavior!
   ```

2. ✅ Understand branching:

   ```
   Input: "a"

   q0 with symbol 'a' and stackTop 'Z':
   - Transition 1: q0,a,Z -> q0,AZ → Config #1
   - Transition 2: q0,a,Z -> q1,A  → Config #2
   - Transition 3: q0,a,Z -> q2,Z  → Config #3

   ALL THREE are explored!
   That's NPDA!
   ```

3. ✅ Epsilon creates branches too:

   ```
   If no regular transition, but ε exists:
   q0 without input consumes ε transition
   q0,ε,Z -> q1,Z

   Creates new config without advancing input
   That's correct!
   ```

---

## 📊 Configuration Count Not Making Sense

### Problem: Configuration numbers seem wrong

**Possible Causes:**

1. Misunderstanding parallel exploration
2. Configs rejected mid-simulation
3. Epsilon transitions not counted

**Solutions:**

1. ✅ Understand parallel exploration:

   ```
   Step 1: 1 config (initial)
   Step 2: 3 configs (branched into 3 paths)
   Step 3: 5 configs (some branched again)
   Step 4: 2 configs (3 rejected, dead ends)
   Step 5: 1 config (1 more rejected)
   Step 6: 1 config (reaches accept)
   ```

2. ✅ Note about rejected configs display:

   ```
   UI shows:
   - All active (blue)
   - All accepted (green)
   - Max 5 rejected (red) - others hidden to avoid clutter

   Total count shows all, even if not displayed
   ```

3. ✅ Epsilon transitions don't reduce count:
   ```
   Epsilon just creates new config
   without consuming input
   It's a branch too!
   ```

---

## 🔥 Stack Shows Strange Values

### Problem: Stack display looks wrong

**Possible Causes:**

1. Push/pop order confusion
2. Epsilon instead of letter
3. Truncated display (shows last 5 only)

**Solutions:**

1. ✅ Remember push order:

   ```
   q0,a,Z -> q0,AZ
   means:
   1. Pop the Z
   2. Push A (first)
   3. Push Z (second)

   Stack arrangement (bottom to top):
   [A, Z]  ← Z is on top now!

   Display shows: "Z | A"
   ```

2. ✅ Epsilon in stack:

   ```
   q0,b,A -> q1,ε
   means: pop A, don't push anything

   Stack shrinks!
   ```

3. ✅ Truncated display:

   ```
   If stack has 10 elements
   UI shows last 5 (truncated)

   Full stack: [Z, A, B, C, D, E, F, G, H, I]
   Shows:      I | H | G | F | E

   That's normal!
   ```

---

## 💾 Browser Issues

### Problem: Simulator doesn't work at all

**Possible Causes:**

1. Browser doesn't support ES6 modules
2. JavaScript disabled
3. File loading error

**Solutions:**

1. ✅ Use modern browser:
   - Chrome 61+
   - Firefox 67+
   - Safari 11+
   - Edge 79+

2. ✅ Enable JavaScript:
   - Open Settings
   - Find JavaScript/Scripting
   - Enable it
   - Reload page

3. ✅ Check file loading:
   - Open F12 Console
   - Look for 404 errors
   - Check network tab
   - Ensure all files present

---

## 🔍 Advanced Debugging

### Enable Detailed Logging

Edit `js/simulator.js` and add:

```javascript
nextStep() {
    console.log("=== Step " + this.stepCount + " ===");
    console.log("Configurations:", this.configurations);
    console.log("Active count:", this.configurations.filter(c => c.status === "active").length);

    // ... rest of code
}
```

Then:

1. Open F12 (Developer Tools)
2. Go to Console tab
3. Click "Next Step"
4. See detailed logs
5. Understand what's happening

### Trace a Single Configuration

In console:

```javascript
simulator.configurations[0]; // First config
simulator.configurations[0].state; // Its state
simulator.configurations[0].stack; // Its stack
simulator.configurations[0].position; // Its position
simulator.configurations[0].path; // Its history
```

### Test Transitions

In console:

```javascript
let moves = simulator.pda.getTransitions("q0", "a", "Z");
console.log(moves); // See all possible transitions
```

---

## 🎓 Common Misconceptions

### ❌ "Simulation should be fast"

✅ **Reality**: NPDA explores ALL paths, so it's slower. That's normal!

### ❌ "Stack should have all pushed values"

✅ **Reality**: Values pop off too. Stack changes as execution progresses.

### ❌ "All configurations should succeed"

✅ **Reality**: Many dead-end paths. Only needs ONE to accept!

### ❌ "Epsilon should skip steps"

✅ **Reality**: Epsilon doesn't skip; it explores without consuming input. Takes a step!

### ❌ "Configuration IDs should be sequential"

✅ **Reality**: IDs increment as configs branch. Gaps are normal.

---

## 📋 Pre-Flight Checklist

Before creating a custom PDA:

- [ ] Define clear language (what strings to accept?)
- [ ] Design states (q0 = initial, q_f = final)
- [ ] List transitions carefully
- [ ] Test with known strings
- [ ] Verify accept states are in final states
- [ ] Check for infinite loops
- [ ] Use clear naming (q0, q1, not state1, state2)

---

## 🆘 Still Having Issues?

### Step 1: Verify Basics

- [ ] All input fields filled
- [ ] Correct transition format
- [ ] Accept states defined
- [ ] Input string not empty

### Step 2: Check Transitions

- [ ] At least one from start state
- [ ] No infinite epsilon loops
- [ ] Stack operations make sense
- [ ] Proper symbol names

### Step 3: Test Manually

- [ ] Trace a simple input by hand
- [ ] Compare with simulator result
- [ ] Identify discrepancy
- [ ] Fix transition

### Step 4: Check Console

- [ ] Open F12 Developer Tools
- [ ] Look for red errors
- [ ] Copy exact error message
- [ ] Search online for solution

### Step 5: Simplify

- [ ] Create minimal PDA
- [ ] Test with simple input
- [ ] Gradually add complexity
- [ ] Identify where it breaks

---

## 🎯 Quick Reference: Transition Format

```
CORRECT:
q0,a,Z -> q0,AZ       Single push
q0,b,A -> q1,ε        Pop only (ε means nothing)
q1,ε,Z -> q2,Z        Epsilon (no input)
q0,a,Z -> q0,AAZ      Multiple push

WRONG:
q0 a Z -> q0 AZ       (spaces instead of commas)
q0,a,Z->q0,AZ         (no spaces around arrow - actually ok, typo)
q0,a,Z -> q0,epsilon  (use ε symbol)
q0,a,Z -> q0, Az       (lowercase z - case sensitive!)
```

---

## 💡 Pro Tips

1. **Start Simple**: Single transitions per (state, symbol, stackTop)
2. **Use Epsilon Carefully**: Can cause infinite loops
3. **Test Incrementally**: Add one transition, test it
4. **Document Your PDA**: Comment what each state does
5. **Trace Manually First**: Before testing in simulator
6. **Watch Config Count**: Growth shows branching
7. **Check Both Paths**: Some accepted, some rejected - that's NPDA!

---

## 📚 Related Concepts

If you're confused about:

- **States**: Like locations in execution
- **Stack**: LIFO (Last In First Out) data structure
- **Epsilon**: "Free move" without consuming input
- **Non-determinism**: Multiple valid options at each step
- **Acceptance**: Must be in final state AND input fully consumed

Search for tutorials on these terms!

---

## 🎉 Success Indicators

You've got it working when:

✅ Simulator starts without errors  
✅ Configurations appear in the panel  
✅ Configuration count changes as you step  
✅ Blue/Green/Red colors show status  
✅ Final result is correct (Accept/Reject)  
✅ Can explain why it accepted/rejected

---

**Having issues not listed here?**

1. Review the documentation files
2. Check the source code comments
3. Trace manually on paper first
4. Simplify your PDA
5. Try the predefined examples

Happy debugging! 🚀
