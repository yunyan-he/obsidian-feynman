import { Plugin, WorkspaceLeaf } from "obsidian";
import { FeynmanItemView, VIEW_TYPE_FEYNMAN } from "./obsidian-view";

export default class DeepReadFeynmanPlugin extends Plugin {
    async onload() {
        this.registerView(
            VIEW_TYPE_FEYNMAN,
            (leaf) => new FeynmanItemView(leaf)
        );

        // Add ribbon icon (left sidebar)
        this.addRibbonIcon("brain", "DeepRead Feynman", () => {
            this.activateView();
        });

        // Add icon to Markdown view headers
        this.registerEvent(
            this.app.workspace.on("layout-change", () => {
                this.addHeaderButtons();
            })
        );

        this.addHeaderButtons();
    }

    addHeaderButtons() {
        this.app.workspace.iterateAllLeaves((leaf) => {
            if (leaf.view.getViewType() === "markdown") {
                const headerActions = leaf.view.containerEl.querySelector(".view-header-actions");
                if (headerActions && !headerActions.querySelector(".feynman-action-button")) {
                    const btn = headerActions.createEl("a", {
                        cls: "view-action feynman-action-button",
                        attr: { "aria-label": "Open Feynman Learning" }
                    });
                    // Simple brain icon SVG or similar
                    btn.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-brain"><path d="M9.5 2a2.5 2.5 0 0 1 2.5 2.5V10H6.5a2.5 2.5 0 0 1 0-5H7"></path><path d="M14.5 2a2.5 2.5 0 0 0-2.5 2.5V10h5.5a2.5 2.5 0 0 0 0-5H17"></path><path d="M4.403 8.8a2.5 2.5 0 1 0 1.577 4.634"></path><path d="M19.597 8.8a2.5 2.5 0 1 1-1.577 4.634"></path><path d="M4.56 15.5a2.5 2.5 0 1 0 3.94 2.96"></path><path d="M19.44 15.5a2.5 2.5 0 1 1-3.94 2.96"></path><path d="M12 10v4"></path><path d="M12 18v2"></path><path d="M10 14h4"></path></svg>`;
                    btn.onClickEvent(() => {
                        this.activateView();
                    });
                }
            }
        });
    }

    async onunload() {
        // Remove added buttons
        document.querySelectorAll(".feynman-action-button").forEach(el => el.remove());
    }

    async activateView() {
        const { workspace } = this.app;

        let leaf: WorkspaceLeaf | null = null;
        const leaves = workspace.getLeavesOfType(VIEW_TYPE_FEYNMAN);

        if (leaves.length > 0) {
            leaf = leaves[0];
        } else {
            // Open in right split
            leaf = workspace.getRightLeaf(false);
            if (leaf) {
                await leaf.setViewState({ type: VIEW_TYPE_FEYNMAN, active: true });
            }
        }

        if (leaf) {
            workspace.revealLeaf(leaf);
        }
    }
}
