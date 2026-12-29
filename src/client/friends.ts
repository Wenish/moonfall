import { Container, Graphics, Rectangle, type Text } from "pixi.js";
import { MAX_FRIENDS, NICKNAME_LENGTH, cleanNickname, type FriendView, type FriendsView, type RequestView, type Whereabouts } from "../shared/friends.js";
import { isReserved } from "../shared/lobby.js";
import type { Portraits } from "./portraits.js";
import { createField } from "./searchField.js";
import { createSheet } from "./sheet.js";
import { audio } from "./sound.js";
import { COLORS, label } from "./theme.js";
import { Button, tile } from "./widgets.js";

const SHAPES = {
  wide: { width: 700, rows: 5, row: 68 },
  flat: { width: 700, rows: 3, row: 68 },
  tall: { width: 440, rows: 4, row: 112 },
};
const EDGE = 20, TOP = 64, GAP = 8, LIST = TOP + 54;
const TABS = [["friends", "Friends"], ["asks", "Requests"], ["blocked", "Blocked"], ["name", "Your name"]] as const;
export type FriendsTab = typeof TABS[number][0];
const WHERE: Record<Whereabouts, string> = { offline: "Offline", cafe: "In the café", home: "In a room", store: "In the furniture store", match: "In a match" };

const fit = (text: Text, width: number) => { text.scale.set(1); text.scale.set(Math.min(1, width / Math.max(1, text.width))); };
const NONE: FriendsView = { friends: [], incoming: [], blocked: [], here: {} };

export interface FriendsActions {
  goTo(id: string, play: boolean): void;
  answer(id: string, yes: boolean): void;
  remove(id: string): void;
  block(id: string): void;
  unblock(id: string): void;
  rename(name: string): void;
  invite(): void;
}

