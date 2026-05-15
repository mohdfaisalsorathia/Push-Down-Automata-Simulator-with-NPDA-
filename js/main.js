// Import modules
import { createPDA } from "./pda.js";
import { Simulator } from "./simulator.js";
import { updateUI, resetUI, updateComputationTree } from "./ui.js";
import { generateFullExplanation } from "./explainer.js";
import { generateTransitionDiagram } from "./diagram.js";

// 🧠 Current mode: "dpda" or "npda"
let currentMode = "dpda";

// 🧠 Predefined Examples — keyed by mode
const examples = {
    dpda: {
        anbn: {
            label: "aⁿbⁿ (n ≥ 1)",
            states: "q0,q1,q2",
            inputSymbols: "a,b",
            stackSymbols: "A,Z",
            startState: "q0",
            acceptStates: "q2",
            initialStack: "Z",
            transitions: `q0,a,Z -> q0,AZ
q0,a,A -> q0,AA
q0,b,A -> q1,ε
q1,b,A -> q1,ε
q1,ε,Z -> q2,Z`,
            inputString: "aaabbb"
        },

        parentheses: {
            label: "Balanced Parentheses",
            states: "q0,q1",
            inputSymbols: "(,)",
            stackSymbols: "X,Z",
            startState: "q0",
            acceptStates: "q1",
            initialStack: "Z",
            transitions: `q0,(,Z -> q0,XZ
q0,(,X -> q0,XX
q0,),X -> q0,ε
q0,ε,Z -> q1,Z`,
            inputString: "(()())"
        },

        anb2n: {
            label: "aⁿb²ⁿ (double b's)",
            states: "q0,q1,q2",
            inputSymbols: "a,b",
            stackSymbols: "A,Z",
            startState: "q0",
            acceptStates: "q2",
            initialStack: "Z",
            transitions: `q0,a,Z -> q0,AAZ
q0,a,A -> q0,AAA
q0,b,A -> q1,ε
q1,b,A -> q1,ε
q1,ε,Z -> q2,Z`,
            inputString: "aabbbb"
        },

        equalAB: {
            label: "Equal a's and b's (ordered)",
            states: "q0,q1,q2,q3",
            inputSymbols: "a,b",
            stackSymbols: "A,B,Z",
            startState: "q0",
            acceptStates: "q3",
            initialStack: "Z",
            transitions: `q0,a,Z -> q1,AZ
q1,a,A -> q1,AA
q1,b,A -> q2,ε
q2,b,A -> q2,ε
q2,ε,Z -> q3,Z`,
            inputString: "aaaabbbb"
        },

        zeroOneStar: {
            label: "0ⁿ1ⁿ (binary)",
            states: "q0,q1,q2",
            inputSymbols: "0,1",
            stackSymbols: "X,Z",
            startState: "q0",
            acceptStates: "q2",
            initialStack: "Z",
            transitions: `q0,0,Z -> q0,XZ
q0,0,X -> q0,XX
q0,1,X -> q1,ε
q1,1,X -> q1,ε
q1,ε,Z -> q2,Z`,
            inputString: "000111"
        },

        nestedBrackets: {
            label: "Nested Brackets [ ]",
            states: "q0,q1",
            inputSymbols: "[,]",
            stackSymbols: "B,Z",
            startState: "q0",
            acceptStates: "q1",
            initialStack: "Z",
            transitions: `q0,[,Z -> q0,BZ
q0,[,B -> q0,BB
q0,],B -> q0,ε
q0,ε,Z -> q1,Z`,
            inputString: "[[[][]]]"
        }
    },

    npda: {
        palindrome: {
            label: "Even Palindrome (wwᴿ)",
            states: "q0,q1,q2",
            inputSymbols: "a,b",
            stackSymbols: "A,B,Z",
            startState: "q0",
            acceptStates: "q2",
            initialStack: "Z",
            transitions: `q0,a,Z -> q0,AZ
q0,b,Z -> q0,BZ
q0,a,A -> q0,AA
q0,a,B -> q0,AB
q0,b,A -> q0,BA
q0,b,B -> q0,BB
q0,ε,Z -> q1,Z
q0,ε,A -> q1,A
q0,ε,B -> q1,B
q1,a,A -> q1,ε
q1,b,B -> q1,ε
q1,ε,Z -> q2,Z`,
            inputString: "abba"
        },

        anbn: {
            label: "aⁿbⁿ (NPDA)",
            states: "q0,q1,q2",
            inputSymbols: "a,b",
            stackSymbols: "A,Z",
            startState: "q0",
            acceptStates: "q2",
            initialStack: "Z",
            transitions: `q0,a,Z -> q0,AZ
q0,a,A -> q0,AA
q0,b,A -> q1,ε
q1,b,A -> q1,ε
q1,ε,Z -> q2,Z`,
            inputString: "aaabbb"
        },

        wcwr: {
            label: "Odd Palindrome (wcwᴿ)",
            states: "q0,q1,q2",
            inputSymbols: "a,b,c",
            stackSymbols: "A,B,Z",
            startState: "q0",
            acceptStates: "q2",
            initialStack: "Z",
            transitions: `q0,a,Z -> q0,AZ
q0,b,Z -> q0,BZ
q0,a,A -> q0,AA
q0,a,B -> q0,AB
q0,b,A -> q0,BA
q0,b,B -> q0,BB
q0,c,Z -> q1,Z
q0,c,A -> q1,A
q0,c,B -> q1,B
q1,a,A -> q1,ε
q1,b,B -> q1,ε
q1,ε,Z -> q2,Z`,
            inputString: "abcba"
        },

        aibjNotEqual: {
            label: "aⁱbʲ (i ≠ j)",
            states: "q0,q1,q2,q3,q4,q5",
            inputSymbols: "a,b",
            stackSymbols: "A,Z",
            startState: "q0",
            acceptStates: "q3,q5",
            initialStack: "Z",
            transitions: `q0,a,Z -> q1,AZ
q0,b,Z -> q4,Z
q1,a,A -> q1,AA
q1,a,Z -> q1,AZ
q1,b,A -> q2,ε
q2,b,A -> q2,ε
q2,ε,Z -> q3,Z
q2,ε,A -> q3,A
q1,ε,A -> q3,A
q4,b,Z -> q4,Z
q4,ε,Z -> q5,Z`,
            inputString: "aabbb"
        },

        anbm_nLEm: {
            label: "aⁿbᵐ (n ≤ m ≤ 2n)",
            states: "q0,q1,q2,q3",
            inputSymbols: "a,b",
            stackSymbols: "A,Z",
            startState: "q0",
            acceptStates: "q3",
            initialStack: "Z",
            transitions: `q0,a,Z -> q0,AZ
q0,a,A -> q0,AA
q0,b,A -> q1,ε
q0,b,A -> q2,A
q1,b,A -> q1,ε
q1,b,A -> q2,A
q2,b,A -> q2,ε
q2,ε,Z -> q3,Z`,
            inputString: "aabbb"
        },

        equalABany: {
            label: "Equal a's & b's (any order)",
            states: "q0,q1",
            inputSymbols: "a,b",
            stackSymbols: "A,B,Z",
            startState: "q0",
            acceptStates: "q1",
            initialStack: "Z",
            transitions: `q0,a,Z -> q0,AZ
q0,a,A -> q0,AA
q0,a,B -> q0,ε
q0,b,Z -> q0,BZ
q0,b,B -> q0,BB
q0,b,A -> q0,ε
q0,ε,Z -> q1,Z`,
            inputString: "ababba"
        }
    }
};

