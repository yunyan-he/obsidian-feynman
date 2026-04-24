import { ItemView, WorkspaceLeaf, MarkdownView } from "obsidian";
import * as React from "react";
import { Root, createRoot } from "react-dom/client";
import { FeynmanApp } from "../components/FeynmanApp";
import { setFeynmanHighlight } from "../editor/Effects";

export const VIEW_TYPE_FEYNMAN = "feynman-view";

export class FeynmanItemView extends ItemView {
    root: Root | null = null;
    settings: any;
    currentFileName: string | null = null;
    currentSteps: any[] = [];
    currentTree: any[] = [];
    currentHeadings: any[] = [];
    currentContentMap: Record<string, string> = {};

    constructor(leaf: WorkspaceLeaf, settings: any) {
        super(leaf);
        this.settings = settings;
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

        // 3. Highlighting (Native CM6 Dispatch)
        const anyEditor = editor as any;
        const cm = anyEditor.cm || anyEditor.editor?.cm;
        
        console.log(`Feynman [Debug]: setFeynmanHighlight type: ${typeof setFeynmanHighlight}`);
        
        // CM6 effects are often objects with an .of() method
        const isEffectValid = setFeynmanHighlight && (typeof setFeynmanHighlight === "function" || typeof (setFeynmanHighlight as any).of === "function");

        if (cm && cm.dispatch && isEffectValid) {
            console.log(`Feynman [View]: Dispatching native CM6 highlight for lines ${line}-${endLine}`);
            cm.dispatch({
                effects: (setFeynmanHighlight as any).of({ from: line, to: endLine })
            });
        } else {
            console.warn("Feynman [View]: Could not dispatch highlight. CM6:", !!cm, "Effect:", !!isEffectValid);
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
                    settings={this.settings}
                />
            </React.StrictMode>
        );
    }
}
