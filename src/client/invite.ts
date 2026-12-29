import { Graphics } from "pixi.js";
import { INVITE_LENGTH, INVITE_MINUTES, cleanInvite } from "../shared/together.js";
import { createField } from "./searchField.js";
import { createSheet } from "./sheet.js";
import { COLORS, label } from "./theme.js";
import { Button, tile } from "./widgets.js";

const WIDTH = 420, EDGE = 24, INNER = WIDTH - EDGE * 2, FIELD_Y = 290;

/** A code to give a friend, and a field for a friend's code. */
export function createInvite(actions: { code(): void; join(code: string): void }) {
  const sheet = createSheet(() => { field.leave(); field.show(false); }), { box } = sheet;
  let code = "", typed = "", waiting = false;
  const about = label("Give this code to a friend. They come to your café", 16, { fill: COLORS.muted, align: "center", wordWrap: true, wordWrapWidth: INNER - 24 });
  about.anchor.set(0.5, 0);
  about.position.set(WIDTH / 2, 66);
  const back = tile(new Graphics(), EDGE, 96, INNER, 76, 16, null);
  const shown = label("", 44, { fontWeight: "900", fill: COLORS.lamp, letterSpacing: 8 });
  shown.anchor.set(0.5);
  shown.position.set(WIDTH / 2, 134);
  const copy = new Button("Copy", 120, 40, "quiet", () => {
    if (!code) { return; }
    if (!navigator.clipboard) { return copy.set("Type it in"); }
    navigator.clipboard.writeText(code).then(() => copy.set("Copied"), () => copy.set("Type it in"));
  });
  copy.position.set(WIDTH / 2 - 60, 182);
  const left = label("", 14, { fill: COLORS.muted });
  left.anchor.set(0.5, 0);
  left.position.set(WIDTH / 2, 230);
  const theirs = label("Join a friend's café", 18, { fontWeight: "800" });
  theirs.position.set(EDGE, 262);
  const field = createField({ id: "invite", type: "text", most: INVITE_LENGTH + 4, hint: "Friend's code", about: "Your friend's invite code", escaped: () => sheet.close(), entered: () => press() },
    (text) => { typed = cleanInvite(text); field.set(typed); note.text = ""; draw(); }, () => {});
  const join = new Button("Join", 110, 48, "primary", () => press());
  join.position.set(WIDTH - EDGE - 110, FIELD_Y);
  const note = label("", 15, { fill: COLORS.danger, wordWrap: true, wordWrapWidth: INNER });
  note.position.set(EDGE, FIELD_Y + 60);
  box.addChild(about, back, shown, copy, left, theirs, join, note);

  function draw() { join.set(waiting ? "…" : "Join", !waiting && typed.length === INVITE_LENGTH); copy.visible = code !== ""; }
  function press() {
    if (!join.enabled) { return; }
    waiting = true;
    note.text = "";
    draw();
    actions.join(typed);
  }
  function place() { const open = sheet.isOpen(); field.show(open); if (open) { sheet.cover(field, EDGE, FIELD_Y, INNER - 120, 48); } }

  return {
    root: sheet.root, isOpen: sheet.isOpen, close: sheet.close, press,
    open() {
      code = typed = "";
      waiting = false;
      field.set("");
      about.text = "Give this code to a friend. They come to your café";
      shown.text = "…";
      left.text = "";
      note.text = "";
      copy.set("Copy");
      sheet.resize(WIDTH, FIELD_Y + 100);
      sheet.title("Invite a friend");
      sheet.open();
      draw();
      place();
      actions.code();
    },
    set(answer: { code?: string; seconds?: number; reason?: string }) {
      if (!sheet.isOpen()) { return; }
      code = answer.code ?? "";
      shown.text = code || "No code here";
      shown.style.fontSize = code ? 44 : 26;
      shown.style.letterSpacing = code ? 8 : 0;
      if (answer.reason) { about.text = answer.reason; }
      const minutes = Math.max(1, Math.min(INVITE_MINUTES, Math.ceil((answer.seconds ?? 0) / 60)));
      left.text = code ? `Good for ${minutes} ${minutes === 1 ? "minute" : "minutes"}, while you stay in this café` : "";
      draw();
    },
    refused(reason: string) { waiting = false; note.text = reason; draw(); },
    layout(width: number, height: number, scale: number) { sheet.layout(width, height, scale); place(); },
  };
}