let simulator = null;

// ⚙️ Mode toggle handler
function initModeToggle() {
    const toggleBtns = document.querySelectorAll('.toggle-btn');
    toggleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            toggleBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentMode = btn.dataset.mode;
            populateExampleDropdown();
            updateModeIndicator();
            updateTreeVisibility();
            // Reset the form when switching modes
            resetForm();
        });
    });
}

// 🌳 Show/hide computation tree based on mode
function updateTreeVisibility() {
    const treeSection = document.getElementById('computationTreeSection');
    if (treeSection) {
        treeSection.style.display = currentMode === 'npda' ? 'block' : 'none';
    }
}

// 🔹 Populate the example dropdown based on current mode
function populateExampleDropdown() {
    const select = document.getElementById("exampleSelect");
    select.innerHTML = '<option value="">-- Select Example --</option>';

    const modeExamples = examples[currentMode];
    for (let key in modeExamples) {
        let option = document.createElement("option");
        option.value = key;
        option.textContent = modeExamples[key].label;
        select.appendChild(option);
    }
}

// 🔹 Update the mode indicator text in the simulation panel
function updateModeIndicator() {
    const modeLabel = document.getElementById("modeLabel");
    if (modeLabel) {
        modeLabel.textContent = currentMode === "dpda" ? "DPDA" : "NPDA";
    }

    const simTitle = document.getElementById("simTitle");
    if (simTitle) {
        simTitle.textContent = `${currentMode.toUpperCase()} Simulation`;
    }
}

