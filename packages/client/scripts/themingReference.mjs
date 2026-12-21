/* eslint-disable no-undef */

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { format, resolveConfig } from "prettier";
import ts from "typescript";

// Anchor every path to this file so the script behaves the same from any cwd.
const scriptsFolder = dirname(fileURLToPath(import.meta.url));
const packageFolder = resolve(scriptsFolder, "..");
const repoFolder = resolve(packageFolder, "..", "..");
const outputFile = resolve(repoFolder, "doc", "src", "theming", "reference.md");

/**
 * Folders (relative to the client package) scanned for hooks and variables
 */
const SOURCE_FOLDERS = ["src", "components"];

/**
 * Individual files (relative to the client package) also scanned, e.g. for
 * keyframes declared in the Panda config
 */
const SOURCE_FILES = ["panda.config.ts"];

/**
 * Selector hook attributes, anything else starting with data- on a hooked
 * element is reported as a state attribute
 */
const HOOK_ATTRIBUTES = ["data-component", "data-part", "data-action"];

/**
 * data-* attributes used internally by the app rather than for theming,
 * left out of the reference so they aren't mistaken for stable hooks
 */
const INTERNAL_ATTRIBUTES = new Set([
  // mention counts, read by UnreadCallout
  "data-mentions",
]);

/**
 * Components scoping shared parts (`<HookScope value="...">`), name to
 * locations, and shared parts (`part("...")` from usePart), name to locations
 */
const scopes = new Map();
const sharedParts = new Map();

/**
 * Components rendered in each scope, as `file\u0001name` references so they
 * resolve the way the referencing file does
 */
const scopeTags = new Map();

/**
 * Components providing a scope (the function around <HookScope>), component
 * name to scope, e.g. MessageContainer to "message"
 */
const scopeProviders = new Map();

/**
 * Scopes provided in each file
 */
const fileScopeMap = new Map();

/**
 * Components each function renders (JSX tags and capitalised identifiers,
 * which covers maps like `{ a: RenderAnchor }`), keyed by `file#name` since
 * private helpers (e.g. Entry) share names across files
 */
const functionRenders = new Map();

/**
 * Function declarations by name: file and whether exported
 */
const functionIndex = new Map();

/**
 * Names each file declares itself (functions and variables) and imports,
 * to resolve references like a local `const Invite = styled(...)`
 */
const fileDeclarations = new Map();
const fileImports = new Map();

/**
 * Exported component namespaces, e.g. `Profile.Banner` to ProfileBanner
 */
const namespaceMembers = new Map();

/**
 * Functions that set a scope of their own (even an empty one), so that a
 * render chain from an outer scope stops there
 */
const scopeBoundaries = new Set();

/**
 * Capitalised names referenced in each file providing a scope
 */
const fileReferences = new Map();

/**
 * Shared components given a part name at the call site, e.g.
 * <Avatar hookPart="role-icon">
 */
const hookPartSites = [];

/**
 * Shared components given state attributes by their caller (e.g.
 * `<MenuButton data-unread>`), recorded under the caller's scopes
 */
const scopedPartSites = [];

/**
 * Shared components that spread part("...") onto their root together with the
 * caller's props, component name to part name, e.g. MenuButton to "item"
 */
const partComponents = new Map();

/**
 * Styled components carrying hook defaultProps, as `file#name`, so that files
 * importing them (e.g. SidebarBase) merge their callers' state attributes in
 */
const styledHookIndex = new Map();

/**
 * Add a location to a name in a map of sets
 * @param {Map<string, Set<string>>} map Map
 * @param {string} name Name
 * @param {string} at Location
 */
function addLocation(map, name, at) {
  map.set(name, (map.get(name) ?? new Set()).add(at));
}

/**
 * Variables read with a fallback, var(--name, fallback), are treated as
 * themeable. These are used with a fallback but are internal plumbing.
 */
const IGNORED_VARIABLE_PREFIXES = [
  "--md-sys-",
  "--mdui-",
  // private plumbing, e.g. --_message-author-color
  "--_",
];
/**
 * Variables read without a fallback, var(--name), into private plumbing, e.g.
 * `"--_coloured-text-override": "var(--message-author-color)"`, so that the
 * plumbing can tell whether they're set. Keyed by the private property, this
 * describes what's used when the variable isn't set.
 */
const PLUMBED_FALLBACKS = {
  "--_coloured-text-override": "`--coloured-text-color`, then the role colour",
  "--_coloured-text-solid": "the role colour",
  "--_coloured-text-default": "the inherited colour",
};
const IGNORED_VARIABLES = new Set([
  "--start-number",
  "--cm-left-padding",
  "--indicator-scale",
]);

/**
 * Recursively list source files under a folder
 * @param {string} folder Absolute folder path
 * @returns {Promise<string[]>} Absolute file paths
 */
