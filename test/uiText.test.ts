import assert from "assert";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const sources = (folder: string): string[] => readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
  const path = join(folder, entry.name);
  return entry.isDirectory() ? sources(path) : path.endsWith(".ts") ? [path] : [];
});

function stringsOf(path: string) {
  const file = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true), found: { at: string; text: string }[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      found.push({ at: `${path}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}`, text: node.text });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

/** Shaders, styles and headers have semicolons of their own. */
const CODE = /[={}<>]|-src|\w\(\S/;
const isProse = (text: string) => /\w[)"']?;(\s+\w|\s*$)/.test(text) && !CODE.test(text);

describe("UI text", () => {
  const strings = sources("src").flatMap(stringsOf);

  it("has no middle dots, bullets or long dashes", () => {
    assert.deepStrictEqual(strings.filter(({ text }) => /[·•—–]/.test(text)).map(({ at }) => at), []);
  });

  it("has no semicolons", () => {
    assert.deepStrictEqual(strings.filter(({ text }) => isProse(text)).map(({ at }) => at), []);
  });

  it("keeps the pages plain too", () => {
    for (const path of ["index.html", "public/privacy.html", "public/terms.html"]) {
      const page = readFileSync(path, "utf8").replace(/<(style|script)[\s\S]*?<\/\1>/g, "").replace(/&#?\w+;/g, (entity) => (/middot|ndash|mdash|bull|semi/.test(entity) ? entity : ""));
      assert.ok(!/[·•—–;]/.test(page), path);
    }
  });
});
