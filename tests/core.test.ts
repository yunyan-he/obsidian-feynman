import assert from "node:assert/strict";
import { MarkdownParser } from "../src/parser/MarkdownParser";
import { Heading, UnitSelector } from "../src/parser/UnitSelector";

const headings: Heading[] = [
  { id: "root", level: 1, title: "Course", lineIndex: 0, endLine: 8 },
  { id: "unit-a", level: 2, title: "Unit A", lineIndex: 2, endLine: 4 },
  { id: "detail", level: 3, title: "Detail", lineIndex: 3, endLine: 4 },
  { id: "unit-b", level: 2, title: "Unit B", lineIndex: 5, endLine: 8 },
];

const tree = MarkdownParser.buildTree(headings);
assert.equal(tree.length, 1);
assert.equal(tree[0].id, "root");
assert.deepEqual(tree[0].children.map((node) => node.id), ["unit-a", "unit-b"]);
assert.equal(tree[0].children[0].children[0].id, "detail");

const originalLog = console.log;
console.log = () => undefined;
try {
  const steps = UnitSelector.buildSequence(
    headings,
    {
      root: "Course introduction",
      "unit-a": "First explanation",
      detail: "Supporting detail",
      "unit-b": "Second explanation",
    },
    2,
  );

  assert.deepEqual(steps.map((step) => step.type), ["intro", "unit", "unit", "review"]);
  assert.equal(steps[0].id, "intro-root");
  assert.deepEqual(steps[3].childIds, ["unit-a", "unit-b"]);
  assert.deepEqual(steps[3].childTitles, ["Unit A", "Unit B"]);
} finally {
  console.log = originalLog;
}

console.log("Core parser and unit-selection tests passed.");
