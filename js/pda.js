 // PDA Factory
export function createPDA(config) {
    return new PDA(config);
}

class PDA {
    constructor({ states, inputSymbols, stackSymbols, startState, acceptStates, initialStack, transitions }) {
        this.states = states;
        this.inputSymbols = inputSymbols;
        this.stackSymbols = stackSymbols;
        this.startState = startState;
        this.acceptStates = acceptStates;
        this.initialStack = initialStack;

        // transitions: map of key -> array of possible moves
        // key format: "state,input,stackTop"
        // value: [{ newState, push }]
        this.transitions = this.normalizeTransitions(transitions);
    }

    // 🔹 Convert single transitions into array form (for future N-PDA support)
    normalizeTransitions(transitions) {
        const map = {};

        for (let key in transitions) {
            if (!map[key]) map[key] = [];

            // allow either single object or array
            if (Array.isArray(transitions[key])) {
                map[key].push(...transitions[key]);
            } else {
                map[key].push(transitions[key]);
            }
        }

        return map;
    }

    // 🔹 Get possible transitions
    getTransitions(state, inputSymbol, stackTop) {
        const key = `${state},${inputSymbol},${stackTop}`;
        const epsilonKey = `${state},ε,${stackTop}`;

        let moves = [];

        // exact match (consume input)
        if (this.transitions[key]) {
            moves.push(...this.transitions[key].map(t => ({
                ...t,
                consume: true
            })));
        }

        // epsilon transition (no input consumed)
        if (this.transitions[epsilonKey]) {
            moves.push(...this.transitions[epsilonKey].map(t => ({
                ...t,
                consume: false
            })));
        }

        return moves;
    }

    // 🔹 Acceptance check (by final state)
    isAccepting(state) {
        return this.acceptStates.includes(state);
    }
}