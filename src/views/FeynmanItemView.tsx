import { ItemView, WorkspaceLeaf } from "obsidian";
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
                />
            </React.StrictMode>
        );
    }
}
