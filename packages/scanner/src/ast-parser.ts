import { parse } from "@babel/parser";
import traverseNs from "@babel/traverse";
import type { NodePath } from "@babel/traverse";

type TraverseFn = (parent: Node, opts?: object) => void;

const traverse = (traverseNs as unknown as { default?: TraverseFn })?.default ??
  (traverseNs as unknown as TraverseFn);
import type {
  Node,
  ImportDeclaration,
  CallExpression,
} from "@babel/types";
import type {
  ApiEndpoint,
  DependencyEdge,
  RouteInfo,
} from "@agent-context/shared";

export interface AstExtraction {
  imports: string[];
  exports: string[];
  components: string[];
  hooks: string[];
  routes: RouteInfo[];
  apis: ApiEndpoint[];
  envVars: string[];
  middleware: string[];
}

export function parseTypeScript(content: string, filePath: string): AstExtraction {
  const result: AstExtraction = {
    imports: [],
    exports: [],
    components: [],
    hooks: [],
    routes: [],
    apis: [],
    envVars: [],
    middleware: [],
  };

  let ast: Node;
  try {
    ast = parse(content, {
      sourceType: "module",
      plugins: [
        "typescript",
        "jsx",
        "decorators-legacy",
        "classProperties",
        "dynamicImport",
      ],
      errorRecovery: true,
    });
  } catch {
    return result;
  }

  traverse(ast, {
    ImportDeclaration(path: NodePath<ImportDeclaration>) {
      result.imports.push(path.node.source.value);
    },
    ExportNamedDeclaration(path: NodePath<import("@babel/types").ExportNamedDeclaration>) {
      const decl = path.node.declaration;
      if (decl?.type === "FunctionDeclaration" && decl.id) {
        result.exports.push(decl.id.name);
      }
    },
    FunctionDeclaration(path: NodePath<import("@babel/types").FunctionDeclaration>) {
      const name = path.node.id?.name;
      if (!name) return;
      if (name.startsWith("use") && name.length > 3 && name[3] === name[3]!.toUpperCase()) {
        result.hooks.push(name);
      }
      if (/^[A-Z]/.test(name)) {
        result.components.push(name);
      }
    },
    CallExpression(path: NodePath<CallExpression>) {
      const callee = path.node.callee;
      if (callee.type === "Identifier" && callee.name === "middleware") {
        result.middleware.push(filePath);
      }
      if (
        callee.type === "MemberExpression" &&
        callee.object.type === "Identifier" &&
        callee.object.name === "process" &&
        callee.property.type === "Identifier" &&
        callee.property.name === "env"
      ) {
        const arg = path.node.arguments[0];
        if (arg?.type === "StringLiteral") {
          result.envVars.push(arg.value);
        }
      }
    },
  });

  extractNextRoutes(filePath, result);
  extractExpressRoutes(content, filePath, result);

  return result;
}

function extractNextRoutes(filePath: string, result: AstExtraction): void {
  if (!filePath.includes("app/") && !filePath.includes("pages/")) return;

  const appRoute = filePath.match(/app\/(.+)\/(page|route|layout)\.(tsx?|jsx?)$/);
  if (appRoute) {
    const segment = appRoute[1]!;
    const routePath = "/" + segment.replace(/\[(\w+)\]/g, ":$1");
    const type = appRoute[2] === "route" ? "api" : "page";
    if (type === "api") {
      result.apis.push({ path: routePath, method: "GET", file: filePath });
    } else {
      result.routes.push({ path: routePath, file: filePath, type: "page" });
    }
  }

  const pagesRoute = filePath.match(/pages\/(.+)\.(tsx?|jsx?)$/);
  if (pagesRoute && !pagesRoute[1]!.includes("_")) {
    const routePath =
      "/" +
      pagesRoute[1]!
        .replace(/index$/, "")
        .replace(/\[(\w+)\]/g, ":$1")
        .replace(/\/$/, "");
    result.routes.push({ path: routePath || "/", file: filePath, type: "page" });
  }
}

function extractExpressRoutes(
  content: string,
  filePath: string,
  result: AstExtraction,
): void {
  const routeRegex =
    /\.(get|post|put|patch|delete|all)\s*\(\s*['"`]([^'"`]+)['"`]/gi;
  let match: RegExpExecArray | null;
  while ((match = routeRegex.exec(content)) !== null) {
    result.apis.push({
      path: match[2]!,
      method: match[1]!.toUpperCase(),
      file: filePath,
    });
  }
}

export function buildImportEdges(
  filePath: string,
  imports: string[],
): DependencyEdge[] {
  return imports.map((imp) => ({
    from: filePath,
    to: imp,
    kind: "import" as const,
  }));
}
