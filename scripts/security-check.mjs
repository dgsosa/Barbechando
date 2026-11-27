/* global console, process */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const ignored = new Set([".git", "node_modules", "dist", "coverage", ".temp", ".branches"]);

const forbidden = [
  {
    name: "service_role en código de aplicación",
    regex: /service_role/i,
    allowedPath: (path) => /^(AGENTS\.md|task_plan\.md|PLAN_Y_ESPECIFICACIONES\.md|README\.md|apps\/api\/\.env\.example|apps\/api\/src\/main\.ts|docs\/fase1\/A2-comparacion-esquema\.md|packages\/contracts\/openapi\/openapi\.v0\.yaml|packages\/contracts\/test\/fixtures\.test\.ts|scripts\/security-check\.mjs)$/.test(path),
  },
  {
    name: "cadena de conexión PostgreSQL",
    regex: /postgres(?:ql)?:\/\/[^\s'"`]+/i,
  },
  {
    name: "clave privada PEM",
    regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  },
  {
    name: "JWT con rol privilegiado service_role",
    regex: /"role"\s*:\s*"service_role"/i,
  },
  {
    name: "archivo .env con valores",
    regex: /^(?!\s*(?:#|$))(?:[A-Z][A-Z0-9_]*)\s*=\s*(?!$).+/m,
  },
];

const textExtensions = new Set([
  ".js", ".mjs", ".ts", ".tsx", ".json", ".yaml", ".yml",
  ".md", ".html", ".css", ".mjs", ".cjs", ".env", ".txt",
]);

function walk(directory, files = []) {
  for (const entry of readdirSync(directory)) {
    if (ignored.has(entry)) continue;
    const path = join(directory, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      walk(path, files);
    } else {
      files.push(path);
    }
  }
  return files;
}

const findings = [];

for (const absolute of walk(root)) {
  const path = relative(root, absolute).replaceAll("\\", "/");
  if (path.startsWith(".git/")) continue;

  const name = entryName(path);
  const isExampleEnv = /(^|\/)\.env\.example$/.test(path);
  if (/^.*\/\.env\.[^/]+$/.test(path) && !isExampleEnv) continue;
  if (!textExtensions.has(extension(path)) && !name.startsWith(".env")) continue;

  let text;
  try {
    text = readFileSync(absolute, "utf8");
  } catch {
    continue;
  }

  for (const rule of forbidden) {
    if (rule.name === "archivo .env con valores" && isExampleEnv) continue;

    if (rule.allowedPath?.(path)) continue;

    const match = rule.regex.exec(text);
    if (match) {
      const line = text.slice(0, match.index).split("\n").length;
      findings.push({ path, line, name: rule.name });
    }
  }
}

function extension(path) {
  const dot = path.lastIndexOf(".");
  return dot >= 0 ? path.slice(dot).toLowerCase() : "";
}

function entryName(path) {
  return path.slice(path.lastIndexOf("/") + 1);
}

if (findings.length > 0) {
  console.error("Escaneo de seguridad falló:");
  for (const finding of findings) {
    console.error(`- ${finding.path}:${finding.line}: ${finding.name}`);
  }
  process.exit(1);
}

console.log("Escaneo de seguridad aprobado: sin claves privadas, URLs PostgreSQL, JWT service_role ni variables .env con valores reales.");