// 🔹 Reset form fields
function resetForm() {
    document.getElementById("states").value = "";
    document.getElementById("inputSymbols").value = "";
    document.getElementById("stackSymbols").value = "";
    document.getElementById("startState").value = "";
    document.getElementById("acceptStates").value = "";
    document.getElementById("initialStack").value = "";
    document.getElementById("transitions").value = "";
    document.getElementById("inputString").value = "";
    document.getElementById("exampleSelect").value = "";
    resetSimulation();
}

// 🔹 Reset the simulation state & UI
function resetSimulation() {
    simulator = null;
    resetUI();
    document.getElementById("nextBtn").disabled = false;
    document.getElementById("explainBtn").disabled = true;
}

// ⚙️ Dropdown Selection Handler
document.getElementById("exampleSelect").addEventListener("change", (e) => {
    let selected = e.target.value;
    let modeExamples = examples[currentMode];

    if (!selected || !modeExamples[selected]) return;

    let ex = modeExamples[selected];

    document.getElementById("states").value = ex.states;
    document.getElementById("inputSymbols").value = ex.inputSymbols;
    document.getElementById("stackSymbols").value = ex.stackSymbols;
    document.getElementById("startState").value = ex.startState;
    document.getElementById("acceptStates").value = ex.acceptStates;
    document.getElementById("initialStack").value = ex.initialStack;
    document.getElementById("transitions").value = ex.transitions;
    document.getElementById("inputString").value = ex.inputString;

    // 📈 Render transition diagram immediately on example selection
    renderTransitionDiagram();
});

// 🔹 Helper: parse comma-separated values
function parseList(input) {
    return input.split(",").map(x => x.trim()).filter(x => x.length > 0);
}

// 🔹 Parse transitions from textarea (FIXED: supports multiple transitions per key for NPDA)
function parseTransitions(text) {
    let lines = text.split("\n");
    let transitions = {};

    lines.forEach(line => {
        if (!line.trim()) return;

        // Example: q0,a,Z -> q0,AZ
        let parts = line.split("->");
        if (parts.length !== 2) return;

        let left = parts[0].trim();
        let right = parts[1].trim();

        let [state, input, stackTop] = left.split(",");
        let [newState, stackPush] = right.split(",");

        let key = `${state.trim()},${input.trim()},${stackTop.trim()}`;

        let move = {
            newState: newState.trim(),
            push: stackPush.trim()
        };

        // 🔹 FIX: Build an array of transitions per key (supports nondeterminism)
        if (!transitions[key]) {
            transitions[key] = [];
        }
        transitions[key].push(move);
    });

    return transitions;
}

// 🔹 START BUTTON
document.getElementById("startBtn").addEventListener("click", () => {

    let states = parseList(document.getElementById("states").value);
    let inputSymbols = parseList(document.getElementById("inputSymbols").value);
    let stackSymbols = parseList(document.getElementById("stackSymbols").value);
    let startState = document.getElementById("startState").value.trim();
    let acceptStates = parseList(document.getElementById("acceptStates").value);
    let initialStack = document.getElementById("initialStack").value.trim();
    let transitionsText = document.getElementById("transitions").value;
    let inputString = document.getElementById("inputString").value.trim();

    let transitions = parseTransitions(transitionsText);

    // Create PDA object
    let pda = createPDA({
        states,
        inputSymbols,
        stackSymbols,
        startState,
        acceptStates,
        initialStack,
        transitions
    });

    // Create simulator with current mode
    simulator = new Simulator(pda, inputString, currentMode);

    // Initialize UI
    updateUI(simulator.getCurrentStep());

    // 🌳 Initialize computation tree (NPDA only)
    if (currentMode === 'npda') {
        updateComputationTree(simulator);
    }

    // 📈 Render transition diagram
    renderTransitionDiagram();
});


// 🔹 NEXT STEP BUTTON
document.getElementById("nextBtn").addEventListener("click", () => {
    if (!simulator || simulator.finished) return;

    simulator.nextStep();
    updateUI(simulator.getCurrentStep());

    // 🌳 Update computation tree (NPDA only)
    if (currentMode === 'npda' && simulator) {
        updateComputationTree(simulator);
    }

    if (simulator.finished) {
        document.getElementById("nextBtn").disabled = true;
        // 🤖 Enable AI Explain button when simulation is done
        document.getElementById("explainBtn").disabled = false;
    }
});


// 🔹 RESET BUTTON
document.getElementById("resetBtn").addEventListener("click", () => {
    resetSimulation();
});