async function listSourceFiles(folder) {
  const entries = await readdir(folder, { recursive: true });
  return entries
    .filter((entry) => /\.tsx?$/.test(entry))
    .filter((entry) => !/\.(test|spec|d)\.tsx?$/.test(entry))
    .filter((entry) => !entry.split(/[\\/]/).includes("node_modules"))
    .map((entry) => join(folder, entry));
}

/**
 * Read the static value of an attribute initialiser or property value
 * @param {ts.Node | undefined} node Node
 * @returns {{ values: string[], dynamic: boolean }} String literals found, and
 * whether anything else could also be produced
 */
function staticValues(node) {
  if (!node) return { values: [""], dynamic: false };
  if (ts.isJsxExpression(node)) return staticValues(node.expression);
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
    return { values: [node.text], dynamic: false };
  if (ts.isParenthesizedExpression(node)) return staticValues(node.expression);
  if (ts.isConditionalExpression(node)) {
    const a = staticValues(node.whenTrue);
    const b = staticValues(node.whenFalse);
    return {
      values: [...a.values, ...b.values],
      dynamic: a.dynamic || b.dynamic,
    };
  }
  if (
    ts.isBinaryExpression(node) &&
    [ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken].includes(
      node.operatorToken.kind,
    )
  ) {
    // `x || undefined` is a present/absent attribute
    if (
      ts.isIdentifier(node.right) &&
      node.right.text === "undefined" &&
      node.operatorToken.kind === ts.SyntaxKind.BarBarToken
    )
      return { values: [""], dynamic: false };

    // left side is usually the dynamic value, right side a literal default
    const left = staticValues(node.left);
    const right = staticValues(node.right);
    return {
      values: [...left.values, ...right.values],
      dynamic: left.dynamic || right.dynamic,
    };
  }
  if (node.kind === ts.SyntaxKind.UndefinedKeyword) {
    return { values: [], dynamic: false };
  }
  if (ts.isIdentifier(node) && node.text === "undefined") {
    return { values: [], dynamic: false };
  }
  return { values: [], dynamic: true };
}

/**
 * Collect data-* attributes from a JSX element or a defaultProps object
 * @param {ts.NodeArray<ts.JsxAttributeLike | ts.ObjectLiteralElementLike>} properties
 * @returns {Map<string, { values: string[], dynamic: boolean }>}
 */
function dataAttributes(properties) {
  const attributes = new Map();
  for (const property of properties) {
    let name, value;
    if (ts.isJsxAttribute(property)) {
      name = property.name.getText();
      value = property.initializer;
    } else if (ts.isPropertyAssignment(property)) {
      name = ts.isStringLiteral(property.name)
        ? property.name.text
        : property.name.getText();
      value = property.initializer;
    } else continue;

    if (name.startsWith("data-")) attributes.set(name, staticValues(value));
  }
  return attributes;
}

/**
 * Find the defaultProps object passed to a styled() call, if any
 * @param {ts.CallExpression} call Call expression
 * @returns {ts.ObjectLiteralExpression | undefined}
 */
function styledDefaultProps(call) {
  if (!ts.isIdentifier(call.expression) || call.expression.text !== "styled")
    return;
  const options = call.arguments[2];
  if (!options || !ts.isObjectLiteralExpression(options)) return;
  const defaults = options.properties.find(
    (p) => ts.isPropertyAssignment(p) && p.name.getText() === "defaultProps",
  );
  if (
    defaults &&
    ts.isPropertyAssignment(defaults) &&
    ts.isObjectLiteralExpression(defaults.initializer)
  )
    return defaults.initializer;
}

/**
 * Index the styled() declarations in a file that carry hook defaultProps
 * @param {ts.SourceFile} source Source file
 */
function findStyledHooks(source) {
  (function visit(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer &&
      ts.isCallExpression(node.initializer)
    ) {
      const defaults = styledDefaultProps(node.initializer);
      if (defaults) {
        const attributes = dataAttributes(defaults.properties);
        if (attributes.has("data-component"))
          styledHookIndex.set(
            `${source.fileName}#${node.name.text}`,
            attributes,
          );
      }
    }
    ts.forEachChild(node, visit);
  })(source);
}

/**
 * Resolve a relative import to a scanned source file
 * @param {string} fromFile File the import is in
 * @param {string} specifier Module specifier, e.g. "./common"
 * @param {Set<string>} files Scanned source files
 * @returns {string | undefined}
 */
function resolveImport(fromFile, specifier, files) {
  if (!specifier.startsWith(".")) return;
  const base = resolve(dirname(fromFile), specifier);
  return [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, "index.ts"),
    join(base, "index.tsx"),
  ].find((file) => files.has(file));
}

/**
 * Styled components with hook defaultProps that a file imports, by local name
 * @param {ts.SourceFile} source Source file
 * @param {Set<string>} files Scanned source files
 * @returns {Map<string, Map>}
 */
