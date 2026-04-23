import { Step } from "../types";

export interface Heading {
  id: string;
  level: number;
  title: string;
  lineIndex: number;
  endLine?: number;
}

export const UnitSelector = {
  buildSequence(
    headings: Heading[],
    contentMap: Record<string, string>,
    chosenLevel: number
  ): Step[] {
    const steps: Step[] = [];
    const visited = new Set<string>();

    headings.forEach((h) => {
      if (visited.has(h.id)) return;

      if (h.level < chosenLevel) {
        const body = contentMap[h.id] || "";
        if (body.trim()) {
          steps.push({
            type: "intro",
            id: `intro-${h.id}`,
            title: h.title,
          });
        }
      } else if (h.level === chosenLevel) {
        steps.push({
          type: "unit",
          id: h.id,
          title: h.title,
        });
        visited.add(h.id);
      }
    });

    return steps;
  },
};
