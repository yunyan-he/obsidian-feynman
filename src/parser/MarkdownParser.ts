import { App, TFile } from "obsidian";
import { Heading } from "./UnitSelector";

export interface MarkdownSection {
    heading: Heading;
    content: string;
}

export interface HeadingNode extends Heading {
    children: HeadingNode[];
}

export const MarkdownParser = {
    async parseFile(app: App, file: TFile): Promise<MarkdownSection[]> {
        const cache = app.metadataCache.getFileCache(file);
        if (!cache || !cache.headings) return [];

        const content = await app.vault.read(file);
        const lines = content.split('\n');
        
        const sections: MarkdownSection[] = [];
        
        for (let i = 0; i < cache.headings.length; i++) {
            const h = cache.headings[i];
            const nextH = cache.headings[i + 1];
            
            const startLine = h.position.start.line;
            const endLine = nextH ? nextH.position.start.line - 1 : lines.length - 1;
            
            const sectionContent = lines.slice(startLine + 1, endLine + 1).join('\n').trim();
            
            sections.push({
                heading: {
                    id: `h-${startLine}`,
                    level: h.level,
                    title: h.heading,
                    lineIndex: startLine,
                    endLine: endLine
                },
                content: sectionContent
            });
        }
        
        return sections;
    },

    buildTree(headings: Heading[]): HeadingNode[] {
        const root: HeadingNode[] = [];
        const stack: HeadingNode[] = [];

        headings.forEach(h => {
            const node: HeadingNode = { ...h, children: [] };
            
            while (stack.length > 0 && stack[stack.length - 1].level >= h.level) {
                stack.pop();
            }

            if (stack.length === 0) {
                root.push(node);
            } else {
                stack[stack.length - 1].children.push(node);
            }

            stack.push(node);
        });

        return root;
    }
};