function importedStyledHooks(source, files) {
  const imported = new Map();
  for (const statement of source.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier)
    )
      continue;
    const bindings = statement.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    const target = resolveImport(
      source.fileName,
      statement.moduleSpecifier.text,
      files,
    );
    if (!target) continue;
    for (const element of bindings.elements) {
      const attributes = styledHookIndex.get(
        `${target}#${(element.propertyName ?? element.name).text}`,
      );
      if (attributes) imported.set(element.name.text, attributes);
    }
  }
  return imported;
}

/**
 * Pull every var(--name, fallback) out of a string, handling nested var()
 * @param {string} text Text
 * @returns {{ name: string, fallback: string }[]}
 */
function fallbackVariables(text) {
  const found = [];
  const pattern = /var\(\s*(--[\w-]+)\s*,/g;
  let match;
  while ((match = pattern.exec(text))) {
    // scan to the closing bracket of this var()
    let depth = 1;
    let i = pattern.lastIndex;
    for (; i < text.length && depth > 0; i++) {
      if (text[i] === "(") depth++;
      else if (text[i] === ")") depth--;
    }
    found.push({
      name: match[1],
      fallback: text.slice(pattern.lastIndex, i - 1).trim(),
    });
  }
  return found;
}

/**
 * Pull every var(--name) without a fallback out of a string
 * @param {string} text Text
 * @returns {string[]} Variable names
 */
function bareVariables(text) {
  return [...text.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)].map((m) => m[1]);
}

/**
 * Whether a variable should be listed as themeable
 * @param {string} name Variable name
 */
function isThemeable(name) {
  return (
    !IGNORED_VARIABLES.has(name) &&
    !IGNORED_VARIABLE_PREFIXES.some((prefix) => name.startsWith(prefix))
  );
}

/**
 * Scan a single file
 * @param {ts.SourceFile} source Parsed source file
 * @param {Map} hooks Hooks keyed by component/part
 * @param {Map} variables Variables keyed by name
 * @param {Set<string>} files Scanned source files, to resolve imports
 */
