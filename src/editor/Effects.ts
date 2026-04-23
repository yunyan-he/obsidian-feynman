import { StateEffect } from "@codemirror/state";

// 这个文件必须保持纯净，不要引用任何其他项目文件
export const setFeynmanHighlight = StateEffect.define<{from: number, to: number} | null>();
