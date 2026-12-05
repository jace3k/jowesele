// Writes native.json: a package.json pinning the exact installed versions of the
// native/wasm packages kept external in the dist/ bundles (see build-node.mjs).
// Used by the Dockerfile to install them flat next to dist/.
import { readFileSync, writeFileSync } from "node:fs";
import { external } from "./build-node.mjs";

const deps = Object.fromEntries(
  external
    .filter((name) => name !== "pg-native")
    .map((name) => [
      name,
      JSON.parse(readFileSync(`node_modules/${name}/package.json`, "utf8"))
        .version,
    ]),
);
writeFileSync(
  "native.json",
  JSON.stringify({ private: true, dependencies: deps }, null, 2),
);
console.log("native.json", deps);