function scanFile(source, hooks, variables, files) {
  const file = source.fileName;
  const location = (node) =>
    `${relative(packageFolder, file)}:${
      source.getLineAndCharacterOfPosition(node.getStart()).line + 1
    }`;

  // styled components declared in or imported by this file that carry hook
  // defaultProps
  const styledHooks = importedStyledHooks(source, files);

  /**
   * Record a hooked element
   */
  function record(attributes, node) {
    const component = attributes.get("data-component");
    if (!component) return;

    for (const componentName of component.values) {
      for (const part of attributes.get("data-part")?.values ?? ["?"]) {
        const key = `${componentName}\u0000${part}`;
        const entry = hooks.get(key) ?? {
          component: componentName,
          part,
          actions: new Set(),
          states: new Map(),
          locations: new Set(),
        };

        for (const action of attributes.get("data-action")?.values ?? [])
          entry.actions.add(action);

        for (const [name, value] of attributes) {
          if (HOOK_ATTRIBUTES.includes(name) || INTERNAL_ATTRIBUTES.has(name))
            continue;
          const state = entry.states.get(name) ?? {
            values: new Set(),
            dynamic: false,
          };
          value.values.forEach((v) => state.values.add(v));
          state.dynamic ||= value.dynamic;
          entry.states.set(name, state);
        }

        entry.locations.add(location(node));
        hooks.set(key, entry);
      }
    }
  }

  /**
   * First pass: styled() declarations with hook defaultProps
   */
  function findStyled(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer &&
      ts.isCallExpression(node.initializer)
    ) {
      const defaults = styledDefaultProps(node.initializer);
      if (defaults) {
        const attributes = dataAttributes(defaults.properties);
        if (attributes.has("data-component")) {
          styledHooks.set(node.name.text, attributes);
          record(attributes, node);
        }
      }
    }
    ts.forEachChild(node, findStyled);
  }

  /**
   * Second pass: JSX elements, hook objects and string literals
   */
  function visit(node) {
    // hook attributes built in plain objects, e.g. a helper returning
    // { "data-component": "emoji-picker", "data-part": "emoji", ... }
    if (
      ts.isObjectLiteralExpression(node) &&
      !(
        ts.isPropertyAssignment(node.parent) &&
        node.parent.name.getText() === "defaultProps"
      )
    ) {
      const attributes = dataAttributes(node.properties);
      if (attributes.has("data-component")) record(attributes, node);
    }

    // <HookScope value="...">
    if (
      ts.isJsxOpeningElement(node) &&
      node.tagName.getText() === "HookScope"
    ) {
      const value = node.attributes.properties.find(
        (p) => ts.isJsxAttribute(p) && p.name.getText() === "value",
      );
      for (const scope of staticValues(value?.initializer).values)
        addLocation(scopes, scope, location(node));
    }

    // part("...") in shared components, which takes the enclosing scope
    if (
      usesPart &&
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node))
    ) {
      for (const spread of node.attributes.properties.filter(
        ts.isJsxSpreadAttribute,
      )) {
        const expr = spread.expression;
        if (!ts.isCallExpression(expr) || !ts.isIdentifier(expr.expression))
          continue;

        // either part("x") directly, or a local helper returning it
        const helper =
          expr.expression.text === "part"
            ? undefined
            : helperObject(source, expr.expression.text);
        const name =
          expr.expression.text === "part"
            ? staticValues(expr.arguments[0]).values[0]
            : helper && wrappedPart(source, expr.expression.text);
        if (!name) continue;

        let fn = node.parent;
        while (fn && !(ts.isFunctionDeclaration(fn) && fn.name)) fn = fn.parent;

        addSharedPart(
          name,
          fn && `${file}#${fn.name.text}`,
          location(node),
          new Map([
            ...(helper ? dataAttributes(helper.properties) : []),
            ...dataAttributes(node.attributes.properties),
          ]),
        );
      }
    }

    // usePart()("...") used directly, e.g. on elements created by hand
    if (
      ts.isCallExpression(node) &&
      ts.isCallExpression(node.expression) &&
      ts.isIdentifier(node.expression.expression) &&
      node.expression.expression.text === "usePart"
    ) {
      let fn = node.parent;
      while (fn && !(ts.isFunctionDeclaration(fn) && fn.name)) fn = fn.parent;
      for (const name of staticValues(node.arguments[0]).values)
        addSharedPart(
          name,
          fn && `${file}#${fn.name.text}`,
          location(node),
          new Map(),
        );
    }

    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      // <Avatar hookPart="...">
      const hookPart = node.attributes.properties.find(
        (p) => ts.isJsxAttribute(p) && p.name.getText() === "hookPart",
      );
      if (hookPart)
        for (const name of staticValues(hookPart.initializer).values)
          hookPartSites.push({
            name,
            owner: enclosingFunction(node, file),
            at: location(node),
            nestedIn: enclosingScopes(node),
          });

      const attributes = dataAttributes(node.attributes.properties);
      const inherited = styledHooks.get(node.tagName.getText());
      const scopedPart = partComponents.get(node.tagName.getText());
      if (scopedPart && attributes.size && !attributes.has("data-component")) {
        // a shared component taking its caller's scope, e.g. <MenuButton>,
        // resolved once render chains are known (see addScopedParts)
        scopedPartSites.push({
          owner: enclosingFunction(node, file),
          nestedIn: enclosingScopes(node),
          record: (scopeList) =>
            record(
              new Map([
                ["data-component", { values: scopeList, dynamic: false }],
                ["data-part", { values: [scopedPart], dynamic: false }],
                ...attributes,
              ]),
              node,
            ),
        });
      } else if (inherited && attributes.size) {
        record(new Map([...inherited, ...attributes]), node);
      } else {
        record(attributes, node);
      }
    }

    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      const add = (name, fallback, described) => {
        if (!isThemeable(name)) return;
        const entry = variables.get(name) ?? {
          fallbacks: new Set(),
          described: new Set(),
          locations: new Set(),
        };
        // a fallback to private plumbing alone, e.g. var(--_x), means
        // nothing to a theme, so only the location is listed
        if (!/^var\(\s*--_[\w-]+\s*\)$/.test(fallback))
          entry[described ? "described" : "fallbacks"].add(fallback);
        entry.locations.add(location(node));
        variables.set(name, entry);
      };

      for (const { name, fallback } of fallbackVariables(node.text))
        add(name, fallback, false);

      // a theme variable fed into private plumbing, e.g.
      // { "--_coloured-text-override": "var(--message-author-color)" }
      const property =
        ts.isPropertyAssignment(node.parent) &&
        node.parent.initializer === node &&
        ts.isStringLiteral(node.parent.name)
          ? node.parent.name.text
          : undefined;
      if (property?.startsWith("--_")) {
        for (const name of bareVariables(node.text)) {
          if (!isThemeable(name)) continue;
          const described = PLUMBED_FALLBACKS[property];
          if (!described)
            throw new Error(
              `${location(node)}: ${name} is fed into ${property}, add it to PLUMBED_FALLBACKS`,
            );
          add(name, described, true);
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  // only treat part() as a hook in files that get it from usePart()
  const usesPart = source.text.includes("usePart()");

  // scopes provided in this file, which shared components here render under
  const fileScopes = [];
  (function findScopes(node) {
    if (
      ts.isJsxOpeningElement(node) &&
      node.tagName.getText() === "HookScope"
    ) {
      const value = node.attributes.properties.find(
        (p) => ts.isJsxAttribute(p) && p.name.getText() === "value",
      );
      fileScopes.push(...staticValues(value?.initializer).values);
    }
    ts.forEachChild(node, findScopes);
  })(source);

  fileScopeMap.set(file, fileScopes);
  // components used as values rather than tags (e.g. the Markdown component
  // map) can't be traced to a scope, so take every scope in the file. Tags
  // are traced precisely below, by nesting and render chains
  if (fileScopes.length) fileReferences.set(file, valueReferences(source));

  // roots are kept with their file, so names resolve like that file does

  // remember which components each scope renders: anything nested inside a
  // scope provider, e.g. <Avatar> inside <MessageContainer> in Message.tsx.
  // Not the whole file, which may provide several scopes or only scope a
  // small part of what it renders (e.g. the header on the Friends page)
  (function findTags(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      for (const scope of enclosingScopes(node)) {
        const refs = scopeTags.get(scope) ?? new Set();
        refs.add(`${file}\u0001${node.tagName.getText()}`);
        scopeTags.set(scope, refs);
      }
    }
    ts.forEachChild(node, findTags);
  })(source);

  findStyled(source);
  visit(source);
}

