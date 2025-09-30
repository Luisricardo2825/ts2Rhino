import * as fs from "fs";
import path from "path";

const BASE_FOLDER = "C:/Users/luis_/repositorios/typescript/Packages";

export interface PackageInfo {
  group: string;
  classes: ClassInfo[];
}
export interface ClassInfo {
  name: string;
  simpleName: string;
  extends: string;
  implements: string[];
  constructors: Constructor[];
  methods: Method[];
  fields: Field[];
  isEnum: boolean;
  isInterface: boolean;
}

export interface Constructor {
  name: string;
  params: Param[];
}
export interface Field {
  name: string;
  type: string;
  isStatic: boolean;
}
export interface Method {
  name: string;
  params: Param[];
  returnType: string;
  isStatic: boolean;
}

export interface Param {
  name: string;
  isFinal: boolean;
  type: string;
  isVararg: boolean;
}

const typeMap: Record<string, string> = {
  int: "number",
  long: "number",
  double: "number",
  float: "number",
  boolean: "boolean",
  char: "string",
  byte: "number",
  short: "number",
  "char[]": "string[] | null | undefined",
  "java.lang.String": "string | null | undefined",
  "java.lang.Integer": "number | Integer | null | undefined",
  "java.lang.Long": "number | Long | null | undefined",
  "java.lang.Double": "number | Double | null | undefined",
  "java.lang.Float": "number | Float | null | undefined",
  "java.lang.Boolean": "boolean | Boolean | null | undefined",
  "java.lang.Character": "string | Character | null | undefined",
  "java.lang.Byte": "number | Byte | null | undefined",
  "java.lang.Short": "number | Short | null | undefined",
  "java.lang.CharSequence": "string | CharSequence | null | undefined",
  // "java.util.List": "any[] | List",
  // "java.util.Map": "Record<string, any> | Map",
  "java.lang.Object": "(JavaObject | any) | null | undefined",
};

let uniqueClasses: ClassInfo[] = [];
let pathImports: Record<string, string> = getClassPaths("./classes.json");
let names: string[] = Object.keys(pathImports);
let current: ClassInfo | undefined;

function customMethods(simpleName: string, oldSimpleName: string) {
  let content = "";
  const types = {
    Array: ["fromJava<T>(obj: JavaObject): T[];"],
    Object: [
      "fromJava<T>(obj: JavaObject): T;",
      "isJavaObject(obj: any): boolean;",
    ],
  };
  content += `declare global {\n`;
  content += `  interface ${oldSimpleName}Constructor extends ${simpleName} {\n`;
  if (Object.hasOwn(types, oldSimpleName)) {
    const customMethods = types[oldSimpleName as keyof typeof types];
    content += customMethods.map((m) => `    ${m}\n`).join("");
  }
  content += `  }`;
  content += `\n}`;
  return content;
}

function getClassPaths(jsonPath: string) {
  if (!fs.existsSync(jsonPath)) {
    return {};
  }
  const classes: Record<string, string> = JSON.parse(
    fs.readFileSync(jsonPath, "utf8")
  );
  return classes;
}

function toImport(cls: string) {
  let simpleName = cls.split(".").pop() || "any";
  if (cls === current?.name) return null;

  simpleName = resolveCommonTypes(simpleName);
  const currentFile = pathImports[current!.name];
  const targetFile = pathImports[cls];
  if (!currentFile || !targetFile) return null;

  let rel = path
    .relative(path.dirname(currentFile), targetFile)
    .replace(/\.d\.ts$/, "");
  if (!rel.startsWith(".")) rel = "./" + rel;
  rel = rel.split(path.sep).join("/");

  return `import type { ${simpleName} } from "${rel}";`;
}

