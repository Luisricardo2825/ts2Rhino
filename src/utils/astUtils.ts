import { parseSync } from "@swc/core";

export function toNode(code: string) {
  //   console.log(code);
  const ast = parseSync(code, {
    syntax: "typescript", // ou "ecmascript"
    target: "es3", // ou es3/es5
  });
  const node = ast.body[0];
  return node;
}
