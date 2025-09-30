this.Java = this.Java ?? {
  type: (cls) => importClass(cls),
  from: (obj) => objectFrom(obj),
};

function importClass(cls) {
  return cls.split(".").reduce((obj, part) => obj[part], Packages);
}
function objectFrom(obj) {
  if (obj == null) return obj;

  try {
    const JavaMap = Java.type("java.util.Map");
    const JavaList = Java.type("java.util.Collection");
    const JavaArray = Java.type("java.lang.reflect.Array");

    if (obj instanceof JavaMap) {
      const result = {};
      const it = obj.entrySet().iterator();
      while (it.hasNext()) {
        const e = it.next();
        result[e.getKey()] = objectFrom(e.getValue());
      }
      return result;
    }

    if (obj instanceof JavaList) {
      const arr = [];
      for (let i = 0; i < obj.size(); i++) arr.push(objectFrom(obj.get(i)));
      return arr;
    }

    if (obj.getClass && obj.getClass().isArray()) {
      const len = JavaArray.getLength(obj);
      const arr = [];
      for (let i = 0; i < len; i++) arr.push(objectFrom(JavaArray.get(obj, i)));
      return arr;
    }
  } catch (e) {
    // Silenciar erro para compatibilidade
  }

  return obj;
}
this.Java = Java;

(function (global) {
  // Inicializa ou reutiliza Java

  // Função genérica para criar polyfills
  const _polyfill = (obj, key, fn) => {
    if (obj !== undefined && !obj[key]) obj[key] = fn;
  };

  // ===== Função objectFrom =====

  // ===== Symbol =====
  if (typeof global.Symbol !== "function") {
    let id = 0;
    const registry = {};
    const Symbol = (description) => {
      if (new.target) throw new TypeError("Symbol is not a constructor");
      const tag = `@@Symbol(${description ?? ""}):${id++}`;
      return { toString: () => tag };
    };
    _polyfill(Symbol, "for", (key) => (registry[key] ??= Symbol(key)));
    _polyfill(Symbol, "keyFor", (sym) => {
      for (let k in registry) if (registry[k] === sym) return k;
    });
    Symbol.iterator = Symbol("iterator");
    global.Symbol = Symbol;
  }

  // ===== Iteradores =====
  const makeIterator = (arr) => {
    let i = 0;
    return {
      next: () =>
        i < arr.length ? { value: arr[i++], done: false } : { done: true },
    };
  };
  _polyfill(Array.prototype, Symbol.iterator, function () {
    return makeIterator(this);
  });

  ["java.util.List", "java.util.Map", "java.util.Set"].forEach((cls) => {
    try {
      const JC = Java.type(cls);
      if (JC && !JC.prototype[Symbol.iterator]) {
        _polyfill(JC.prototype, Symbol.iterator, function () {
          const it =
            cls === "java.util.Map"
              ? this.entrySet().iterator()
              : this.iterator();
          return {
            next: () => {
              if (!it.hasNext()) return { done: true };
              if (cls === "java.util.Map") {
                const e = it.next();
                return {
                  value: { key: e.getKey(), value: e.getValue() },
                  done: false,
                };
              }
              return { value: it.next(), done: false };
            },
          };
        });
      }
    } catch {}
  });

  // ===== Object polyfills =====
  _polyfill(Object, "fromJava", objectFrom);
  _polyfill(Object, "isJavaObject", function (obj) {
    const JavaClass = Java.type("java.lang.Class");

    return obj?.getClass !== undefined && obj.getClass() instanceof JavaClass;
  });

  // ===== Array estático =====
  _polyfill(Array, "fromJava", (obj) => (obj == null ? [] : Java.from(obj)));
})(this);
