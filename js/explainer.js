/**
 * 🤖 AI Explanation Engine for PDA Simulator
 * 
 * Rule-based engine that analyzes PDA definitions and simulation traces
 * to generate structured, plain-English explanations.
 * 
 * No external API needed — fully local and deterministic.
 */

// ─── Language Pattern Detection ─────────────────────────────────────────
/**
 * Attempts to detect what language a PDA recognizes based on its structure.
 */
function detectLanguagePattern(pda, mode) {
    const transitions = pda.transitions;
    const keys = Object.keys(transitions);

    const inputSymbols = [...new Set(
        keys.map(k => k.split(",")[1]).filter(s => s !== "ε")
    )];

    const hasEpsilon = keys.some(k => k.split(",")[1] === "ε");
    const stateCount = pda.states.length;

    // ── Detect balanced parentheses ──
    if (inputSymbols.includes("(") && inputSymbols.includes(")")) {
        return {
            name: "Balanced Parentheses",
            description: "strings of properly nested and balanced parentheses",
            strategy: "Push a marker for each '(' and pop one for each ')'. The string is balanced if the stack is empty at the end."
        };
    }

    // ── Detect nested brackets [ ] ──
    if (inputSymbols.includes("[") && inputSymbols.includes("]")) {
        return {
            name: "Nested Brackets",
            description: "strings of properly nested and balanced square brackets",
            strategy: "Push a marker 'B' for each '[' and pop one for each ']'. Accept when the stack only has the initial symbol, meaning all brackets are matched."
        };
    }

    // ── Detect palindrome patterns (check BEFORE aⁿbⁿ) ──
    if (hasEpsilon && mode === "npda") {
        // Odd-length palindrome wcwᴿ
        if (inputSymbols.includes("c")) {
            return {
                name: "Odd-Length Palindrome (wcwᴿ)",
                description: "palindromes with a center marker 'c' (e.g., abcba)",
                strategy: "Push symbols onto the stack until 'c' is read, then match and pop each subsequent symbol against the stack. The string is a palindrome if all symbols match."
            };
        }

        // Check if BOTH input symbols are pushed onto the stack from the start state.
        if (inputSymbols.length >= 2) {
            const symbolsPushedFromStart = inputSymbols.filter(sym =>
                keys.some(k => {
                    const parts = k.split(",");
                    return parts[0] === pda.startState && parts[1] === sym &&
                        transitions[k].some(t => t.push !== "ε" && t.newState === pda.startState);
                })
            );

            if (symbolsPushedFromStart.length >= 2) {
                return {
                    name: "Even-Length Palindrome (wwᴿ)",
                    description: "even-length palindromes (e.g., abba)",
                    strategy: "Nondeterministically guess the midpoint: push all symbols in the first half, then switch (via ε-transition) to matching and popping in the second half."
                };
            }
        }

        // Fallback epsilon check for other palindrome-like patterns
        const epsilonKeys = keys.filter(k => k.split(",")[1] === "ε");
        const hasMultipleEpsilon = epsilonKeys.length >= 2;
        if (hasMultipleEpsilon && inputSymbols.length >= 2) {
            const symbolsWithBothPushPop = inputSymbols.filter(sym => {
                const pushes = keys.some(k => {
                    const parts = k.split(",");
                    return parts[1] === sym && transitions[k].some(t => t.push !== "ε");
                });
                const pops = keys.some(k => {
                    const parts = k.split(",");
                    return parts[1] === sym && transitions[k].some(t => t.push === "ε");
                });
                return pushes && pops;
            });

            if (symbolsWithBothPushPop.length >= 2) {
                return {
                    name: "Even-Length Palindrome (wwᴿ)",
                    description: "even-length palindromes (e.g., abba)",
                    strategy: "Nondeterministically guess the midpoint: push all symbols in the first half, then switch (via ε-transition) to matching and popping in the second half."
                };
            }
        }
    }

    // ── Detect aⁱbʲ (i ≠ j) — must check before aⁿbⁿ since it has more states ──
    if (inputSymbols.length === 2 && stateCount >= 5) {
        const [a, b] = inputSymbols;
        const hasMultipleAcceptStates = pda.acceptStates.length >= 2;
        // Check if there's a branch for "more b's than a's" (reading b on Z)
        const hasBonZ = keys.some(k => {
            const parts = k.split(",");
            return parts[1] === b && parts[2] === 'Z';
        });
        if (hasMultipleAcceptStates && hasBonZ) {
            return {
                name: `${a}ⁱ${b}ʲ (i ≠ j)`,
                description: `strings of '${a}'s followed by '${b}'s where the counts are NOT equal`,
                strategy: `Nondeterministically branch into two cases: (1) more '${a}'s than '${b}'s — push markers, pop some, accept if stack still has markers; (2) more '${b}'s than '${a}'s — handle '${b}' directly. Accept when either path finds leftover symbols.`
            };
        }
    }

    // ── Detect aⁿbᵐ (n ≤ m ≤ 2n) — nondeterministic range ──
    if (inputSymbols.length === 2 && stateCount === 4 && mode === "npda") {
        const [a, b] = inputSymbols;
        // Hallmark: same transition key (e.g., q0,b,A) maps to MULTIPLE different moves
        const hasDuplicateKey = keys.some(k => {
            const parts = k.split(",");
            return parts[1] === b && transitions[k].length >= 2;
        });
        if (hasDuplicateKey) {
            return {
                name: `${a}ⁿ${b}ᵐ (n ≤ m ≤ 2n)`,
                description: `strings where the number of '${b}'s is between n and 2n (inclusive)`,
                strategy: `Push a marker for each '${a}'. When reading '${b}'s, nondeterministically choose to pop one marker per '${b}' (matching 1:1) or to skip popping (matching 1:2). Accept if stack is empty at the end.`
            };
        }
    }

    // ── Detect Equal a's & b's (any order) — NPDA with interleaved symbols ──
    if (inputSymbols.length === 2 && stateCount <= 2 && mode === "npda") {
        const [a, b] = inputSymbols;
        // Check that BOTH symbols can push AND pop (hallmark of any-order counting)
        const aPushes = keys.some(k => k.split(",")[1] === a && transitions[k].some(t => t.push !== "ε"));
        const aPops = keys.some(k => k.split(",")[1] === a && transitions[k].some(t => t.push === "ε"));
        const bPushes = keys.some(k => k.split(",")[1] === b && transitions[k].some(t => t.push !== "ε"));
        const bPops = keys.some(k => k.split(",")[1] === b && transitions[k].some(t => t.push === "ε"));
        if (aPushes && aPops && bPushes && bPops) {
            return {
                name: "Equal a's & b's (any order)",
                description: `strings with equal numbers of '${a}'s and '${b}'s in any order`,
                strategy: `Use the stack as a counter. Push a marker for '${a}' when there's no pending '${b}' (and vice versa). When the opposite symbol is read, pop the marker — effectively canceling one pair. Accept when the stack is back to just the initial symbol.`
            };
        }
    }

    // ── Detect aⁿb²ⁿ (double b's) ──
    if (inputSymbols.length === 2 && stateCount <= 3) {
        const [a, b] = inputSymbols;
        // Check for a pushing TWO markers at once (net gain ≥ 2)
        // aⁿb²ⁿ pushes 3+ symbols per 'a' (e.g., AAZ or AAA), while aⁿbⁿ pushes only 2 (e.g., AZ or AA)
        const pushesDoubleOnA = keys.some(k => {
            const parts = k.split(",");
            return parts[1] === a && transitions[k].some(t => {
                return t.push.length >= 3;
            });
        });
        const popsOnB = keys.some(k => {
            const parts = k.split(",");
            return parts[1] === b && transitions[k].some(t => t.push === "ε");
        });
        if (pushesDoubleOnA && popsOnB) {
            return {
                name: `${a}ⁿ${b}²ⁿ`,
                description: `strings with n '${a}'s followed by exactly 2n '${b}'s`,
                strategy: `Push TWO markers for each '${a}' read, then pop one marker for each '${b}'. Since two markers are pushed per '${a}', the '${b}'s must be exactly double the '${a}'s for the stack to empty.`
            };
        }
    }

    // ── Detect aⁿbⁿ / 0ⁿ1ⁿ / Equal a's and b's (ordered) ──
    if (inputSymbols.length === 2) {
        const [a, b] = inputSymbols;
        const pushesOnA = keys.some(k => k.startsWith(`${pda.startState},${a}`));
        const popsOnB = keys.some(k => {
            const parts = k.split(",");
            return parts[1] === b && transitions[k].some(t => t.push === "ε");
        });
        const bAlsoPushes = keys.some(k => {
            const parts = k.split(",");
            return parts[1] === b && transitions[k].some(t => t.push !== "ε");
        });
        if (pushesOnA && popsOnB && !bAlsoPushes) {
            // Distinguish: if 4 states → "equal ordered"; if ≤3 → standard aⁿbⁿ
            if (stateCount === 4) {
                return {
                    name: `Equal ${a}'s and ${b}'s (ordered)`,
                    description: `strings with equal numbers of '${a}'s followed by '${b}'s`,
                    strategy: `Push a marker for each '${a}', then pop one for each '${b}'. Accept when all markers are popped — confirming the counts match.`
                };
            }
            return {
                name: `${a}ⁿ${b}ⁿ`,
                description: `strings with equal numbers of '${a}'s followed by '${b}'s`,
                strategy: `Push a marker onto the stack for each '${a}', then pop one marker for each '${b}'. If the stack is empty when input ends, the counts match.`
            };
        }
    }

    // ── Generic fallback ──
    return {
        name: "Custom Language",
        description: "a context-free language defined by the given transitions",
        strategy: "The PDA uses stack operations to track and match patterns in the input string."
    };
}


