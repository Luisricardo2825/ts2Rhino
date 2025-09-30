import fs from "fs";
import path from "path";
import { parseSync, transform } from "@swc/core";
import { _instanceof } from "../../polyfills/typescript/instanceof";
import { toNode } from "../utils/astUtils";
import { getPolyfill } from "../loaders";
import { oraPromise } from "ora";
import { getES5polyfill } from "../loaders/getPolyfill";

interface Opts {
  minify: boolean;
}
export async function processCode(source: string, outDir: string, opts: Opts) {
  // Check if source is a dir
  const isDir = fs.statSync(source).isDirectory();

  if (isDir) {
    const files = fs.readdirSync(source);
    for (const file of files) {
      const filePath = path.join(source, file);
      if (fs.statSync(filePath).isDirectory()) {
        await oraPromise(processCode(filePath, outDir, opts), {
          text: `${filePath}`,
        });
      } else {
        await oraPromise(processFile(filePath, outDir, opts), {
          text: `${filePath}`,
        });
      }
    }
  } else {
    await processFile(source, outDir, opts);
  }
}

async function processFile(filePath: string, outDir: string, opts: Opts) {
  const code = fs.readFileSync(filePath, "utf8");

  let ast = parseSync(code, {
    syntax: "typescript", // ou "ecmascript"
    target: "es3", // ou es3/es5
  });

  ast.body = ast.body
    .map((node) => {
      if (node.type === "ImportDeclaration" && !node.typeOnly) {
        // Check if source is a valid java class path

        const javaImportRegex = /^[a-zA-Z][a-zAZ0-9]*(?:\.[a-zA-Z][\w]*)+$/;

        const isJavaImport = javaImportRegex.test(node.source.value);
        if (!node.source.value.startsWith("@Java") && !isJavaImport)
          return undefined;

        let parts = node.source.value.split(isJavaImport ? "." : "/");
        // remove empty parts
        parts = parts.filter((part) => part !== "");

        // Add "Packages" at start of parts
        parts = parts.slice(1);
        parts.unshift("Packages");
        // parts.push(local.value);

        const ident =
          node.specifiers.length > 0
            ? node.specifiers
                .map((specifier) => {
                  if (specifier.type == "ImportSpecifier") {
                    if (specifier.imported)
                      return `${specifier.imported?.value}: ${specifier.local.value}`;
                  }
                  if (specifier.type == "ImportDefaultSpecifier") {
                    // remove last part of path
                    parts.pop();
                    return specifier.local.value;
                  }
                  return specifier.local.value;
                })
                .join(", ")
            : parts.pop();
        const path = parts.join(".");
        const code = `const {${ident}} = ${path};`;
        return toNode(code);
      }

      return node;
    })
    .filter((i) => i !== undefined);

  ast.body.unshift(...getPolyfill("./polyfills/polyfills.js"));
  ast.body.unshift(...getES5polyfill());
  // ast.body.unshift(...getPromisePolyfill());
  // compile to js
  let js = await transform(ast, {
    jsc: {
      parser: {
        syntax: "typescript",
        tsx: false,
      },
      target: "es3",
      loose: false,
      minify: {
        compress: false,
        mangle: false,
      },
      experimental: {
        emitIsolatedDts: false,
      },
      externalHelpers: false,
      transform: {
        legacyDecorator: false,
        decoratorMetadata: false,
        useDefineForClassFields: false,
      },
    },
    module: {
      type: "es6",
      strict: false,
      strictMode: false,
    },
    minify: true,
    isModule: "unknown",
  });

  ast = parseSync(js.code, {
    syntax: "typescript", // ou "ecmascript"
    target: "es3", // ou es3/es5
  });

  ast.body = ast.body.map((node) => {
    if (node.type === "FunctionDeclaration") {
      if (node.identifier.value === "_instanceof") {
        node = toNode(`${_instanceof}`)!;
      }
    }
    return node;
  });

  js = await transform(ast, {
    jsc: {
      loose: false,
      minify: {
        compress: false, // Causa erro
        mangle: opts.minify,
      },
      experimental: {
        emitIsolatedDts: false,
      },
      externalHelpers: false,
      transform: {
        legacyDecorator: false,
        decoratorMetadata: false,
        useDefineForClassFields: false,
      },
      target: "esnext",
    },
    minify: opts.minify,
  });
  js.code = js.code.replace(/export\s*{\s*};$/gm, "");

  // parse filepath
  const parsedPath = path.parse(filePath);

  const fileName = parsedPath.name;

  let dir = parsedPath.dir;
  const extension = ".js";

  // Remove first part from dir
  dir = dir.split(path.sep).slice(1).join(path.sep);

  const outPath = path.join(outDir, dir, fileName) + extension;

  // create out dir if not exists
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }
  if (!fs.existsSync(path.join(outDir, dir))) {
    fs.mkdirSync(path.join(outDir, dir), { recursive: true });
  }
  // create out file
  fs.writeFileSync(outPath, js.code);
}