/**
 * The named function declaration a node is in, as `file#name`
 * @param {ts.Node} node Node
 * @param {string} file File the node is in
 */
function enclosingFunction(node, file) {
  let fn = node.parent;
  while (fn && !(ts.isFunctionDeclaration(fn) && fn.name)) fn = fn.parent;
  return fn && `${file}#${fn.name.text}`;
}

/**
 * Capitalised names used as values rather than rendered as tags or declared,
 * e.g. RenderAnchor in `{ a: RenderAnchor }`
 * @param {ts.Node} root Node to search
 */
function valueReferences(root) {
  const names = new Set();
  (function visit(node) {
    if (
      ts.isTypeNode(node) ||
      ts.isImportDeclaration(node) ||
      ts.isJsxClosingElement(node)
    )
      return;
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      ts.forEachChild(node.attributes, visit);
      return;
    }
    if (ts.isIdentifier(node) && /^[A-Z][a-z]/.test(node.text)) {
      const parent = node.parent;
      const declared =
        (ts.isFunctionDeclaration(parent) ||
          ts.isVariableDeclaration(parent) ||
          ts.isClassDeclaration(parent) ||
          ts.isInterfaceDeclaration(parent) ||
          ts.isTypeAliasDeclaration(parent) ||
          ts.isPropertyAssignment(parent) ||
          ts.isPropertyAccessExpression(parent)) &&
        parent.name === node;
      if (!declared) names.add(node.text);
    }
    ts.forEachChild(node, visit);
  })(root);
  return names;
}

/**
 * Record a shared part and the state attributes it sets itself
 * @param {string} name Part name
 * @param {string | undefined} owner Component rendering the part, as
 * `file#function`
 * @param {string} at Location
 * @param {Map} attributes data-* attributes on the element
 */
function addSharedPart(name, owner, at, attributes) {
  const entry = sharedParts.get(name) ?? {
    owners: new Set(),
    locations: new Set(),
    attributes: new Map(),
  };
  if (owner) entry.owners.add(owner);
  entry.locations.add(at);
  for (const [key, value] of attributes) {
    const existing = entry.attributes.get(key);
    entry.attributes.set(
      key,
      existing
        ? {
            values: [...new Set([...existing.values, ...value.values])],
            dynamic: existing.dynamic || value.dynamic,
          }
        : value,
    );
  }
  sharedParts.set(name, entry);
}

/**
 * Find the object literal returned by a local helper, e.g.
 * `const rootHooks = () => ({ ...part("item"), "data-selected": ... })`
 * @param {ts.SourceFile} source Source file
 * @param {string} helper Helper name
 * @returns {ts.ObjectLiteralExpression | undefined}
 */
function helperObject(source, helper) {
  let found;
  (function visit(node) {
    if (
      !found &&
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === helper &&
      node.initializer
    ) {
      (function inner(child) {
        if (!found && ts.isObjectLiteralExpression(child)) found = child;
        ts.forEachChild(child, inner);
      })(node.initializer);
    }
    ts.forEachChild(node, visit);
  })(source);
  return found;
}

/**
 * Find components that wrap their output in a scope, so that children passed
 * to them render in that scope
 * @param {ts.SourceFile} source Source file
 */
function findScopeProviders(source) {
  (function visit(node) {
    if (
      ts.isJsxOpeningElement(node) &&
      node.tagName.getText() === "HookScope"
    ) {
      const value = node.attributes.properties.find(
        (p) => ts.isJsxAttribute(p) && p.name.getText() === "value",
      );
      let fn = node.parent;
      while (fn && !(ts.isFunctionDeclaration(fn) && fn.name)) fn = fn.parent;
      if (fn) {
        scopeBoundaries.add(fn.name.text);
        for (const scope of staticValues(value?.initializer).values)
          scopeProviders.set(fn.name.text, scope);
      }
    }

    // functions by name, to follow render chains into scopes
    if (ts.isFunctionDeclaration(node) && node.name && node.body) {
      const name = node.name.text;
      const exported = !!node.modifiers?.some(
        (m) => m.kind === ts.SyntaxKind.ExportKeyword,
      );
      functionIndex.set(name, [
        ...(functionIndex.get(name) ?? []),
        { file: source.fileName, exported },
      ]);
    }
    ts.forEachChild(node, visit);
  })(source);
}

/**
 * Record what each function renders, once all scope providers are known
 * @param {ts.SourceFile} source Source file
 */