// ─── Overview Generator ─────────────────────────────────────────────────
/**
 * Generates a high-level overview of what the PDA does.
 */
function generateOverview(pda, mode) {
    const lang = detectLanguagePattern(pda, mode);
    const modeLabel = mode === "dpda" ? "Deterministic PDA (DPDA)" : "Non-deterministic PDA (NPDA)";

    let overview = `## 🧠 PDA Overview\n\n`;
    overview += `This is a **${modeLabel}** designed to recognize **${lang.name}** — ${lang.description}.\n\n`;
    overview += `**Strategy:** ${lang.strategy}\n\n`;
    overview += `**Components:**\n`;
    overview += `- **States:** ${pda.states.join(", ")} (${pda.states.length} total)\n`;
    overview += `- **Start State:** ${pda.startState}\n`;
    overview += `- **Accept State(s):** ${pda.acceptStates.join(", ")}\n`;
    overview += `- **Input Alphabet:** {${pda.inputSymbols.join(", ")}}\n`;
    overview += `- **Stack Alphabet:** {${pda.stackSymbols.join(", ")}}\n`;
    overview += `- **Initial Stack Symbol:** ${pda.initialStack}\n`;

    return overview;
}


// ─── Transition Explainer ───────────────────────────────────────────────
/**
 * Explains each transition rule in plain English.
 */
