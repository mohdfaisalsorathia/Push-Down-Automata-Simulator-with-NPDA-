/**
 * 🤖 PDA (Pushdown Automaton) Simulator
 * 
 * Supports both DPDA and NPDA modes:
 *   - DPDA: Follows a single deterministic path
 *   - NPDA: Explores ALL possible transitions simultaneously
 *     Accepts if ANY configuration reaches a final state with consumed input
 */
export class Simulator {
    constructor(pda, inputString, mode = "npda") {
        this.pda = pda;
        this.input = inputString;
        this.mode = mode; // "dpda" or "npda"

        // Multiple configurations (NPDA) or single (DPDA)
        this.configurations = [
            {
                id: 1,
                parentId: null,  // 🌳 Track parent for computation tree
                state: pda.startState,
                stack: [pda.initialStack || "Z"],
                position: 0,
                path: ["Start"],
                status: "active" // "active", "accepted", "rejected"
            }
        ];

        this.nextConfigId = 2;
        this.steps = [];
        this.finished = false;
        this.maxSteps = 1000;
        this.stepCount = 0;
        this.acceptingConfigs = [];

        // 🌳 Track ALL configurations ever created (for computation tree)
        this.configHistory = [{ ...this.configurations[0] }];

        this.recordStep("Initialize", [...this.configurations]);
    }

    // 🔹 Get current step for UI
    getCurrentStep() {
        return this.steps[this.steps.length - 1];
    }

    // 🔹 Record each step
    recordStep(action, configs = null) {
        this.steps.push({
            action: action,
            configurations: configs || this.configurations.map(c => ({ ...c })),
            stepNumber: this.stepCount
        });
    }

    // 🔹 Generate a unique key for configuration (for loop detection)
    getConfigKey(config) {
        return `${config.state},${config.position},${config.stack.join("|")}`;
    }

    // 🔹 Execute one step (handles both DPDA and NPDA)
    nextStep() {
        if (this.finished) return;

        this.stepCount++;

        if (this.stepCount > this.maxSteps) {
            this.finished = true;
            this.recordStep("Max steps exceeded (1000) - Rejected ❌");
            return;
        }

        let newConfigurations = [];
        const startingId = this.nextConfigId; // track which configs are newly created

        // 🌳 Process EACH configuration
        for (let config of this.configurations) {
            if (config.status !== "active") continue;

            let currentSymbol = this.input[config.position] || "ε";
            let stackTop = config.stack[config.stack.length - 1];

            // 🔹 Get possible transitions
            let moves = this.pda.getTransitions(config.state, currentSymbol, stackTop);

            if (moves.length === 0) {
                // Check if we can accept by final state right now (input consumed + accept state)
                if (config.position >= this.input.length &&
                    this.pda.isAccepting(config.state)) {
                    config.status = "accepted";
                } else {
                    // This configuration has no valid transitions → mark as rejected
                    config.status = "rejected";
                }
                newConfigurations.push(config);
                continue;
            }

            // 🔹 DPDA mode: only take the first transition (deterministic)
            let movesToProcess = this.mode === "dpda" ? [moves[0]] : moves;

            // 🔹 Branch: create new configuration for EACH transition
            for (let move of movesToProcess) {
                let newConfig = {
                    id: this.nextConfigId++,
                    parentId: config.id,  // 🌳 Track parent for computation tree
                    transitionLabel: `${move.consume ? (this.input[config.position] || 'ε') : 'ε'},${config.stack[config.stack.length-1]}→${move.push}`,
                    state: move.newState,
                    stack: [...config.stack],
                    position: config.position,
                    path: [...config.path],
                    status: "active"
                };

                // Pop stack
                newConfig.stack.pop();

                // Push new symbols (if not ε)
                if (move.push !== "ε") {
                    for (let i = move.push.length - 1; i >= 0; i--) {
                        newConfig.stack.push(move.push[i]);
                    }
                }

                // Consume input if needed
                if (move.consume && newConfig.position < this.input.length) {
                    newConfig.position++;
                }

                // Add to path
                newConfig.path.push(
                    `→ ${move.newState} (push: ${move.push})`
                );

                // 🔹 Check acceptance
                if (newConfig.position >= this.input.length &&
                    this.pda.isAccepting(newConfig.state)) {
                    newConfig.status = "accepted";
                }

                newConfigurations.push(newConfig);
            }
        }

        // ═══════════════════════════════════════════════════════════════
        // 🔹 NPDA Deduplication: merge configs with same (state, pos, stack)
        //    This is a standard NPDA optimization — identical instantaneous
        //    descriptions behave identically, so we only keep one.
        //    Priority: accepted > active > rejected
        // ═══════════════════════════════════════════════════════════════
        if (this.mode === "npda") {
            const statusPriority = { accepted: 3, active: 2, rejected: 1 };
            const bestByKey = new Map();

            for (const cfg of newConfigurations) {
                const key = this.getConfigKey(cfg);
                const existing = bestByKey.get(key);

                if (!existing || (statusPriority[cfg.status] || 0) > (statusPriority[existing.status] || 0)) {
                    bestByKey.set(key, cfg);
                }
            }

            newConfigurations = Array.from(bestByKey.values());
        }

        // 🌳 Record newly created (and surviving) configs in history & accepting list
        for (const cfg of newConfigurations) {
            if (cfg.id >= startingId) {
                // Newly created config — add to computation tree history
                this.configHistory.push({ ...cfg });
            }
            if (cfg.status === "accepted") {
                this.acceptingConfigs.push({ ...cfg });
            }
        }

        this.configurations = newConfigurations;

        // Record this step
        this.recordStep(
            `Step ${this.stepCount} (${newConfigurations.filter(c => c.status === 'active').length} active)`,
            newConfigurations
        );

        // 🔹 Check if done
        let activeConfigs = newConfigurations.filter(c => c.status === "active");

        if (activeConfigs.length === 0) {
            this.finished = true;

            // Final safety dedup on acceptingConfigs (across multiple steps)
            const seen = new Set();
            this.acceptingConfigs = this.acceptingConfigs.filter(c => {
                const key = this.getConfigKey(c);
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            });

            if (this.acceptingConfigs.length > 0) {
                this.recordStep(`Accepted ✅ (${this.acceptingConfigs.length} path(s))`);
            } else {
                this.recordStep("Rejected ❌ (all paths exhausted)");
            }
        }
    }

    // 🔹 Get summary for UI
    getSummary() {
        return {
            totalConfigs: this.configurations.length,
            activeConfigs: this.configurations.filter(c => c.status === "active").length,
            acceptedConfigs: this.configurations.filter(c => c.status === "accepted").length,
            rejectedConfigs: this.configurations.filter(c => c.status === "rejected").length,
            acceptingPaths: this.acceptingConfigs.length
        };
    }

    // 🌳 Get full config history for computation tree
    getConfigHistory() {
        return this.configHistory;
    }
}