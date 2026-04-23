import { ItemView, WorkspaceLeaf, MarkdownView } from "obsidian";
import * as React from "react";
import { Root, createRoot } from "react-dom/client";
import { FeynmanApp } from "../components/FeynmanApp";

export const VIEW_TYPE_FEYNMAN = "feynman-view";

export class FeynmanItemView extends ItemView {
    root: Root | null = null;
    currentFileName: string | null = null;
    currentSteps: any[] = [];
    currentTree: any[] = [];
    currentHeadings: any[] = [];
    currentContentMap: Record<string, string> = {};

    constructor(leaf: WorkspaceLeaf) {
        super(leaf);
    }

    getViewType() {
        return VIEW_TYPE_FEYNMAN;
    }

    getDisplayText() {
        return "Feynman Learning";
    }

    async onOpen() {
        this.render();
    }

    async onClose() {
        this.root?.unmount();
    }

    updateState(fileName: string | null, steps: any[], tree: any[], headings: any[], contentMap: Record<string, string>) {
        this.currentFileName = fileName;
        this.currentSteps = steps;
        this.currentTree = tree;
        this.currentHeadings = headings;
        this.currentContentMap = contentMap;
        this.render();
    }

    onStepChange = (step: any) => {
        if (!this.currentFileName) return;

        // 1. Find the specific leaf that matches our current file
        const leaf = this.app.workspace.getLeavesOfType("markdown").find(l => 
            (l.view as MarkdownView).file?.basename === this.currentFileName
        );

        if (!leaf) {
            console.log("Feynman: No matching markdown leaf found for", this.currentFileName);
            return;
        }

        const editor = (leaf.view as MarkdownView).editor;
        const lineCount = editor.lineCount();
        
        // 1. Safety Bounds Check
        let line = Math.max(0, Math.min(step.lineIndex ?? 0, lineCount - 1));
        let endLine = Math.max(0, Math.min(step.endLine ?? line, lineCount - 1));

        const lineText = editor.getLine(line);
        console.log(`Feynman [View]: Jumping to line ${line}. Content of that line: "${lineText}"`);

        // 2. Navigation
        editor.setCursor({ line, ch: 0 });
        editor.scrollIntoView({ from: { line, ch: 0 }, to: { line, ch: 0 } }, true);

        // 3. Highlighting
        const anyEditor = editor as any;
        console.log(`Feynman [View]: Highlighting lines ${line} to ${endLine}. Support addLineClass: ${!!anyEditor.addLineClass}`);
        
        // Clean up
        for (let i = 0; i < lineCount; i++) {
            if (anyEditor.removeLineClass) {
                anyEditor.removeLineClass(i, "background", "feynman-active-unit");
                anyEditor.removeLineClass(i, "wrap", "feynman-active-unit");
            }
        }

        // Apply new highlights
        if (anyEditor.addLineClass) {
            console.log(`Feynman [View]: Applying background class to ${endLine - line + 1} lines.`);
            for (let i = line; i <= endLine; i++) {
                anyEditor.addLineClass(i, "background", "feynman-active-unit");
                anyEditor.addLineClass(i, "wrap", "feynman-active-unit");
            }
        } else {
            console.warn(`Feynman [View]: addLineClass NOT supported. Falling back to selection.`);
            // Fallback: Safe Selection
            const lastLineContent = editor.getLine(endLine);
            editor.setSelection(
                { line, ch: 0 }, 
                { line: endLine, ch: lastLineContent.length }
            );
        }
    };

    render() {
        const container = this.containerEl.children[1];
        if (!this.root) {
            container.empty();
            this.root = createRoot(container);
        }
        this.root.render(
            <React.StrictMode>
                <FeynmanApp 
                    fileName={this.currentFileName} 
                    steps={this.currentSteps} 
                    tree={this.currentTree}
                    headings={this.currentHeadings}
                    contentMap={this.currentContentMap}
                    onStepChange={this.onStepChange}
                />
            </React.StrictMode>
        );
    }
}