// ─── 🤖 AI EXPLANATION SYSTEM ────────────────────────────────────────

// Simple markdown-to-HTML renderer (no external libs needed)
function renderMarkdown(md) {
    let html = md;

    // Split into sections by horizontal rules
    const sections = html.split(/\n---\n/);

    let rendered = sections.map(section => {
        let s = section.trim();
        if (!s) return '';

        // Headers
        s = s.replace(/^### (.+)$/gm, '<h3>$1</h3>');
        s = s.replace(/^## (.+)$/gm, '<h2>$1</h2>');
        s = s.replace(/^# (.+)$/gm, '<h1>$1</h1>');

        // Bold
        s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

        // Inline code
        s = s.replace(/`([^`]+)`/g, '<code>$1</code>');

        // Blockquotes
        s = s.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');
        // Merge adjacent blockquotes
        s = s.replace(/<\/blockquote>\n<blockquote>/g, '<br>');

        // Unordered lists
        s = s.replace(/^- (.+)$/gm, '<li>$1</li>');
        s = s.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

        // Tables
        s = s.replace(/^\|(.+)\|$/gm, (match) => {
            return match;
        });

        // Handle markdown tables
        const tableRegex = /(\|.+\|\n)(\|[-| :]+\|\n)((?:\|.+\|\n?)+)/g;
        s = s.replace(tableRegex, (match, header, separator, body) => {
            const headerCells = header.trim().split('|').filter(c => c.trim());
            const bodyCells = body.trim().split('\n').map(row =>
                row.split('|').filter(c => c.trim())
            );

            let table = '<table><thead><tr>';
            headerCells.forEach(cell => {
                table += `<th>${cell.trim()}</th>`;
            });
            table += '</tr></thead><tbody>';
            bodyCells.forEach(row => {
                table += '<tr>';
                row.forEach(cell => {
                    table += `<td>${cell.trim()}</td>`;
                });
                table += '</tr>';
            });
            table += '</tbody></table>';
            return table;
        });

        // Paragraphs: wrap remaining lines
        s = s.replace(/^(?!<[hulbtH]|$)(.+)$/gm, '<p>$1</p>');

        return `<div class="explain-section">${s}</div>`;
    }).filter(s => s).join('\n');

    return rendered;
}

// Open the explanation modal
function openExplainModal() {
    const modal = document.getElementById('explainModal');
    const content = document.getElementById('explainContent');

    // Show loading state
    content.innerHTML = `
        <div class="explain-loading">
            <div class="explain-loading-spinner"></div>
            <p>Analyzing PDA logic...</p>
        </div>
    `;

    modal.classList.add('active');

    // Generate explanation after a brief delay (for loading effect)
    setTimeout(() => {
        if (!simulator || !simulator.pda) return;

        const inputString = document.getElementById('inputString').value.trim();
        const explanation = generateFullExplanation(
            simulator.pda,
            simulator,
            inputString,
            currentMode
        );

        content.innerHTML = renderMarkdown(explanation);
    }, 600);
}

// Close the explanation modal
function closeExplainModal() {
    const modal = document.getElementById('explainModal');
    modal.classList.remove('active');
}

// 🤖 AI EXPLAIN BUTTON
document.getElementById('explainBtn').addEventListener('click', () => {
    if (!simulator || !simulator.finished) return;
    openExplainModal();
});

// Close modal button
document.getElementById('closeExplainBtn').addEventListener('click', closeExplainModal);

// Close modal on overlay click
document.getElementById('explainModal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
        closeExplainModal();
    }
});

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeExplainModal();
    }
});

// 🔹 Initialize on page load
window.addEventListener("DOMContentLoaded", () => {
    initModeToggle();
    populateExampleDropdown();
    updateModeIndicator();
    updateTreeVisibility();
});

// ─── 📈 TRANSITION DIAGRAM SYSTEM ───────────────────────────────────────────

function renderTransitionDiagram() {
    const container = document.getElementById('transitionDiagram');
    if (!container) return;

    const states = document.getElementById('states').value.trim();
    const startState = document.getElementById('startState').value.trim();
    const acceptStates = document.getElementById('acceptStates').value.trim();
    const transitions = document.getElementById('transitions').value.trim();

    if (!states || !startState || !transitions) {
        container.innerHTML = '<p style="color: #999; text-align: center; padding: 20px;">Select an example or define a PDA to see its transition diagram</p>';
        return;
    }

    const svgMarkup = generateTransitionDiagram({
        states,
        startState,
        acceptStates,
        transitions
    });

    container.innerHTML = svgMarkup;
}