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

    updateState(fileName: string | null, steps: any[], tree: any[], headings: any[]) {
        this.currentFileName = fileName;
        this.currentSteps = steps;
        this.currentTree = tree;
        this.currentHeadings = headings;
        this.render();
    }

    onStepChange = (step: any) => {
        const leaf = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!leaf) return;

        const editor = (leaf as MarkdownView).editor;
        const line = step.headingLine || step.lineIndex || 0;
        const endLine = step.endLine || line;

        // 1. Scroll to view
        editor.scrollIntoView({ from: { line, ch: 0 }, to: { line, ch: 0 } }, true);

        // 2. Clear old highlights (simple way: remove class from all lines in range)
        // Note: For a more robust way, we'd track the previous range.
        for (let i = 0; i < editor.lineCount(); i++) {
            editor.removeLineClass(i, "wrap", "feynman-active-unit");
        }

        // 3. Add new highlights
        for (let i = line; i <= endLine; i++) {
            editor.addLineClass(i, "wrap", "feynman-active-unit");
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
                    onStepChange={this.onStepChange}
                />
            </React.StrictMode>
        );
    }
}