/** Friends and where they are, requests, blocked players and your own name. */
export function createFriends(portraits: Portraits, actions: FriendsActions) {
  const sheet = createSheet(() => { field.leave(); field.show(false); }), { box } = sheet;
  let view = NONE, tab: FriendsTab = "friends", page = 0, more = "", sure = "", drawn = "";
  let nickname = "", typed = "", current = "";
  const list = new Container(), naming = new Container();
  const tabs = TABS.map(([id, name]) => {
    const node = new Container({ eventMode: "static", cursor: "pointer" }), back = new Graphics(), text = label(name, 16, { fontWeight: "800" });
    text.anchor.set(0.5);
    node.addChild(back, text);
    node.on("pointertap", () => { audio.play("click"); choose(id); });
    box.addChild(node);
    return { id, name, node, back, text };
  });
  const before = new Button("‹", 44, 38, "quiet", () => { page--; again(); }), after = new Button("›", 44, 38, "quiet", () => { page++; again(); });
  const where = label("", 16, { fill: COLORS.muted });
  where.anchor.set(0.5);
  const invites = new Button("Invite with a code", 200, 40, "quiet", () => { sheet.close(); actions.invite(); });
  box.addChild(list, naming, before, after, where, invites);

  const about = label("", 16, { fill: COLORS.muted, wordWrap: true, wordWrapWidth: 400, lineHeight: 21 });
  const note = label("", 15, { fill: COLORS.danger, wordWrap: true, wordWrapWidth: 400 });
  const field = createField({
    id: "nickname", type: "text", most: NICKNAME_LENGTH.max, hint: "Your name", about: "The name over your head",
    escaped: () => field.leave(), entered: () => save(),
  }, (text) => { typed = text; note.text = ""; drawName(); }, () => {});
  const store = new Button("Save name", 140, 48, "primary", () => save());
  const reset = new Button("Use my usual name", 220, 44, "quiet", () => { typed = ""; field.set(""); actions.rename(""); note.text = ""; drawName(); });
  naming.addChild(about, store, reset, note);

  function choose(next: FriendsTab) {
    if (tab === "name") { field.leave(); }
    tab = next;
    page = 0;
    more = sure = "";
    if (next === "name") { typed = nickname; field.set(typed); note.text = ""; }
    again();
  }
  function problem() {
    const name = cleanNickname(typed);
    if (!name) { return `Use ${NICKNAME_LENGTH.min} to ${NICKNAME_LENGTH.max} letters or digits`; }
    return isReserved(name) ? "That name is taken by the café" : "";
  }
  function save() {
    const why = problem();
    if (why) { note.text = why; return; }
    const name = cleanNickname(typed)!;
    if (name === nickname) { return; }
    field.leave();
    actions.rename(name);
  }
  function drawName() {
    about.text = `Others see you as ${current || "yourself"}. Pick a name of ${NICKNAME_LENGTH.min} to ${NICKNAME_LENGTH.max} letters or digits.`;
    const name = cleanNickname(typed);
    store.set("Save name", !!name && name !== nickname);
    reset.visible = nickname !== "";
  }

  function row(who: RequestView, width: number, height: number, under: string, color: number, buttons: [Button, number][]) {
    const node = new Container(), low = height > 80, top = low ? 30 : height / 2;
    const face = portraits.view(who.look, 22, color);
    face.position.set(34, top);
    const name = label(who.name, 18, { fontWeight: "800" }), state = label(under, 14, { fontWeight: "700", fill: color });
    name.position.set(68, top - 21);
    state.position.set(68, top + 3);
    node.addChild(tile(new Graphics(), 0, 0, width, height, 14, null), face, name, state);
    const gap = 6;
    let x = width - 12;
    const all = buttons.reduce((sum, [, w]) => sum + w + gap, 0);
    const squeeze = low ? Math.min(1, (width - 24) / all) : 1;
    for (const [button, w] of [...buttons].reverse()) {
      const narrow = w * squeeze;
      x -= narrow;
      button.resize(narrow);
      button.position.set(x, low ? height - 50 : (height - 40) / 2);
      x -= gap;
      node.addChild(button);
    }
    const room = (low ? width - 12 : x) - 68;
    fit(name, room);
    fit(state, room);
    return node;
  }
  const push = (text: string, w: number, then: () => void, enabled = true, kind: "quiet" | "primary" = "quiet"): [Button, number] => {
    const button = new Button(text, w, 40, kind, then);
    button.set(text, enabled);
    return [button, w];
  };
  function surely(key: string, text: string, w: number, then: () => void) {
    return push(sure === key ? "Sure?" : text, w, () => {
      if (sure !== key) { sure = key; return again(); }
      sure = more = "";
      then();
      again();
    });
  }
  function friendRow(friend: FriendView, width: number, height: number) {
    const online = friend.where !== "offline", { id } = friend;
    const under = friend.here && friend.where !== "match" ? "Here with you" : WHERE[friend.where];
    const buttons = more === id
      ? [surely(`r${id}`, "Remove", 96, () => actions.remove(id)), surely(`b${id}`, "Block", 84, () => actions.block(id)), push("Back", 72, () => { more = sure = ""; again(); })]
      : [
        push("Go to", 80, () => actions.goTo(id, false), friend.reachable),
        push("Play together", 132, () => actions.goTo(id, true), friend.reachable && friend.where !== "store" && friend.where !== "match"),
        push("More", 68, () => { more = id; sure = ""; again(); }),
      ];
    return row(friend, width, height, under, online ? COLORS.teal : COLORS.muted, buttons);
  }

  function again() { drawn = ""; arrange(); }

  function arrange() {
    const shape = sheet.shape(), now = JSON.stringify([shape, tab, page, more, sure, view.friends, view.incoming, view.blocked, nickname, current]);
    if (now === drawn) { return; }
    drawn = now;
    const { width, rows, row: tall } = SHAPES[shape], inner = width - EDGE * 2, tabWidth = (inner - GAP * 3) / 4;
    tabs.forEach(({ id, name, node, back, text }, i) => {
      node.position.set(EDGE + i * (tabWidth + GAP), TOP);
      node.hitArea = new Rectangle(0, 0, tabWidth, 42);
      tile(back.clear(), 0, 0, tabWidth, 42, 12, id === tab ? COLORS.lamp : null);
      text.text = id === "asks" && view.incoming.length ? `${name} (${view.incoming.length})` : name;
      text.position.set(tabWidth / 2, 21);
      fit(text, tabWidth - 12);
    });
    for (const child of list.removeChildren()) { child.destroy({ children: true }); }
    list.position.set(EDGE, LIST);
    naming.visible = tab === "name";
    const entries = tab === "friends" ? view.friends : tab === "asks" ? view.incoming : tab === "blocked" ? view.blocked : [];
    const height = tab === "name" ? 230 : Math.max(2, Math.min(rows, entries.length)) * (tall + GAP) - GAP;
    const pages = Math.max(1, Math.ceil(entries.length / rows));
    page = Math.max(0, Math.min(page, pages - 1));
    entries.slice(page * rows, (page + 1) * rows).forEach((one, i) => {
      const node = tab === "friends" ? friendRow(one as FriendView, inner, tall)
        : tab === "asks" ? row(one, inner, tall, "Wants to be your friend", COLORS.lamp, [
          push("Yes", 80, () => actions.answer(one.id, true), true, i === 0 ? "primary" : "quiet"),
          push("No", 70, () => actions.answer(one.id, false)),
          surely(`b${one.id}`, "Block", 80, () => actions.block(one.id)),
        ])
        : row(one, inner, tall, "Blocked", COLORS.muted, [push("Unblock", 110, () => actions.unblock(one.id))]);
      node.y = i * (tall + GAP);
      list.addChild(node);
    });
    if (entries.length === 0 && tab !== "name") {
      const empty = { friends: "No friends yet. Click another guest, or offer it after a match, to add one.", asks: "Nobody is asking right now.", blocked: "You haven't blocked anyone." }[tab];
      const text = label(empty, 17, { fill: COLORS.muted, align: "center", wordWrap: true, wordWrapWidth: inner - 40 });
      text.anchor.set(0.5);
      text.position.set(inner / 2, height / 2 - 30);
      list.addChild(text);
    }
    invites.visible = tab === "friends" && entries.length === 0;
    invites.position.set((width - 200) / 2, LIST + height / 2 + 8);
    naming.position.set(EDGE, LIST);
    about.style.wordWrapWidth = note.style.wordWrapWidth = inner;
    drawName();
    const foot = LIST + height + 12;
    before.visible = after.visible = where.visible = pages > 1;
    before.set("‹", page > 0);
    after.set("›", page < pages - 1);
    where.text = `${page + 1} of ${pages}`;
    before.position.set(width / 2 - 94, foot);
    after.position.set(width / 2 + 50, foot);
    where.position.set(width / 2, foot + 19);
    sheet.resize(width, foot + (pages > 1 ? 50 : 8));
    sheet.title(`Friends (${view.friends.length} of ${MAX_FRIENDS})`);
    const at = Math.max(50, about.height + 14);
    store.position.set(inner - 140, at);
    reset.position.set(0, at + 62);
    note.position.set(0, at + (reset.visible ? 120 : 62));
    const typing = tab === "name" && sheet.isOpen();
    if (!typing) { field.leave(); }
    field.show(typing);
    if (typing) { sheet.cover(field, EDGE, LIST + at, inner - 150, 48); }
  }

  return {
    root: sheet.root, isOpen: sheet.isOpen, close: sheet.close,
    open(next: FriendsTab = view.incoming.length && !view.friends.length ? "asks" : "friends") {
      tab = "friends";
      sheet.open();
      choose(next);
      if (next === "name") { field.focus(); }
    },
    set(next: FriendsView) { view = next; if (sheet.isOpen()) { arrange(); } },
    view: () => view,
    setName(saved: string, shown: string) {
      if (saved !== nickname && !field.writes()) { typed = saved; field.set(saved); }
      nickname = saved;
      current = shown;
      if (sheet.isOpen()) { arrange(); }
    },
    refused(text: string) { if (tab === "name") { note.text = text; return true; } return false; },
    layout(width: number, height: number, scale: number) { sheet.layout(width, height, scale); if (sheet.isOpen()) { again(); } },
  };
}
