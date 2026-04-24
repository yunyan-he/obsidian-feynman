import { ItemView, WorkspaceLeaf, MarkdownView, TFile } from "obsidian";
import * as React from "react";
import { Root, createRoot } from "react-dom/client";
import { FeynmanApp } from "../components/FeynmanApp";
import { setFeynmanHighlight } from "../editor/Effects";
import DeepReadFeynmanPlugin from "../main";

export const VIEW_TYPE_FEYNMAN = "feynman-view";

export class FeynmanItemView extends ItemView {
    root: Root | null = null;
    plugin: DeepReadFeynmanPlugin;
    currentFilePath: string | null = null;
    currentSteps: any[] = [];
    currentTree: any[] = [];
    currentHeadings: any[] = [];
    currentContentMap: Record<string, string> = {};

    constructor(leaf: WorkspaceLeaf, plugin: DeepReadFeynmanPlugin) {
        super(leaf);
        this.plugin = plugin;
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

    updateState(filePath: string | null, steps: any[], tree: any[], headings: any[], contentMap: Record<string, string>) {
        this.currentFilePath = filePath;
        this.currentSteps = steps;
        this.currentTree = tree;
        this.currentHeadings = headings;
        this.currentContentMap = contentMap;
        this.render();
    }

    onStepChange = (step: any) => {
        if (!this.currentFilePath) return;

        // Find the specific leaf that matches our current file path
        const leaf = this.app.workspace.getLeavesOfType("markdown").find(l => 
            (l.view as MarkdownView).file?.path === this.currentFilePath
        );

        if (!leaf) {
            console.log("Feynman: No matching markdown leaf found for", this.currentFilePath);
            return;
        }

        const editor = (leaf.view as MarkdownView).editor;
        const lineCount = editor.lineCount();
        
        let line = Math.max(0, Math.min(step.lineIndex ?? 0, lineCount - 1));
        let endLine = Math.max(0, Math.min(step.endLine ?? line, lineCount - 1));

        editor.setCursor({ line, ch: 0 });
        editor.scrollIntoView({ from: { line, ch: 0 }, to: { line, ch: 0 } }, true);

        const anyEditor = editor as any;
        const cm = anyEditor.cm || anyEditor.editor?.cm;
        
        const isEffectValid = setFeynmanHighlight && (typeof setFeynmanHighlight === "function" || typeof (setFeynmanHighlight as any).of === "function");

        if (cm && cm.dispatch && isEffectValid) {
            cm.dispatch({
                effects: (setFeynmanHighlight as any).of({ from: line, to: endLine })
            });
        }
    };

    render() {
        const container = this.containerEl.children[1];
        if (!this.root) {
            container.empty();
            this.root = createRoot(container);
        }

        const fileName = this.currentFilePath ? this.currentFilePath.split("/").pop()?.replace(/\.md$/, "") || null : null;
        const initialState = this.currentFilePath ? this.plugin.settings.projects[this.currentFilePath] : null;

        this.root.render(
            <React.StrictMode>
                <FeynmanApp 
                    key={this.currentFilePath || "empty"}
                    fileName={fileName} 
                    steps={this.currentSteps} 
                    tree={this.currentTree}
                    headings={this.currentHeadings}
                    contentMap={this.currentContentMap}
                    onStepChange={this.onStepChange}
                    settings={this.plugin.settings}
                    initialState={initialState}
                    onSaveState={(state) => {
                        if (this.currentFilePath) {
                            this.plugin.saveProjectState(this.currentFilePath, state);
                        }
                    }}
                />
            </React.StrictMode>
        );
    }
}

