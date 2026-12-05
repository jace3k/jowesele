// Bundles the non-Next entrypoints (worker, migrations, CLI scripts) with esbuild.
//
//   node scripts/build-node.mjs            → dist/{worker,migrate,seed,create-admin,data-purge}.mjs
//   node scripts/build-node.mjs --run <entry.ts> [args…]
//                                          → bundle one entry to dist/.run/ and execute it
//                                            (loads .env; used by `pnpm db:seed`, `pnpm admin:create`…)
//
// Why esbuild instead of tsx: it resolves the `@/` alias, aliases the `server-only`
// marker package to a no-op (it throws outside the react-server condition), and
// produces the exact same artifacts that run in the Docker image.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const entries = {
  worker: "src/worker/index.ts",
  migrate: "scripts/migrate.ts",
  seed: "src/db/seed.ts",
  "create-admin": "scripts/create-admin.ts",
  "data-purge": "scripts/data-purge.ts",
};

/** Native / wasm packages stay external and are installed next to dist/ in Docker. */
export const external = [
  "sharp",
  "@node-rs/argon2",
  "heic-convert",
  "pg-native",
];

const common = {
  absWorkingDir: root,
  bundle: true,
  platform: "node",
  target: "node24",
  format: "esm",
  sourcemap: true,
  external,
  alias: {
    "@": path.join(root, "src"),
    "server-only": path.join(root, "scripts/server-only-noop.mjs"),
  },
  jsx: "automatic",
  // CJS dependencies inside an ESM bundle still call require()/__dirname.
  banner: {
    js: [
      "import { createRequire as __cr } from 'node:module';",
      "import { fileURLToPath as __fu } from 'node:url';",
      "import __p from 'node:path';",
      "const require = __cr(import.meta.url);",
      "const __filename = __fu(import.meta.url);",
      "const __dirname = __p.dirname(__filename);",
    ].join("\n"),
  },
  logLevel: "warning",
};

async function buildAll() {
  await esbuild.build({
    ...common,
    entryPoints: Object.fromEntries(Object.entries(entries)),
    outdir: "dist",
    outExtension: { ".js": ".mjs" },
  });
  console.log(
    `built ${Object.keys(entries)
      .map((e) => `dist/${e}.mjs`)
      .join(", ")}`,
  );
}

async function run(entry, args) {
  const name = path.basename(entry).replace(/\.tsx?$/, "");
  const outfile = path.join(root, "dist/.run", `${name}.mjs`);
  await esbuild.build({ ...common, entryPoints: [entry], outfile });
  const nodeArgs = ["--enable-source-maps"];
  try {
    process.loadEnvFile(path.join(root, ".env"));
  } catch {
    // no .env: use the real environment
  }
  const child = spawn(process.execPath, [...nodeArgs, outfile, ...args], {
    stdio: "inherit",
  });
  child.on("exit", (code) => process.exit(code ?? 1));
}

// CLI only when executed directly (native-deps.mjs imports `external` from here).
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [flag, entry, ...rest] = process.argv.slice(2);
  if (flag === "--run") {
    if (!entry)
      throw new Error("usage: build-node.mjs --run <entry.ts> [args...]");
    await run(entry, rest);
  } else {
    await buildAll();
  }
}
