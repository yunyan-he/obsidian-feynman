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
    const stack: Heading[] = [];
    const unitsInCurrentScope: Record<string, string[]> = {}; // parentId -> childTitles[]

    const triggerReview = (heading: Heading) => {
      const children = unitsInCurrentScope[heading.id] || [];
      if (children.length > 0) {
        steps.push({
          type: "review",
          id: `review-${heading.id}`,
          title: heading.title,
          lineIndex: heading.lineIndex,
          endLine: heading.endLine,
          childTitles: children
        });
      }
      delete unitsInCurrentScope[heading.id];
    };

    headings.forEach((h) => {
      // 1. When moving to a higher or equal level, close out the lower levels
      while (stack.length > 0 && stack[stack.length - 1].level >= h.level) {
        const closed = stack.pop()!;
        triggerReview(closed);
      }

      // 2. Handle the current heading
      if (h.level < chosenLevel) {
        const body = contentMap[h.id] || "";
        if (body.trim()) {
          steps.push({
            type: "intro",
            id: `intro-${h.id}`,
            title: h.title,
            content: body,
            lineIndex: h.lineIndex,
            endLine: h.endLine,
          });
        }
      } else if (h.level === chosenLevel) {
        steps.push({
          type: "unit",
          id: h.id,
          title: h.title,
          content: contentMap[h.id] || "",
          lineIndex: h.lineIndex,
          endLine: h.endLine,
        });
        
        // Register this unit to all its current ancestors
        stack.forEach(parent => {
          if (!unitsInCurrentScope[parent.id]) unitsInCurrentScope[parent.id] = [];
          unitsInCurrentScope[parent.id].push(h.title);
        });
      }

      stack.push(h);
    });

    // 3. Final cleanup: close remaining stack
    while (stack.length > 0) {
      const closed = stack.pop()!;
      triggerReview(closed);
    }

    return steps;
  },
};
