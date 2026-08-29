import { Plugin, TFile, WorkspaceLeaf, MarkdownView, App, PluginSettingTab, Setting } from "obsidian";
import { FeynmanItemView, VIEW_TYPE_FEYNMAN } from "./views/FeynmanItemView";
import { MarkdownParser } from "./parser/MarkdownParser";
import { UnitSelector } from "./parser/UnitSelector";
import { feynmanHighlightField } from "./editor/HighlightExtension";
import { AttemptRecord } from "./types";
import { MetadataManager } from "./persistence/MetadataManager";
import { PROVIDER_PRESETS } from "./api/LLMClient";

export interface ProjectState {
    currentStepIndex: number;
    chosenLevel: number | null;
    attempts: AttemptRecord[];
    unitKeyPoints: Record<string, string[]>;
    archives?: { date: number; attempts: AttemptRecord[] }[];
    lastUpdated: number;
    clearedSteps?: number;
}

export interface DeepReadFeynmanSettings {
    provider: string;
    apiKey: string;
    baseUrl: string;
    model: string;
    language: "en" | "zh";
    enabledPaths: string[];
    projects: Record<string, ProjectState>;
}

const DEFAULT_SETTINGS: DeepReadFeynmanSettings = {
    provider: "openrouter",
    apiKey: "",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "openai/gpt-oss-120b:free",
    language: "en",
    enabledPaths: [],
    projects: {}
};

export default class DeepReadFeynmanPlugin extends Plugin {
    settings!: DeepReadFeynmanSettings;
    isLoaded: boolean = false;

