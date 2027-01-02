// Writes site/office.js from the app's own office code, so the page always draws the real office.
// node site/build-office.mjs
import { readFileSync, writeFileSync } from "node:fs";
const read = (name) => readFileSync(new URL(`../src/office/${name}.ts`, import.meta.url), "utf8").replace(/^import .*$/gm, "").replace(/^export const/gm, "const");
const js = new Function(`${read("floorplan")}\n${read("scene")}\nreturn OFFICE_SCENE;`)();
writeFileSync(new URL("office.js", import.meta.url), js);
