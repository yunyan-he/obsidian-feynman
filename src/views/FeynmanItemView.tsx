import { ItemView, WorkspaceLeaf, MarkdownView, TFile } from "obsidian";
import * as React from "react";
import { Root, createRoot } from "react-dom/client";
import { FeynmanApp } from "../components/FeynmanApp";
import { setFeynmanHighlight } from "../editor/Effects";
import DeepReadFeynmanPlugin from "../main";
import { MarkdownParser } from "../parser/MarkdownParser";
import { UnitSelector } from "../parser/UnitSelector";

export const VIEW_TYPE_FEYNMAN = "feynman-view";

export class FeynmanItemView extends ItemView {
    root: Root | null = null;
    plugin: DeepReadFeynmanPlugin;
    currentFilePath: string | null = null;
    currentSteps: any[] = [];
    currentTree: any[] = [];
    currentHeadings: any[] = [];
    currentContentMap: Record<string, string> = {};
    projectState: any = null;
    isEnabled: boolean = false;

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
        await this.updateStateFromActiveFile();
    }

    async onClose() {
        this.root?.unmount();
    }

    async updateStateFromActiveFile() {
        const activeFile = this.app.workspace.getActiveFile();
        if (activeFile) {
            this.currentFilePath = activeFile.path;
            
            this.isEnabled = this.plugin.settings.enabledPaths.some(p => 
                activeFile.path === p || activeFile.path.startsWith(p + "/")
            );

            if (this.isEnabled) {
                const sections = await MarkdownParser.parseFile(this.app, activeFile);
                const headings = sections.map(s => s.heading);
                const contentMap = sections.reduce((acc, s) => {
                    acc[s.heading.id] = s.content;
                    return acc;
                }, {} as Record<string, string>);

                this.currentSteps = UnitSelector.buildSequence(headings, contentMap, 2);
                this.currentTree = MarkdownParser.buildTree(headings);
                this.currentHeadings = headings;
                this.currentContentMap = contentMap;
                this.projectState = await this.plugin.getProjectState(activeFile);
            } else {
                this.currentSteps = [];
                this.currentTree = [];
                this.currentHeadings = [];
                this.currentContentMap = {};
                this.projectState = null;
            }
        } else {
            this.currentFilePath = null;
            this.isEnabled = false;
            this.projectState = null;
        }
        this.render();
    }

    async updateState(filePath: string | null, steps: any[], tree: any[], headings: any[], contentMap: Record<string, string>, isEnabled: boolean) {
        this.currentFilePath = filePath;
        this.isEnabled = isEnabled;
        this.currentSteps = steps;
        this.currentTree = tree;
        this.currentHeadings = headings;
        this.currentContentMap = contentMap;
        
        const activeFile = filePath ? this.app.vault.getAbstractFileByPath(filePath) : null;
        if (activeFile instanceof TFile) {
            this.projectState = await this.plugin.getProjectState(activeFile);
        } else {
            this.projectState = null;
        }
        
        this.render();
    }

    onStepChange = (step: any) => {
        // ... (existing logic)
        if (!this.currentFilePath) return;

        const leaf = this.app.workspace.getLeavesOfType("markdown").find(l => 
            (l.view as MarkdownView).file?.path === this.currentFilePath
        );

        if (!leaf) return;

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
        const activeFile = this.currentFilePath ? this.app.vault.getAbstractFileByPath(this.currentFilePath) : null;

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
                    isEnabled={this.isEnabled}
                    initialState={this.projectState}
                    onSaveState={(state) => {
                        if (activeFile instanceof TFile) {
                            this.plugin.saveProjectState(activeFile, state);
                        }
                    }}
                />
            </React.StrictMode>
        );
    }
}