function explainAllTransitions(pda) {
    let section = `## 📋 Transition Rules Explained\n\n`;
    const keys = Object.keys(pda.transitions);

    if (keys.length === 0) {
        return section + "_No transitions defined._\n";
    }

    let ruleNum = 1;
    for (const key of keys) {
        const [state, input, stackTop] = key.split(",");
        const moves = pda.transitions[key];

        for (const move of moves) {
            const inputDesc = input === "ε"
                ? "without reading any input (ε-transition)"
                : `reading **'${input}'**`;

            const stackTopDesc = `**'${stackTop}'** is on top of the stack`;

            let stackAction;
            if (move.push === "ε") {
                stackAction = `**pop** '${stackTop}' from the stack (discard it)`;
            } else if (move.push === stackTop) {
                stackAction = `**leave** the stack unchanged (re-push '${stackTop}')`;
            } else if (move.push.endsWith(stackTop)) {
                const pushed = move.push.slice(0, -stackTop.length);
                stackAction = `**push** '${pushed}' onto the stack (above '${stackTop}')`;
            } else if (move.push.length > 1) {
                stackAction = `**replace** '${stackTop}' with '${move.push.split("").join("·")}' (top→bottom)`;
            } else {
                stackAction = `**replace** '${stackTop}' with '${move.push}'`;
            }

            section += `**Rule ${ruleNum}:** \`${key} → ${move.newState},${move.push}\`\n`;
            section += `> In state **${state}**, ${inputDesc}, when ${stackTopDesc}:\n`;
            section += `> → move to state **${move.newState}** and ${stackAction}.\n\n`;

            ruleNum++;
        }
    }

    return section;
}


// ─── Step-by-Step Trace ─────────────────────────────────────────────────
/**
 * Generates a step-by-step explanation of the simulation.
 */
