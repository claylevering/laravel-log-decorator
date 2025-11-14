import * as vscode from 'vscode';

// A subtle decoration to indicate a "hoverable" line
const jsonContextDecoration = vscode.window.createTextEditorDecorationType({
    // A subtle green wavy underline is a common convention for "more info here"
    textDecoration: 'underline wavy rgba(80, 200, 80, 0.7)'
});

// This function now ONLY applies the underline. Much simpler.
function updateDecorations(editor: vscode.TextEditor) {
    if (!editor || !editor.document.fileName.endsWith('.log')) {
        return;
    }

    const doc = editor.document;
    const decorations: vscode.DecorationOptions[] = [];
    const logRegex = /^(.*?)\s*(\{.*\}|\[.*\])\s*$/;

    for (let lineNum = 0; lineNum < doc.lineCount; lineNum++) {
        const line = doc.lineAt(lineNum);

        // --- MODIFICATION START ---

        // 1. Store the match result
        const match = line.text.match(logRegex);

        // 2. Check for the match and the JSON group
        if (match && match[2]) {
            const jsonString = match[2];

            // 3. Find the start and end character positions of the JSON string
            const startChar = line.text.indexOf(jsonString);
            const endChar = startChar + jsonString.length;

            // 4. Create new Position and Range objects
            const startPos = new vscode.Position(lineNum, startChar);
            const endPos = new vscode.Position(lineNum, endChar);
            const decorationRange = new vscode.Range(startPos, endPos);

            // 5. Push the new, specific range
            decorations.push({ range: decorationRange });
        }
        // --- MODIFICATION END ---
    }

    editor.setDecorations(jsonContextDecoration, decorations);
}

// Main activation function
export function activate(context: vscode.ExtensionContext) {
    let activeEditor = vscode.window.activeTextEditor;

    // --- 1. The Hover Provider ---
    // This is the core of the new solution.
    const hoverProvider = vscode.languages.registerHoverProvider(['log', 'plaintext'], {
        provideHover(document, position, token) {
            const line = document.lineAt(position.line);
            const logRegex = /^(.*?)\s*(\{.*\}|\[.*\])\s*$/;
            const match = line.text.match(logRegex);

            // If the hovered line matches our regex...
            if (match && match[2]) {
                try {
                    const jsonString = match[2].trim();
                    const jsonObject = JSON.parse(jsonString);
                    const prettyJson = JSON.stringify(jsonObject, null, 2);

                    // Create a markdown string with a JSON code block for the hover
                    const markdown = new vscode.MarkdownString();
                    markdown.appendCodeblock(prettyJson, 'json');

                    // Return the Hover object
                    return new vscode.Hover(markdown, line.range);
                } catch (e) {
                    return null; // Invalid JSON, do nothing
                }
            }
            return null;
        }
    });

    // --- 2. Event Listeners to apply the underline ---
    // These are the same as before, but call the simpler updateDecorations function.

    if (activeEditor) {
        updateDecorations(activeEditor);
    }

    context.subscriptions.push(
        hoverProvider,

        vscode.window.onDidChangeActiveTextEditor((editor) => {
            activeEditor = editor;
            if (editor) {
                updateDecorations(editor);
            }
        }),

        vscode.workspace.onDidChangeTextDocument((event) => {
            if (activeEditor && event.document === activeEditor.document) {
                updateDecorations(activeEditor);
            }
        })
    );
}

export function deactivate() {}
