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
        const line = step.lineIndex ?? 0;
        const endLine = step.endLine ?? line;

        // 2. Navigation
        // Set cursor to start and scroll only to the start line to keep it in the upper-middle
        editor.setCursor({ line, ch: 0 });
        editor.scrollIntoView({ from: { line, ch: 0 }, to: { line, ch: 0 } }, true);

        // 3. Highlighting (Line Class)
        const anyEditor = editor as any;
        
        // Clean up ALL previous highlights in this editor
        for (let i = 0; i < editor.lineCount(); i++) {
            if (anyEditor.removeLineClass) {
                anyEditor.removeLineClass(i, "wrap", "feynman-active-unit");
            }
        }

        // Apply new highlights
        if (anyEditor.addLineClass) {
            for (let i = line; i <= endLine; i++) {
                anyEditor.addLineClass(i, "wrap", "feynman-active-unit");
            }
        } else {
            // Fallback: Use selection if LineClass is not supported
            editor.setSelection({ line, ch: 0 }, { line: endLine, ch: 999 });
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
