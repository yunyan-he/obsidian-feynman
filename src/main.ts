import { Plugin, TFile, WorkspaceLeaf, MarkdownView } from "obsidian";
import { FeynmanItemView, VIEW_TYPE_FEYNMAN } from "./views/FeynmanItemView";
import { MarkdownParser } from "./parser/MarkdownParser";
import { UnitSelector } from "./parser/UnitSelector";
import { feynmanHighlightField } from "./editor/HighlightExtension";

export default class DeepReadFeynmanPlugin extends Plugin {
    async onload() {
        this.registerEditorExtension(feynmanHighlightField);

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

        // Listen for file changes to update sidebar content
        this.registerEvent(
            this.app.workspace.on("active-leaf-change", () => {
                this.updateSidebarContent();
                this.addHeaderButtons();
            })
        );

        this.addHeaderButtons();
        this.updateSidebarContent();
    }

    async updateSidebarContent() {
        const activeFile = this.app.workspace.getActiveFile();
        if (!activeFile) {
            this.syncView(null, [], [], [], {});
            return;
        }

        const sections = await MarkdownParser.parseFile(this.app, activeFile);
        const headings = sections.map(s => s.heading);
        const contentMap = sections.reduce((acc, s) => {
            acc[s.heading.id] = s.content;
            return acc;
        }, {} as Record<string, string>);

        // Default to level 2 for units for now
        const steps = UnitSelector.buildSequence(headings, contentMap, 2);
        const tree = MarkdownParser.buildTree(headings);
        
        this.syncView(activeFile.basename, steps, tree, headings, contentMap);
    }

    syncView(fileName: string | null, steps: any[], tree: any[], headings: any[], contentMap: Record<string, string>) {
        const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_FEYNMAN);
        leaves.forEach((l) => {
            if (l.view instanceof FeynmanItemView) {
                l.view.updateState(fileName, steps, tree, headings, contentMap);
            }
        });
    }

    addHeaderButtons() {
        this.app.workspace.iterateAllLeaves((leaf) => {
            if (leaf.view.getViewType() === "markdown") {
                // Target the title container to place icon next to filename
                const titleContainer = leaf.view.containerEl.querySelector(".view-header-title-container");
                if (titleContainer && !titleContainer.querySelector(".feynman-action-button")) {
                    const btn = titleContainer.createEl("a", {
                        cls: "view-action feynman-action-button",
                        attr: { "aria-label": "Open Feynman Learning" }
                    });
                    btn.style.marginLeft = "10px";
                    btn.style.display = "inline-flex";
                    btn.style.verticalAlign = "middle";
                    
                    btn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-brain"><path d="M9.5 2a2.5 2.5 0 0 1 2.5 2.5V10H6.5a2.5 2.5 0 0 1 0-5H7"></path><path d="M14.5 2a2.5 2.5 0 0 0-2.5 2.5V10h5.5a2.5 2.5 0 0 0 0-5H17"></path><path d="M4.403 8.8a2.5 2.5 0 1 0 1.577 4.634"></path><path d="M19.597 8.8a2.5 2.5 0 1 1-1.577 4.634"></path><path d="M4.56 15.5a2.5 2.5 0 1 0 3.94 2.96"></path><path d="M19.44 15.5a2.5 2.5 0 1 1-3.94 2.96"></path><path d="M12 10v4"></path><path d="M12 18v2"></path><path d="M10 14h4"></path></svg>`;
                    btn.onClickEvent((e) => {
                        e.preventDefault();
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
