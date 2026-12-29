#!/usr/bin/env node
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const STATIC_ROOT_FILES = [
  "index.html",
  "app.js",
  "styles.css",
  "icon.svg",
  "manifest.webmanifest",
  "sw.js",
];

const STATIC_DIRS = ["maps"];

function parseArgs(argv) {
  const args = {
    out: path.join(ROOT_DIR, "version.json"),
    copyTo: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--out" && argv[i + 1]) {
      args.out = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (token === "--copy-to" && argv[i + 1]) {
      args.copyTo = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    }
  }
  return args;
}

function collectFiles() {
  const relPaths = [];

  for (const file of STATIC_ROOT_FILES) {
    const abs = path.join(ROOT_DIR, file);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      relPaths.push(file);
    }
  }

  for (const dir of STATIC_DIRS) {
    const dirAbs = path.join(ROOT_DIR, dir);
    if (!fs.existsSync(dirAbs) || !fs.statSync(dirAbs).isDirectory()) {
      continue;
    }
    const walk = (currentDir) => {
      const entries = fs.readdirSync(currentDir, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(currentDir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (entry.isFile()) {
          const rel = path.relative(ROOT_DIR, full).split(path.sep).join("/");
          relPaths.push(rel);
        }
      }
    };
    walk(dirAbs);
  }

  relPaths.sort((a, b) => a.localeCompare(b, "en"));
  return relPaths;
}

function sha256Buffer(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const relPaths = collectFiles();

  const files = relPaths.map((relPath) => {
    const absPath = path.join(ROOT_DIR, relPath);
    const buf = fs.readFileSync(absPath);
    return {
      path: relPath,
      sha256: sha256Buffer(buf),
      size: buf.length,
    };
  });

  const combinedHash = crypto.createHash("sha256");
  for (const item of files) {
    combinedHash.update(`${item.path}:${item.sha256}\n`);
  }
  const version = `v-${combinedHash.digest("hex").slice(0, 12)}`;

  const manifest = {
    version,
    updatedAt: new Date().toISOString(),
    files,
  };

  const json = `${JSON.stringify(manifest, null, 2)}\n`;

  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  fs.writeFileSync(args.out, json, "utf8");

  if (args.copyTo) {
    fs.rmSync(args.copyTo, { recursive: true, force: true });
    fs.mkdirSync(args.copyTo, { recursive: true });
    for (const item of files) {
      const src = path.join(ROOT_DIR, item.path);
      const dst = path.join(args.copyTo, item.path);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
    }
    fs.writeFileSync(path.join(args.copyTo, "version.json"), json, "utf8");
  }

  console.log(`Generated ${args.out} (${version}, ${files.length} files)`);
  if (args.copyTo) {
    console.log(`Synced web assets to ${args.copyTo}`);
  }
}

main();
