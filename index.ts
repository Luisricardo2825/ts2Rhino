// get args
import { parseArgs } from "util";
import { processCode } from "./src/ast/process";
import path from "path";

const { values, positionals } = parseArgs({
  args: Bun.argv,
  options: {
    out: {
      type: "string",
      default: "dist",
      short: "o",
    },
    source: {
      type: "string",
      short: "s",
    },
    minify: {
      type: "boolean",
      default: false,
      short: "m",
    },
    help: {
      type: "boolean",
      short: "h",
      default: false,
    },
  },
  strict: true,
  allowPositionals: true,
});

let { out, source, minify, help } = values;

if (help) {
  const exe = path.basename(positionals[1] || "");
  console.log("Usage:", exe, "<source> [options]");
  console.log("Options:");
  console.log("  -o, --out <dir>     Output directory");
  console.log("  -s, --source <file> Source file");
  console.log("  -m, --minify        Minify output");
  console.log("  -h, --help          Show help");
  process.exit(0);
}
// Get third position of positionals
if (positionals.length > 0) {
  source = positionals[2];
}
if (!source) throw new Error("Source file not provided");
if (!out) throw new Error("Out dir not provided");
await processCode(source, out, { minify });

console.log("✔ Done!");
