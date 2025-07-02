#!/usr/bin/env ts-node

import { execSync } from "child_process"
import { existsSync, statSync, rmSync, cpSync } from "fs"
import { isAbsolute, join, resolve } from "path"

const VAR_NAME = "WHOLE_HOG_MESSAGING_PLUGIN_DIRPATH"
const destBase = process.env[VAR_NAME] || ""

if (!destBase) {
    console.error(`Error: ${VAR_NAME} is not set or is empty.`)
    process.exit(1)
}

if (!isAbsolute(destBase)) {
    console.error(`Error: ${VAR_NAME} must be an absolute path.`)
    process.exit(1)
}

if (!existsSync(destBase) || !statSync(destBase).isDirectory()) {
    console.error(`Error: Directory '${destBase}' does not exist.`)
    process.exit(1)
}

// figure out parent directory of this script file
// __dirname is the folder containing deploy.ts
const projectRoot = resolve(__dirname, "..")

try {
    console.log("🔧 Running npm run build in", projectRoot)
    execSync("npm run build", { cwd: projectRoot, stdio: "inherit" })
} catch {
    console.error("Error: npm run build failed.")
    process.exit(1)
}

const strippedBase = destBase.replace(/\/+$/, "")
const targetDir = join(strippedBase, "admin", "messages", "frontend")

if (existsSync(targetDir)) {
    console.log(`🗑️  Removing existing directory '${targetDir}'…`)
    rmSync(targetDir, { recursive: true, force: true })
}

console.log(`📋 Copying 'dist' → '${targetDir}'…`)
cpSync(join(projectRoot, "dist"), targetDir, { recursive: true })

console.log("🗑️  Removing 'dist' directory…")
rmSync(join(projectRoot, "dist"), { recursive: true, force: true })

console.log(`✅ Deployment succeeded: '${targetDir}'`)