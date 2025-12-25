import { spawn, execSync } from "child_process";
import { existsSync, readFileSync, writeFileSync, mkdtempSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { platform } from "os";
import { rm } from "fs/promises";
import { findAvailablePort } from "./commitflow.js";

export async function launchUI() {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = dirname(__filename);

  // Check if stats.json exists
  const statsPath = join(process.cwd(), "stats.json");
  if (!existsSync(statsPath)) {
    console.error("commitflow: stats.json not found in current directory");
    console.error("\nGenerate it first:");
    console.error("  commitflow --since '30 days ago' > stats.json");
    process.exit(1);
  }

  // Read stats.json
  const statsData = readFileSync(statsPath, "utf-8");

  // Try to find vite in multiple locations
  const possiblePaths = [
    // 1. Development: monorepo preview package
    join(__dirname, "../../preview/node_modules/vite/bin/vite.js"),
    // 2. Production: CLI package dependencies
    join(__dirname, "../node_modules/vite/bin/vite.js"),
    // 3. Global: user's node_modules
    join(process.cwd(), "node_modules/vite/bin/vite.js"),
  ];

  let vitePath = possiblePaths.find((p) => existsSync(p));

  // If not found, try to resolve from current package
  if (!vitePath) {
    try {
      const resolved = require.resolve("vite/bin/vite.js");
      vitePath = resolved;
    } catch {
      // ignore
    }
  }

  if (!vitePath) {
    console.error("commitflow: vite not found");
    console.error("\nInstall dependencies:");
    console.error("  pnpm add -D vite");
    process.exit(1);
  }

  // Determine preview directory - try multiple locations
  let previewDir: string | null = null;

  const possiblePreviewDirs = [
    // 1. Development: monorepo preview package
    join(__dirname, "../../preview"),
    // 2. Production: built preview in dist
    join(__dirname, "../preview"),
    // 3. Production: assets in dist
    join(__dirname, "preview"),
    // 4. Development relative to dist
    join(__dirname, "../../assets"),
  ];

  for (const dir of possiblePreviewDirs) {
    if (existsSync(dir)) {
      previewDir = dir;
      break;
    }
  }

  if (!previewDir) {
    console.error("commitflow: preview assets not found");
    console.error("\nSearched in:");
    possiblePreviewDirs.forEach((d) => console.error(`  - ${d}`));
    console.error("\nThis is a development-only feature.");
    console.error(
      "For production, the CLI package needs to include preview assets.",
    );
    process.exit(1);
  }

  // Find available port
  const port = await findAvailablePort(3000);
  const url = `http://localhost:${port}`;

  // Create a temporary directory for stats.json
  const tempDir = mkdtempSync(join(process.cwd(), ".commitflow-preview-"));
  const tempStatsPath = join(tempDir, "stats.json");
  writeFileSync(tempStatsPath, statsData);

  console.error(`commitflow: launching preview server at ${url}`);

  // Copy preview assets to temp directory
  const previewAssets = join(previewDir, "dist");
  if (existsSync(previewAssets)) {
    execSync(`cp -r "${previewAssets}"/* "${tempDir}"/`);
  } else {
    // Development mode, use assets directly
    execSync(
      `cp -r "${previewDir}"/index.html "${previewDir}"/assets "${tempDir}"/ 2>/dev/null || true`,
    );
  }

  // Launch vite dev server
  const vite = spawn("node", [vitePath, "--port", port.toString()], {
    cwd: tempDir,
    stdio: "inherit",
  });

  // Clean up temp directory on exit
  const cleanup = async () => {
    try {
      await rm(tempDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  };

  vite.on("exit", cleanup);
  vite.on("error", async (err: Error) => {
    await cleanup();
    console.error(`commitflow: failed to launch preview: ${err}`);
    process.exit(1);
  });

  // Wait for server to start, then open browser
  vite.on("spawn", () => {
    setTimeout(() => {
      let command: string;
      let args: string[];

      // Platform-specific open command
      switch (platform()) {
        case "darwin": // macOS
          command = "open";
          args = [url];
          break;
        case "win32": // Windows
          command = "start";
          args = [url];
          break;
        default: // Linux and others
          command = "xdg-open";
          args = [url];
          break;
      }

      const open = spawn(command, args, {
        stdio: "ignore",
        shell: platform() === "win32", // Windows needs shell for 'start'
      });
      open.on("error", () => {
        // Ignore if open command fails (e.g., on headless servers)
      });
    }, 1500); // Wait 1.5 seconds for server to start
  });
}