function explainSimulationTrace(simulator, inputString) {
    let section = `## 🔍 Step-by-Step Trace\n\n`;
    section += `**Input String:** \`${inputString || "(empty)"}\` (length: ${inputString.length})\n\n`;

    const steps = simulator.steps;
    const maxStepsToShow = 20; // Limit to keep explanation readable

    for (let i = 0; i < Math.min(steps.length, maxStepsToShow); i++) {
        const step = steps[i];
        const configs = step.configurations || [];
        const active = configs.filter(c => c.status === "active");
        const accepted = configs.filter(c => c.status === "accepted");
        const rejected = configs.filter(c => c.status === "rejected");

        if (i === 0) {
            section += `### Initialization\n`;
            section += `The PDA starts in state **${simulator.pda.startState}** with stack \`[${simulator.pda.initialStack}]\` and the read head at position 0.\n\n`;
            continue;
        }

        section += `### Step ${i}\n`;

        if (active.length > 0) {
            for (const cfg of active) {
                const symbol = inputString[cfg.position] || "—";
                const stackStr = cfg.stack.length > 0
                    ? cfg.stack.slice().reverse().join("·")
                    : "∅";
                section += `- **Config #${cfg.id}:** State \`${cfg.state}\`, Position ${cfg.position} (next: '${symbol}'), Stack: \`[${stackStr}]\`\n`;
            }
        }

        if (accepted.length > 0) {
            for (const cfg of accepted) {
                section += `- ✅ **Config #${cfg.id}:** Reached accept state \`${cfg.state}\` with all input consumed!\n`;
            }
        }

        if (rejected.length > 0) {
            section += `- ❌ ${rejected.length} configuration(s) hit a dead end (no valid transition).\n`;
        }

        section += `\n`;
    }

    if (steps.length > maxStepsToShow) {
        section += `> _...${steps.length - maxStepsToShow} additional steps omitted for brevity._\n\n`;
    }

    return section;
}


// ─── Stack Evolution ────────────────────────────────────────────────────
/**
 * Summarizes how the stack evolved throughout the simulation.
 */
function explainStackEvolution(simulator, inputString) {
    let section = `## 📊 Stack Evolution\n\n`;

    const steps = simulator.steps;
    let maxStackSize = 0;
    let maxStackStep = 0;
    let stackSizes = [];

    for (let i = 0; i < steps.length; i++) {
        const configs = steps[i].configurations || [];
        // Track the max stack across all configs at this step
        for (const cfg of configs) {
            if (cfg.stack && cfg.stack.length > maxStackSize) {
                maxStackSize = cfg.stack.length;
                maxStackStep = i;
            }
        }

        // Average stack size of active configs
        const activeConfigs = configs.filter(c => c.status === "active");
        if (activeConfigs.length > 0) {
            const avgSize = activeConfigs.reduce((sum, c) => sum + (c.stack?.length || 0), 0) / activeConfigs.length;
            stackSizes.push(Math.round(avgSize));
        }
    }

    section += `- **Maximum stack depth:** ${maxStackSize} symbols (reached at step ${maxStackStep})\n`;

    // Describe the stack behavior pattern
    if (stackSizes.length > 2) {
        const firstHalf = stackSizes.slice(0, Math.floor(stackSizes.length / 2));
        const secondHalf = stackSizes.slice(Math.floor(stackSizes.length / 2));

        const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
        const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

        if (avgFirst < avgSecond) {
            section += `- **Pattern:** The stack mostly **grew** during the simulation (push-heavy).\n`;
        } else if (avgFirst > avgSecond) {
            section += `- **Pattern:** The stack **grew then shrank** — typical of push-then-match languages like aⁿbⁿ or palindromes.\n`;
        } else {
            section += `- **Pattern:** The stack size remained relatively **stable** throughout.\n`;
        }
    }

    // Visual bar chart of stack sizes
    if (stackSizes.length > 0 && stackSizes.length <= 20) {
        section += `\n**Stack depth per step:**\n\n`;
        section += `| Step | Depth | Visual |\n`;
        section += `|------|-------|--------|\n`;

        for (let i = 0; i < stackSizes.length; i++) {
            const bar = "█".repeat(stackSizes[i]) || "·";
            section += `| ${i} | ${stackSizes[i]} | ${bar} |\n`;
        }
        section += `\n`;
    }

    return section;
}


// ─── Verdict Explainer ──────────────────────────────────────────────────
/**
 * Explains why the string was accepted or rejected.
 */
