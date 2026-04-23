import { ItemView, WorkspaceLeaf } from "obsidian";
import * as React from "react";
import { Root, createRoot } from "react-dom/client";
import { FeynmanView } from "./view";

export const VIEW_TYPE_FEYNMAN = "feynman-view";

export class FeynmanItemView extends ItemView {
    root: Root | null = null;
    currentFileName: string | null = null;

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

    updateFileName(fileName: string | null) {
        this.currentFileName = fileName;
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
                <FeynmanView fileName={this.currentFileName} />
            </React.StrictMode>
        );
    }
}