    async onload() {
        await this.loadSettings();
        this.isLoaded = true;

        this.registerEditorExtension(feynmanHighlightField);

        this.registerView(
            VIEW_TYPE_FEYNMAN,
            (leaf) => new FeynmanItemView(leaf, this)
        );

        // Add ribbon icon (left sidebar)
        this.addRibbonIcon("brain", "Feynman Gate", () => {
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

        // Register file menu for opt-in
        this.registerEvent(
            this.app.workspace.on("file-menu", (menu, file) => {
                const isEnabled = this.settings.enabledPaths.includes(file.path);
                
                menu.addItem((item) => {
                    item.setTitle(isEnabled ? (this.settings.language === "zh" ? "取消费曼学习" : "Stop Feynman Learning") : (this.settings.language === "zh" ? "开始费曼学习" : "Start Feynman Learning"))
                        .setIcon("brain")
                        .onClick(async () => {
                            if (isEnabled) {
                                this.settings.enabledPaths = this.settings.enabledPaths.filter(p => p !== file.path);
                            } else {
                                this.settings.enabledPaths.push(file.path);
                            }
                            await this.saveSettings();
                            this.updateSidebarContent();
                        });
                });
            })
        );

        // Listen for file and folder renames to keep data synced
        this.registerEvent(
            this.app.vault.on("rename", async (file, oldPath) => {
                let changed = false;

                // Update enabledPaths
                this.settings.enabledPaths = this.settings.enabledPaths.map(p => {
                    if (p === oldPath) {
                        changed = true;
                        return file.path;
                    }
                    if (p.startsWith(oldPath + "/")) {
                        changed = true;
                        return p.replace(oldPath, file.path);
                    }
                    return p;
                });

                // Update projects keys
                const projectKeys = Object.keys(this.settings.projects);
                for (const key of projectKeys) {
                    if (key === oldPath) {
                        this.settings.projects[file.path] = this.settings.projects[key];
                        delete this.settings.projects[key];
                        changed = true;
                    } else if (key.startsWith(oldPath + "/")) {
                        const newKey = key.replace(oldPath, file.path);
                        this.settings.projects[newKey] = this.settings.projects[key];
                        delete this.settings.projects[key];
                        changed = true;
                    }
                }

                if (changed) {
                    await this.saveSettings();
                    this.updateSidebarContent();
                }
            })
        );

        this.addSettingTab(new DeepReadFeynmanSettingTab(this.app, this));

        this.addHeaderButtons();
        this.updateSidebarContent();
    }

    async loadSettings() {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
        if (!this.settings.provider) this.settings.provider = "custom";
        if (!this.settings.projects) this.settings.projects = {};
    }

    async saveSettings() {
        if (!this.isLoaded) return;
        await this.saveData(this.settings);
        // Notify views that settings changed
        const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_FEYNMAN);
        leaves.forEach((l) => {
            if (l.view instanceof FeynmanItemView) {
                l.view.render();
            }
        });
    }

    async saveProjectState(file: TFile, state: ProjectState) {
        this.settings.projects[file.path] = state;
        await this.saveSettings();
    }

    async getProjectState(file: TFile): Promise<ProjectState | null> {
        // 1. Try loading from data.json
        let state = this.settings.projects[file.path];

        // 2. Fallback to file metadata (Migration)
        if (!state) {
            const fileState = await MetadataManager.load(this.app, file);
            if (fileState && fileState.chosenLevel !== null) {
                console.log(`Feynman [Migration]: Found legacy state for ${file.path} in file, migrating to data.json.`);
                state = fileState as ProjectState;
                if (state.clearedSteps === undefined) {
                    state.clearedSteps = state.currentStepIndex || 0;
                }
                
                // Save migrated state to settings
                this.settings.projects[file.path] = state;
                await this.saveSettings();
                
                // Clean the file
                await MetadataManager.clean(this.app, file);
            }
        }

        return state || null;
    }

    async updateSidebarContent() {
        const activeFile = this.app.workspace.getActiveFile();
        if (!activeFile) {
            this.syncView(null, [], [], [], {}, false);
            return;
        }

        // Check if file or any parent folder is enabled
        const isEnabled = this.settings.enabledPaths.some(p => 
            activeFile.path === p || activeFile.path.startsWith(p + "/")
        );

        if (!isEnabled) {
            this.syncView(activeFile.path, [], [], [], {}, false);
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
        
        this.syncView(activeFile.path, steps, tree, headings, contentMap, true);
    }

    syncView(filePath: string | null, steps: any[], tree: any[], headings: any[], contentMap: Record<string, string>, isEnabled: boolean) {
        const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_FEYNMAN);
        leaves.forEach((l) => {
            if (l.view instanceof FeynmanItemView) {
                l.view.updateState(filePath, steps, tree, headings, contentMap, isEnabled);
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

class DeepReadFeynmanSettingTab extends PluginSettingTab {
    plugin: DeepReadFeynmanPlugin;

    constructor(app: App, plugin: DeepReadFeynmanPlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        containerEl.createEl("h2", { text: "Feynman Gate Settings" });

        containerEl.createEl("p", {
            text: "插件不提供或代付 AI API。请选择服务商并填写你自己的 API Key；请求会直接发送到你选择的服务商。API Key 仅保存在本地。",
            cls: "setting-item-description"
        });

        new Setting(containerEl)
            .setName("Provider / 服务商")
            .setDesc("常用服务商预设；也可以选择自定义 OpenAI-compatible 接口")
            .addDropdown((dropdown) => {
                Object.entries(PROVIDER_PRESETS).forEach(([id, preset]) => dropdown.addOption(id, preset.name));
                dropdown.setValue(this.plugin.settings.provider || "custom");
                dropdown.onChange(async (value) => {
                    this.plugin.settings.provider = value;
                    const preset = PROVIDER_PRESETS[value];
                    if (preset && value !== "custom") {
                        this.plugin.settings.baseUrl = preset.baseUrl;
                        this.plugin.settings.model = preset.model;
                    }
                    await this.plugin.saveSettings();
                    this.display();
                });
            });

        new Setting(containerEl)
            .setName("API Key")
            .setDesc("用户自己的 API Key；插件作者不会读取或代管")
            .addText((text) =>
                text
                    .setPlaceholder("sk-...")
                    .setValue(this.plugin.settings.apiKey)
                    .onChange(async (value) => {
                        this.plugin.settings.apiKey = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("Base URL")
            .setDesc("兼容 OpenAI Chat Completions 的接口地址，可自定义")
            .addText((text) =>
                text
                    .setPlaceholder("https://openrouter.ai/api/v1")
                    .setValue(this.plugin.settings.baseUrl)
                    .onChange(async (value) => {
                        this.plugin.settings.baseUrl = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("Model")
            .setDesc("模型名称；请以服务商文档为准")
            .addText((text) =>
                text
                    .setPlaceholder("openai/gpt-oss-120b:free")
                    .setValue(this.plugin.settings.model)
                    .onChange(async (value) => {
                        this.plugin.settings.model = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("Language")
            .setDesc("The language for the learning interface")
            .addDropdown((dropdown) => 
                dropdown
                    .addOption("en", "English")
                    .addOption("zh", "简体中文")
                    .setValue(this.plugin.settings.language)
                    .onChange(async (value) => {
                        this.plugin.settings.language = value as "en" | "zh";
                        await this.plugin.saveSettings();
                    })
            );

        containerEl.createEl("h3", { text: "Enabled Learning Paths", attr: { style: "margin-top: 2em;" } });
        containerEl.createEl("p", { 
            text: "Manage the files and folders that have Feynman Learning explicitly enabled.",
            cls: "setting-item-description"
        });
        
        if (this.plugin.settings.enabledPaths.length === 0) {
            containerEl.createEl("p", { 
                text: "No paths currently enabled. Right-click a file or folder in the file explorer to enable learning.", 
                cls: "setting-item-description", 
                attr: { style: "font-style: italic; color: var(--text-faint);" } 
            });
        } else {
            const listEl = containerEl.createEl("div");
            listEl.style.maxHeight = "250px";
            listEl.style.overflowY = "auto";
            listEl.style.border = "1px solid var(--background-modifier-border)";
            listEl.style.borderRadius = "6px";
            listEl.style.padding = "10px";
            listEl.style.marginBottom = "2em";
            listEl.style.background = "var(--background-secondary)";

            this.plugin.settings.enabledPaths.forEach(path => {
                const itemEl = listEl.createEl("div", { cls: "setting-item" });
                itemEl.style.borderBottom = "1px solid var(--background-modifier-border)";
                itemEl.style.padding = "8px 0";
                
                const infoEl = itemEl.createEl("div", { cls: "setting-item-info" });
                infoEl.createEl("div", { text: path, cls: "setting-item-name", attr: { style: "font-family: var(--font-monospace); font-size: 0.85em;" } });
                
                const controlEl = itemEl.createEl("div", { cls: "setting-item-control" });
                const btn = controlEl.createEl("button", { text: "Remove" });
                btn.onclick = async () => {
                    this.plugin.settings.enabledPaths = this.plugin.settings.enabledPaths.filter(p => p !== path);
                    await this.plugin.saveSettings();
                    this.plugin.updateSidebarContent();
                    this.display();
                };
            });
            // Remove border from last item
            if (listEl.lastElementChild) {
                (listEl.lastElementChild as HTMLElement).style.borderBottom = "none";
            }
            
            new Setting(containerEl)
                .setName("Clear All Paths")
                .setDesc("Remove all files and folders from the enabled list")
                .addButton((btn) => 
                    btn
                        .setButtonText("Clear Paths")
                        .onClick(async () => {
                            if (confirm("Are you sure you want to disable learning for all paths?")) {
                                this.plugin.settings.enabledPaths = [];
                                await this.plugin.saveSettings();
                                this.plugin.updateSidebarContent();
                                this.display();
                            }
                        })
                );
        }
            
        new Setting(containerEl)
            .setName("Clear History")
            .setDesc("Delete all saved learning progress for all notes")
            .addButton((btn) =>
                btn
                    .setButtonText("Clear All Data")
                    .setWarning()
                    .onClick(async () => {
                        if (confirm("Are you sure you want to clear all learning history? This cannot be undone.")) {
                            this.plugin.settings.projects = {};
                            await this.plugin.saveSettings();
                            alert("All data cleared.");
                        }
                    })
            );
    }
}