function isInJs(javaType: string) {
  if (javaType.includes(".")) javaType = javaType.split(".").pop() || "any";
  const hasType = Object.hasOwn(global, javaType);
  return hasType;
}
function resolveCommonTypes(javaType: string) {
  return isInJs(javaType) ? "Java" + javaType : javaType;
}
function generateTypes(JDK_JSON: string, PACKAGE_NAME: string) {
  function savePathImports(jsonPath: string) {
    fs.writeFileSync(jsonPath, JSON.stringify(pathImports, null, 2));
  }
  function mapType(javaType: string, imports: Set<string>): string {
    if (names.includes(javaType)) {
      imports.add(toImport(javaType) || "");
    }

    if (javaType.endsWith("[]"))
      return `(${mapTypeResolvingCommons(javaType.slice(0, -2), imports)})[]`;
    return resolveCommonTypes(
      typeMap[javaType] || javaType.split(".").pop() || "any"
    );
  }

  function mapTypeResolvingCommons(p: string, imports: Set<string>) {
    return resolveCommonTypes(mapType(p, imports));
  }
  function generateParams(params: Param[], imports: Set<string>) {
    return params
      .map(
        ({ name, isVararg, type }, i) =>
          `${isVararg ? "..." : ""}${name}${i}: ${mapTypeResolvingCommons(
            type,
            imports
          )}`
      )
      .join(", ");
  }

  function resolveModifiers(m: Method) {
    return `  ${m.isStatic ? "static " : ""}`;
  }
  function resolveExtends(cls: ClassInfo, imports: Set<string>) {
    const simpleName = cls.extends.split(".").pop() || "any";
    if (cls.simpleName === "JavaObject") {
      return "extends Object";
    }

    imports.add(toImport(cls.extends) || "");
    return `extends ${resolveCommonTypes(simpleName)}`;
  }
  function resolveImplements(cls: ClassInfo, imports: Set<string>) {
    const parents = cls.implements
      .map((i) => names.find((c) => c === i))
      .filter(Boolean);
    parents.forEach((p) => imports.add(toImport(p!) || ""));
    return parents.length
      ? `implements ${parents
          .map((p) => resolveCommonTypes(p!.split(".").pop() || "any"))
          .join(", ")} `
      : "";
  }

  function pathForClass(cls: ClassInfo) {
    const folders = cls.name.split(".");
    const fileName = folders.pop();
    const dir = path.join(BASE_FOLDER, folders.join("/"));
    fs.mkdirSync(dir, { recursive: true });
    pathImports[cls.name] = path.join(dir, `${fileName}.d.ts`);
  }

  function createTypes() {
    const packageInfo: PackageInfo = JSON.parse(
      fs.readFileSync(JDK_JSON, "utf8")
    );
    const classes: ClassInfo[] = packageInfo.classes;
    uniqueClasses = Array.from(
      new Map(classes.map((c) => [c.name, c])).values()
    );
    names = [
      ...names,
      ...Array.from(new Set(uniqueClasses.map((c) => c.name))),
    ];

    for (const cls of uniqueClasses) pathForClass(cls);

    for (const cls of uniqueClasses) {
      current = cls;
      const imports: Set<string> = new Set();

      const hasInJs = isInJs(cls.simpleName);
      const oldSimpleName = cls.simpleName;
      cls.simpleName = resolveCommonTypes(cls.simpleName);
      let content = `// ${cls.name}\n`;
      content += `export ${cls.isInterface ? "interface" : "class"} ${
        cls.simpleName
      } ${resolveExtends(cls, imports)} ${resolveImplements(cls, imports)} {\n`;

      if (!cls.isInterface)
        cls.constructors.forEach(
          (c) =>
            (content += `  constructor(${generateParams(
              c.params,
              imports
            )});\n`)
        );
      cls.methods.forEach(
        (m) =>
          (content += `${resolveModifiers(m)}${m.name}(${generateParams(
            m.params,
            imports
          )}): ${mapTypeResolvingCommons(m.returnType, imports)};\n`)
      );
      cls.fields.forEach(
        (f) =>
          (content += `${f.isStatic ? "static " : ""}${
            f.name
          }: ${mapTypeResolvingCommons(f.type, imports)};\n`)
      );

      content += `}\n`;
      if (hasInJs) {
        content += extendsJSClass(cls.simpleName, oldSimpleName) + "\n";
        content += customMethods(cls.simpleName, oldSimpleName) + "\n";
      }

      if (cls.simpleName !== oldSimpleName)
        content += `\nexport  {${cls.simpleName} as ${oldSimpleName}};`;

      content += `\nexport default ${cls.simpleName};`;

      content = Array.from(imports).filter(Boolean).join("\n") + "\n" + content;
      fs.writeFileSync(pathImports[cls.name]!!, content);
    }
  }

  function extendsJSClass(simpleName: string, oldSimpleName: string) {
    let content = "";

    content += `declare global {\n`;
    content += `  interface ${oldSimpleName} extends ${simpleName} {\n`;
    content += `  }`;
    content += `\n}`;
    return content;
  }

  function createGlobalForPackage(packagePath: string) {
    const files = fs.readdirSync(packagePath);
    let content = "";
    files.forEach((file) => {
      if (fs.lstatSync(path.join(packagePath, file)).isDirectory()) {
        return createGlobalForPackage(path.join(packagePath, file));
      }
      let name = path.parse(file).name.replace(".d", "");
      // Remove ".d"

      if (name === "index") return;
      // const exportName = resolveCommonTypes(name);
      content += `export { ${name} } from "./${name}";\n`;
    });
    fs.writeFileSync(path.join(packagePath, "index.d.ts"), content);
  }

  // === Execução ===
  createTypes();

  // gera globals por pacote
  const javaDir = path.join(BASE_FOLDER, PACKAGE_NAME);

  if (!fs.existsSync(javaDir))
    // create dir
    fs.mkdirSync(javaDir, { recursive: true });

  fs.readdirSync(javaDir)
    .filter((f) => fs.lstatSync(path.join(javaDir, f)).isDirectory())
    .forEach((pkg) => {
      const filePath = path.join(javaDir, pkg);
      if (filePath === BASE_FOLDER) return;
      createGlobalForPackage(filePath);
    });
  // generate index.d.ts for pkg
  createGlobalForPackage(javaDir);

  // createPackagesDTS();
  savePathImports("./classes.json");
  console.log("✅ Tipos e namespaces gerados com sucesso!", javaDir);
}

