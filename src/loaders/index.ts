import fs from "fs";
import { parseSync } from "@swc/core";

export function getPolyfill(filePath: string) {
  const pollyfills = fs.readFileSync(filePath, "utf8");
  const ast = parseSync(pollyfills, {
    syntax: "ecmascript", // ou "ecmascript"
    target: "es3", // ou es3/es5
  });
  return ast.body;
}