function findFunctionRenders(source) {
  const declared = new Set();
  const imported = new Set();
  for (const statement of source.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name)
      declared.add(statement.name.text);
    if (ts.isVariableStatement(statement))
      for (const d of statement.declarationList.declarations)
        if (ts.isIdentifier(d.name)) declared.add(d.name.text);
    if (ts.isImportDeclaration(statement) && statement.importClause) {
      const clause = statement.importClause;
      if (clause.name) imported.add(clause.name.text);
      const bindings = clause.namedBindings;
      if (bindings && ts.isNamedImports(bindings))
        for (const e of bindings.elements) imported.add(e.name.text);
    }
  }
  fileDeclarations.set(source.fileName, declared);
  fileImports.set(source.fileName, imported);

  // `export const Profile = { Banner: ProfileBanner, ... }`
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const d of statement.declarationList.declarations) {
      if (
        !ts.isIdentifier(d.name) ||
        !d.initializer ||
        !ts.isObjectLiteralExpression(d.initializer)
      )
        continue;
      for (const property of d.initializer.properties)
        if (
          ts.isPropertyAssignment(property) &&
          ts.isIdentifier(property.initializer)
        )
          namespaceMembers.set(
            `${d.name.text}.${property.name.getText()}`,
            property.initializer.text,
          );
    }
  }

  (function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name && node.body)
      functionRenders.set(
        `${source.fileName}#${node.name.text}`,
        renderedNames(node.body),
      );
    ts.forEachChild(node, visit);
  })(source);
}

/**
 * Resolve a referenced component name to function keys: a declaration in the
 * same file if there is one, otherwise exported declarations elsewhere
 * @param {string} name Component name
 * @param {string | undefined} fromFile File the reference is in
 * @returns {string[]} `file#name` keys
 */
function resolveFunction(name, fromFile) {
  // Namespace.Member, resolved through the namespace object
  if (name.includes(".")) {
    const target = namespaceMembers.get(name);
    if (!target) return [];
    const [namespace] = name.split(".");
    if (fromFile && !fileImports.get(fromFile)?.has(namespace)) return [];
    return resolveFunction(target);
  }

  const declarations = functionIndex.get(name) ?? [];
  const local = declarations.find((d) => d.file === fromFile);
  if (local) return [`${local.file}#${name}`];

  // a local non-function (e.g. a styled element) or a name never imported
  // here isn't the exported component of the same name
  if (fromFile) {
    if (fileDeclarations.get(fromFile)?.has(name)) return [];
    if (!fileImports.get(fromFile)?.has(name)) return [];
  }

  return declarations.filter((d) => d.exported).map((d) => `${d.file}#${name}`);
}

/**
 * Capitalised JSX tags and identifiers used under a node
 * @param {ts.Node} root Node
 * @returns {Set<string>}
 */
function renderedNames(root) {
  const names = new Set();
  (function visit(node) {
    // type annotations (e.g. `message: Message`) and imports aren't renders
    if (ts.isTypeNode(node) || ts.isImportDeclaration(node)) return;

    // anything inside a scope provider (children or props) renders in that
    // scope instead, e.g. <MessageContainer avatar={<Avatar />}>
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const opening = ts.isJsxElement(node) ? node.openingElement : node;
      const tag = opening.tagName.getText();
      if (tag === "HookScope" || scopeProviders.has(tag)) {
        names.add(tag);
        return;
      }
    }

    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      // a shared component given its own part name only renders that part
      const renamed = node.attributes.properties.some(
        (p) => ts.isJsxAttribute(p) && p.name.getText() === "hookPart",
      );
      if (!renamed) names.add(node.tagName.getText());
      // the tag name itself is not another reference
      ts.forEachChild(node.attributes, visit);
      return;
    } else if (ts.isIdentifier(node) && /^[A-Z]/.test(node.text))
      names.add(node.text);
    ts.forEachChild(node, visit);
  })(root);
  return names;
}

/**
 * Scopes a JSX node is lexically nested in, through <HookScope> or a scope
 * provider component
 * @param {ts.Node} node Node
 * @returns {string[]}
 */
function enclosingScopes(node) {
  const found = [];
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (!ts.isJsxElement(parent)) continue;
    const opening = parent.openingElement;
    const tag = opening.tagName.getText();
    if (tag === "HookScope") {
      const value = opening.attributes.properties.find(
        (p) => ts.isJsxAttribute(p) && p.name.getText() === "value",
      );
      found.push(...staticValues(value?.initializer).values);
    } else if (scopeProviders.has(tag)) {
      found.push(scopeProviders.get(tag));
    }
    // the innermost provider wins, as with useContext
    if (found.length) return found;
  }
  return found;
}

/**
 * Parse a source file
 * @param {string} file Absolute path
 * @returns {Promise<ts.SourceFile>}
 */
