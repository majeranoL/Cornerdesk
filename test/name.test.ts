import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { START } from "../src/core/agentfiles.js";
import { keysFile } from "../src/core/keys.js";
import { RECIPE_FILE } from "../src/core/recipe.js";
import { STATE_DIR } from "../src/core/store.js";
import { APP_PAGE } from "../src/desktop/ui.js";

const root = join(import.meta.dirname, "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

it("is called Cornerdesk where people see it", () => {
  expect(APP_PAGE).toContain("<title>Cornerdesk</title>");
  expect(APP_PAGE).toContain('<div class="brand"><span>Corner</span><b>desk</b></div>');
  expect([pkg.build.productName, pkg.build.nsis.shortcutName]).toEqual(["Cornerdesk", "Cornerdesk"]);
});

it("keeps the old name where earlier versions saved things, so projects, keys and settings still open", () => {
  expect([RECIPE_FILE, STATE_DIR]).toEqual(["ai-connectors.yaml", ".ai-connectors"]);
  expect(keysFile({}, "home")).toBe(join("home", ".ai-connectors", "keys.json"));
  expect(START).toBe("<!-- ai-connectors:memory start -->");
  // Electron names its data folder after `name`, and on Windows the key that opens saved API keys is in there.
  expect(pkg.name).toBe("ai-connectors");
  expect(pkg.productName).toBeUndefined();
  // The installer finds the version to replace by this id.
  expect(pkg.build.appId).toBe("io.github.majeranol.ai-connectors");
  expect(readFileSync(join(root, "src/desktop/main.ts"), "utf8")).toContain(`app.setAppUserModelId("${pkg.build.appId}")`);
});
