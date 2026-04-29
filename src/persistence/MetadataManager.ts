import { App, TFile } from "obsidian";
import { ProjectState } from "../main";

const METADATA_BLOCK_START = "%% feynman-learning-start %%";
const METADATA_BLOCK_END = "%% feynman-learning-end %%";

export class MetadataManager {
    static async load(app: App, file: TFile): Promise<Partial<ProjectState> | null> {
        const content = await app.vault.read(file);
        const cache = app.metadataCache.getFileCache(file);
        
        // 1. Load basic state from Frontmatter
        const frontmatter = cache?.frontmatter || {};
        const state: Partial<ProjectState> = {
            chosenLevel: frontmatter["feynman-level"] || null,
            currentStepIndex: frontmatter["feynman-step"] || 0,
        };

        // 2. Load detailed state from hidden block
        const startIndex = content.indexOf(METADATA_BLOCK_START);
        const endIndex = content.indexOf(METADATA_BLOCK_END);

        if (startIndex !== -1 && endIndex !== -1) {
            try {
                const jsonStr = content.substring(startIndex + METADATA_BLOCK_START.length, endIndex).trim();
                const detailedData = JSON.parse(jsonStr);
                return {
                    ...state,
                    attempts: detailedData.attempts || [],
                    unitKeyPoints: detailedData.unitKeyPoints || {},
                    archives: detailedData.archives || [],
                    lastUpdated: detailedData.lastUpdated || Date.now()
                };
            } catch (e) {
                console.error("Feynman [Metadata]: Failed to parse hidden block", e);
            }
        }

        return state.chosenLevel !== null ? state : null;
    }

    static async clean(app: App, file: TFile) {
        // 1. Remove Frontmatter properties
        await app.fileManager.processFrontMatter(file, (fm) => {
            if ("feynman-level" in fm) delete fm["feynman-level"];
            if ("feynman-step" in fm) delete fm["feynman-step"];
        });

        // 2. Remove Hidden Block
        const content = await app.vault.read(file);
        const startIndex = content.indexOf(METADATA_BLOCK_START);
        const endIndex = content.indexOf(METADATA_BLOCK_END);

        if (startIndex !== -1 && endIndex !== -1) {
            // Include potential surrounding newlines in removal
            let newContent = content.substring(0, startIndex);
            let suffix = content.substring(endIndex + METADATA_BLOCK_END.length);
            
            // Trim excessive newlines that might be left behind
            newContent = newContent.trimEnd();
            suffix = suffix.replace(/^\n+/, '\n\n'); // keep at most 2 newlines
            
            await app.vault.modify(file, newContent + suffix);
        }
    }
}
