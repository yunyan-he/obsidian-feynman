import { StateField } from "@codemirror/state";
import { Decoration, DecorationSet, EditorView } from "@codemirror/view";
import { setFeynmanHighlight } from "./Effects";

// 2. 定义高亮状态场
export const feynmanHighlightField = StateField.define<DecorationSet>({
    create() { return Decoration.none; },
    update(underlines, tr) {
        underlines = underlines.map(tr.changes);
        for (let e of tr.effects) {
            if (e.is(setFeynmanHighlight)) {
                if (e.value) {
                    const deco = Decoration.line({
                        attributes: { class: "feynman-active-line" }
                    });
                    const lines = [];
                    // 将行号转换为 CM6 位置
                    for (let i = e.value.from; i <= e.value.to; i++) {
                        try {
                            const line = tr.state.doc.line(i + 1);
                            lines.push(deco.range(line.from));
                        } catch (e) {}
                    }
                    underlines = Decoration.set(lines);
                } else {
                    underlines = Decoration.none;
                }
            }
        }
        return underlines;
    },
    provide: f => EditorView.decorations.from(f)
});