// get all jsons from "./json"
const jsons = fs
  .readdirSync("./json")
  .filter((f) => f.endsWith("jdk.json"))
  .map((f) => path.join("./json", f));

// fs.rmSync(BASE_FOLDER, { recursive: true, force: true });

function toDirectImport(cls: string) {
  let simpleName = cls.split(".").pop() || "any";

  simpleName = resolveCommonTypes(simpleName);
  const targetFile = pathImports[cls];

  let rel = path
    .relative(path.dirname(BASE_FOLDER), targetFile || "")
    .replace(/\.d\.ts$/, "");
  if (!rel.startsWith(".")) rel = "./" + rel;
  rel = rel.split(path.sep).slice(1).join("/");

  return `import type { ${simpleName} } from "${rel}";`;
}
function createIndex() {
  const imports: Set<string> = new Set();

  const classes = [
    "br.com.sankhya.extensions.actionbutton.ContextoAcao",
    "java.lang.Object",
    "java.lang.reflect.Array",
  ];
  let content = "";

  // Declare variables
  content += `declare global {
  var mensagem: string | null | undefined;
  var contexto: ContextoAcao;
}\n`;
  classes.forEach((className) => {
    const simpleName = className.split(".").pop() || "Any";
    if (simpleName === "ContextoAcao")
      content += customMethods(`Java${simpleName}`, simpleName) + "\n";
    imports.add(toDirectImport(className) || "");
  });
  const indexPath = path.join(BASE_FOLDER, "index.d.ts");
  // create file
  if (!fs.existsSync(BASE_FOLDER))
    fs.mkdirSync(BASE_FOLDER, { recursive: true });

  content = Array.from(imports).filter(Boolean).join("\n") + "\n" + content;
  content += `export {}`;
  fs.writeFileSync(indexPath, content);
}

jsons.forEach((json) => {
  // if (!json.endsWith("sanws.json")) return;
  const jdk: PackageInfo = JSON.parse(fs.readFileSync(json, "utf8"));

  generateTypes(json, jdk.group.replaceAll(".", "/"));
});

createIndex();