function generateVerdict(simulator, inputString, mode) {
    let section = `## 🏁 Verdict\n\n`;

    const accepted = simulator.acceptingConfigs.length > 0;
    const totalConfigs = simulator.configurations.length;
    const acceptedCount = simulator.acceptingConfigs.length;

    if (accepted) {
        section += `### ✅ String Accepted!\n\n`;
        section += `The input string \`${inputString}\` was **accepted** by the PDA.\n\n`;

        if (mode === "npda") {
            section += `In NPDA mode, the simulator explored multiple paths simultaneously. `;
            section += `Out of ${totalConfigs} total configuration(s), **${acceptedCount}** reached an accept state with all input consumed.\n\n`;
            section += `> **Remember:** An NPDA accepts if *at least one* computation path leads to acceptance — even if other paths fail.\n`;
        } else {
            section += `The DPDA followed a single deterministic computation path and successfully:\n`;
            section += `1. Consumed all input symbols\n`;
            section += `2. Reached accept state **${simulator.acceptingConfigs[0]?.state || "?"}**\n`;
            section += `3. Confirmed the string belongs to the recognized language\n`;
        }
    } else {
        section += `### ❌ String Rejected!\n\n`;
        section += `The input string \`${inputString}\` was **rejected** by the PDA.\n\n`;

        // Diagnose why
        const lastStep = simulator.steps[simulator.steps.length - 1];
        const lastConfigs = lastStep?.configurations || [];

        const stuckConfigs = lastConfigs.filter(c => c.status === "rejected");

        if (stuckConfigs.length > 0) {
            section += `**Possible reasons:**\n\n`;

            for (const cfg of stuckConfigs.slice(0, 3)) {
                const remainingInput = inputString.slice(cfg.position);
                const stackTop = cfg.stack.length > 0 ? cfg.stack[cfg.stack.length - 1] : "(empty)";

                if (cfg.position < inputString.length) {
                    section += `- Config #${cfg.id} got stuck in state \`${cfg.state}\` at position ${cfg.position}. `;
                    section += `Remaining input: \`${remainingInput}\`, stack top: \`${stackTop}\`. `;
                    section += `No transition exists for this combination.\n`;
                } else {
                    section += `- Config #${cfg.id} consumed all input but ended in state \`${cfg.state}\`, `;
                    section += `which is **not** an accept state (accept states: ${simulator.pda.acceptStates.join(", ")}).\n`;
                }
            }

            if (stuckConfigs.length > 3) {
                section += `- _...and ${stuckConfigs.length - 3} more rejected configuration(s)._\n`;
            }
        }

        if (mode === "npda") {
            section += `\n> **Note:** In NPDA mode, ALL computation paths were explored, and none led to acceptance.\n`;
        }
    }

    return section;
}


// ─── DPDA vs NPDA Explanation ───────────────────────────────────────────
/**
 * Explains the difference between DPDA and NPDA modes contextually.
 */
function explainModeContext(mode) {
    let section = `## ⚙️ Mode: ${mode.toUpperCase()}\n\n`;

    if (mode === "dpda") {
        section += `This simulation runs in **Deterministic PDA (DPDA)** mode:\n`;
        section += `- At each step, there is **exactly one** possible transition to follow.\n`;
        section += `- The computation follows a **single path** from start to end.\n`;
        section += `- If no transition exists for the current configuration, the string is immediately rejected.\n`;
        section += `- DPDAs are less powerful than NPDAs — some context-free languages (like even-length palindromes) cannot be recognized by any DPDA.\n`;
    } else {
        section += `This simulation runs in **Non-deterministic PDA (NPDA)** mode:\n`;
        section += `- At each step, there may be **multiple** possible transitions (branching).\n`;
        section += `- The simulator explores **all possible paths** simultaneously.\n`;
        section += `- The string is accepted if **any one** path reaches an accept state with all input consumed.\n`;
        section += `- NPDAs are more powerful than DPDAs — they can recognize all context-free languages.\n`;
        section += `- ε-transitions allow the PDA to change state and manipulate the stack without reading input.\n`;
    }

    return section + "\n";
}


// ─── Main Export ────────────────────────────────────────────────────────
/**
 * Generate the complete AI explanation.
 * 
 * @param {Object} pda - The PDA object
 * @param {Object} simulator - The completed Simulator object
 * @param {string} inputString - The input string that was tested
 * @param {string} mode - "dpda" or "npda"
 * @returns {string} Full markdown-formatted explanation
 */
export function generateFullExplanation(pda, simulator, inputString, mode) {
    let explanation = `# 🤖 AI Explanation\n\n`;
    explanation += `---\n\n`;

    explanation += generateOverview(pda, mode);
    explanation += `\n---\n\n`;

    explanation += explainModeContext(mode);
    explanation += `---\n\n`;

    explanation += explainAllTransitions(pda);
    explanation += `---\n\n`;

    explanation += explainSimulationTrace(simulator, inputString);
    explanation += `---\n\n`;

    explanation += explainStackEvolution(simulator, inputString);
    explanation += `---\n\n`;

    explanation += generateVerdict(simulator, inputString, mode);

    return explanation;
}