async function parseFile(file) {
  return ts.createSourceFile(
    file,
    await readFile(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
}

/**
 * Find shared components whose root spreads part("...") alongside the
 * caller's props, so data-* attributes at call sites belong to that part
 * @param {ts.SourceFile} source Source file
 */
function findPartComponents(source) {
  if (!source.text.includes("usePart()")) return;

  (function visit(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const spreads = node.attributes.properties.filter(
        ts.isJsxSpreadAttribute,
      );
      const partCall = spreads
        .map((spread) => spread.expression)
        .find(
          (expr) =>
            ts.isCallExpression(expr) &&
            ts.isIdentifier(expr.expression) &&
            expr.expression.text === "part",
        );

      // part() may also be wrapped, e.g. {...rootHooks()} returning part()
      const rootPart =
        partCall ??
        spreads
          .map((spread) => spread.expression)
          .find(
            (expr) =>
              ts.isCallExpression(expr) &&
              ts.isIdentifier(expr.expression) &&
              expr.expression.text !== "part",
          );

      if (rootPart && spreads.length > 1) {
        let fn = node.parent;
        while (fn && !(ts.isFunctionDeclaration(fn) && fn.name)) fn = fn.parent;

        const name = partCall
          ? staticValues(partCall.arguments[0]).values[0]
          : wrappedPart(source, rootPart.expression.text);

        if (fn && name) partComponents.set(fn.name.text, name);
      }
    }
    ts.forEachChild(node, visit);
  })(source);
}

/**
 * Resolve the part name from a local helper returning { ...part("x"), ... }
 * @param {ts.SourceFile} source Source file
 * @param {string} helper Helper function name
 * @returns {string | undefined}
 */
function wrappedPart(source, helper) {
  let found;
  (function visit(node) {
    if (
      !found &&
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === helper &&
      node.initializer
    ) {
      (function inner(child) {
        if (
          !found &&
          ts.isCallExpression(child) &&
          ts.isIdentifier(child.expression) &&
          child.expression.text === "part"
        )
          found = staticValues(child.arguments[0]).values[0];
        ts.forEachChild(child, inner);
      })(node.initializer);
    }
    ts.forEachChild(node, visit);
  })(source);
  return found;
}

/**
 * Add shared parts under each scope whose files render the owning component
 * directly (e.g. channel-list renders <MenuButton>, so it gets item)
 * @param {Map} hooks Hooks keyed by component/part
 */
function addScopedParts(hooks) {
  // components referenced (not only rendered as tags) in scope files, e.g.
  // the Markdown component map
  for (const [file, names] of fileReferences) {
    for (const scope of fileScopeMap.get(file) ?? []) {
      const refs = scopeTags.get(scope) ?? new Set();
      names.forEach((name) => refs.add(`${file}\u0001${name}`));
      scopeTags.set(scope, refs);
    }
  }

  // follow render chains: anything a component in scope renders is also in
  // scope, unless that component sets a scope of its own. Names resolve
  // from the file they appear in, so local helpers don't collide
  const scopeFunctions = new Map();
  for (const [scope, refs] of scopeTags) {
    const visited = new Set();
    const queue = [...refs].flatMap((ref) => {
      const [file, name] = ref.split("\u0001");
      return resolveFunction(name, file);
    });
    while (queue.length) {
      const key = queue.pop();
      if (visited.has(key)) continue;
      visited.add(key);

      const [file, name] = key.split("#");
      if (scopeBoundaries.has(name) && scopeProviders.get(name) !== scope)
        continue;
      for (const child of functionRenders.get(key) ?? [])
        queue.push(...resolveFunction(child, file));
    }
    scopeFunctions.set(scope, visited);
  }

  for (const { owner, nestedIn, record } of scopedPartSites) {
    const scopeList = nestedIn.length
      ? nestedIn
      : [...scopes.keys()].filter(
          (scope) => !!owner && scopeFunctions.get(scope)?.has(owner),
        );
    if (scopeList.length) record(scopeList);
  }

  // named shared parts belong to the scopes they render under
  for (const { name, owner, at, nestedIn } of hookPartSites) {
    for (const scope of scopes.keys()) {
      // nested inside a scope provider: only that scope applies, otherwise
      // the scopes the enclosing function is rendered in
      const rendered = nestedIn.length
        ? nestedIn.includes(scope)
        : !!owner && !!scopeFunctions.get(scope)?.has(owner);
      if (!rendered) continue;

      const key = `${scope}\u0000${name}`;
      const entry = hooks.get(key) ?? {
        component: scope,
        part: name,
        actions: new Set(),
        states: new Map(),
        locations: new Set(),
      };
      entry.locations.add(at);
      hooks.set(key, entry);
    }
  }

  for (const scope of scopes.keys()) {
    for (const [part, { owners, locations, attributes }] of sharedParts) {
      if (![...owners].some((owner) => scopeFunctions.get(scope)?.has(owner)))
        continue;

      const key = `${scope}\u0000${part}`;
      const entry = hooks.get(key) ?? {
        component: scope,
        part,
        actions: new Set(),
        states: new Map(),
        locations: new Set(),
      };
      locations.forEach((at) => entry.locations.add(at));
      for (const [name, value] of attributes) {
        if (HOOK_ATTRIBUTES.includes(name) || INTERNAL_ATTRIBUTES.has(name))
          continue;
        const state = entry.states.get(name) ?? {
          values: new Set(),
          dynamic: false,
        };
        value.values.forEach((v) => state.values.add(v));
        state.dynamic ||= value.dynamic;
        entry.states.set(name, state);
      }
      hooks.set(key, entry);
    }
  }
}

/**
 * Sort file:line locations naturally, so :76 comes before :128
 * @param {Iterable<string>} locations Locations
 */
const sortLocations = (locations) =>
  [...locations].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );

