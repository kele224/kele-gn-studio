#!/usr/bin/env node
/**
 * Kele-GN Studio — CLI de création d'applications (# Kele-GN #)
 * Usage :
 *   node scripts/create-app.mjs --list
 *   node scripts/create-app.mjs --name "Mon App" --template web-pwa [--id com.kelegn.monapp] [--plugins cap-haptics,cap-toast]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(ROOT, "kele-gn.config.json");
const SIGNATURE = "# Kele-GN #";

function loadConfig() {
  return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf-8"));
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        args[key] = true;
      } else {
        args[key] = next;
        i++;
      }
    }
  }
  return args;
}

function slugify(str) {
  return String(str || "app")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "app";
}

function copyTemplateDir(srcDir, destDir, vars) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyTemplateDir(srcPath, destPath, vars);
    } else {
      let content = fs.readFileSync(srcPath, "utf-8");
      for (const [k, v] of Object.entries(vars)) {
        content = content.replaceAll(`{{${k}}}`, v);
      }
      fs.writeFileSync(destPath, content, "utf-8");
    }
  }
}

function main() {
  const config = loadConfig();
  const args = parseArgs(process.argv.slice(2));

  if (args.list || !args.name) {
    console.log(`\n=== Kele-GN Studio CLI (${SIGNATURE}) ===\n`);
    console.log("Stacks / Templates disponibles :");
    for (const s of config.stacks) {
      console.log(`  - ${s.id.padEnd(16)} ${s.name} [${s.language}] -> ${s.workflow}`);
    }
    console.log(`\nPlugins disponibles (${config.plugins.length}) :`);
    for (const p of config.plugins) {
      console.log(`  ${String(p.id).padStart(2, "0")}. ${p.key.padEnd(20)} ${p.package} (${p.category})`);
    }
    console.log(`\nExemple :`);
    console.log(`  node scripts/create-app.mjs --name "Ma App" --template web-pwa --plugins cap-haptics,cap-share\n`);
    return;
  }

  const name = String(args.name).trim();
  const slug = slugify(args.slug || name);
  const templateId = String(args.template || "web-pwa").trim();
  const stack = config.stacks.find(s => s.id === templateId);

  if (!stack) {
    console.error(`Erreur : template "${templateId}" introuvable. Utilisez --list pour voir les choix.`);
    process.exit(1);
  }

  const appId = String(args.id || `com.kelegn.${slug.replace(/-/g, "")}`).trim();
  const targetDir = path.join(ROOT, config.appsDir || "apps", slug);

  if (fs.existsSync(targetDir) && !args.force) {
    console.error(`Erreur : le dossier apps/${slug} existe déjà. Ajoutez --force pour écraser.`);
    process.exit(1);
  }

  const pluginKeys = typeof args.plugins === "string"
    ? args.plugins.split(",").map(s => s.trim()).filter(Boolean)
    : [];
  const selectedPlugins = config.plugins.filter(p => pluginKeys.includes(p.key));

  const templateDir = path.join(ROOT, stack.template);
  if (!fs.existsSync(templateDir)) {
    console.error(`Erreur : dossier template introuvable (${stack.template}).`);
    process.exit(1);
  }

  copyTemplateDir(templateDir, targetDir, {
    APP_NAME: name,
    APP_SLUG: slug,
    APP_ID: appId,
    SIGNATURE
  });

  // Enregistrer la configuration de l'app (avec plugins & workflow)
  const meta = {
    name,
    slug,
    appId,
    template: stack.id,
    language: stack.language,
    workflow: stack.workflow,
    signature: SIGNATURE,
    plugins: selectedPlugins.map(p => ({ key: p.key, name: p.name, package: p.package }))
  };
  fs.writeFileSync(path.join(targetDir, "kelegn.app.json"), JSON.stringify(meta, null, 2) + "\n", "utf-8");

  console.log(`\n✅ Application créée avec succès (${SIGNATURE}) :`);
  console.log(`   Nom      : ${name}`);
  console.log(`   Dossier  : apps/${slug}/`);
  console.log(`   ID       : ${appId}`);
  console.log(`   Stack    : ${stack.name}`);
  console.log(`   Workflow : .github/workflows/${stack.workflow}`);
  console.log(`   Plugins  : ${selectedPlugins.length ? selectedPlugins.map(p => p.package).join(", ") : "aucun plugin supplémentaire"}\n`);
}

main();