/**
 * Escape a value for a Markdown table cell
 * @param {string} text Text
 */
const cell = (text) => text.replaceAll("|", "\\|");

/**
 * Format a list of values as inline code
 * @param {Iterable<string>} values Values
 */
const codeList = (values) =>
  [...values]
    .sort()
    .map((v) => `\`${cell(v)}\``)
    .join(", ");

/**
 * Render the reference document
 */
function render(hooks, variables) {
  const lines = [
    "<!-- Generated by packages/client/scripts/themingReference.mjs, do not edit by hand -->",
    "",
    "# Theming Reference",
    "",
    "Every selector hook and component variable available to custom CSS. App-wide design tokens such as `--md-sys-color-*` and `--message-size` are in the [design token reference](../components/ui/themes/reference.md). New to theming? Start with [Writing a Theme with Custom CSS](./custom-css.md).",
    "",
    "## Selector hooks",
    "",
    'Target an element with `[data-component="…"][data-part="…"]`, or `[data-component="…"][data-action="…"]` for buttons. Flag state attributes are only present while they apply (`[data-selected]`). The others hold one of the listed values (`[data-kind="dm"]`), and *dynamic* ones come from data.',
    "",
    "| Component | Part | Actions | State attributes | Defined in |",
    "| --- | --- | --- | --- | --- |",
  ];

  const sortedHooks = [...hooks.values()].sort(
    (a, b) =>
      a.component.localeCompare(b.component) ||
      (a.part === "root" ? -1 : b.part === "root" ? 1 : 0) ||
      a.part.localeCompare(b.part),
  );

  for (const hook of sortedHooks) {
    const states = [...hook.states.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, { values, dynamic }]) => {
        const shown = [...values].filter(Boolean);
        const detail = [
          ...(shown.length ? [codeList(shown)] : []),
          ...(dynamic ? ["dynamic"] : []),
        ];
        return `\`${name}\`${detail.length ? ` (${detail.join(", ")})` : ""}`;
      })
      .join("<br>");

    lines.push(
      `| \`${cell(hook.component)}\` | \`${cell(hook.part)}\` | ${codeList(
        hook.actions,
      )} | ${states} | ${sortLocations(hook.locations).join("<br>")} |`,
    );
  }

  lines.push(
    "",
    "## Variables",
    "",
    "Set these on `:root` to apply everywhere, or on a hooked element to apply only inside it. The fallback is what's used when the variable isn't set.",
    "",
    "| Variable | Fallback | Used in |",
    "| --- | --- | --- |",
  );

  for (const [name, entry] of [...variables.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    lines.push(
      `| \`${name}\` | ${[
        ...(entry.fallbacks.size ? [codeList(entry.fallbacks)] : []),
        ...[...entry.described].sort().map(cell),
      ].join(", ")} | ${sortLocations(entry.locations).join("<br>")} |`,
    );
  }

  return lines.join("\n") + "\n";
}

const hooks = new Map();
const variables = new Map();

const sources = [];
for (const folder of SOURCE_FOLDERS) {
  for (const file of await listSourceFiles(resolve(packageFolder, folder))) {
    sources.push(await parseFile(file));
  }
}

for (const file of SOURCE_FILES) {
  sources.push(await parseFile(resolve(packageFolder, file)));
}

const sourceFiles = new Set(sources.map((source) => source.fileName));

sources.forEach(findStyledHooks);
sources.forEach(findPartComponents);
sources.forEach(findScopeProviders);
sources.forEach(findFunctionRenders);
for (const source of sources) scanFile(source, hooks, variables, sourceFiles);

addScopedParts(hooks);

// a variable read with different fallbacks will look different per surface
for (const [name, entry] of variables) {
  const count = entry.fallbacks.size + entry.described.size;
  if (count > 1)
    console.warn(`[theming] ${name} has ${count} different fallbacks`);
}

await mkdir(dirname(outputFile), { recursive: true });
// format so the output is stable under the repo's prettier check
await writeFile(
  outputFile,
  await format(render(hooks, variables), {
    ...(await resolveConfig(outputFile)),
    filepath: outputFile,
  }),
);

console.info(
  `[theming] wrote ${hooks.size} hooks and ${variables.size} variables to ${relative(
    repoFolder,
    outputFile,
  )}`,
);
