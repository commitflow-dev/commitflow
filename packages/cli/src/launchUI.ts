import { spawn, execSync } from "child_process";
import { existsSync, readFileSync, writeFileSync, mkdtempSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { platform, tmpdir } from "os";
import { rm } from "fs/promises";
import { findAvailablePort } from "./commitflow.js";

// Exported pure functions for testability

/**
 * Find vite binary path from various locations
 */
export function findVitePath(baseDir: string): string | undefined {
  const possiblePaths = [
    // 1. Development: monorepo preview package
    join(baseDir, "../../preview/node_modules/vite/bin/vite.js"),
    // 2. Production: CLI package dependencies
    join(baseDir, "../node_modules/vite/bin/vite.js"),
    // 3. Global: user's node_modules
    join(process.cwd(), "node_modules/vite/bin/vite.js"),
  ];

  return possiblePaths.find((p) => existsSync(p));
}

/**
 * Find preview directory from various locations
 */
export function findPreviewDir(baseDir: string): string | undefined {
  const possiblePreviewDirs = [
    // 1. Development: monorepo preview package
    join(baseDir, "../../preview"),
    // 2. Production: built preview in dist
    join(baseDir, "../preview"),
    // 3. Production: assets in dist
    join(baseDir, "preview"),
    // 4. Development relative to dist
    join(baseDir, "../../assets"),
  ];

  return possiblePreviewDirs.find((dir) => existsSync(dir));
}

/**
 * Detect if preview directory has prebuilt assets
 */
export function detectPrebuiltAssets(previewDir: string): {
  usePrebuilt: boolean;
  assetsSource: string;
} {
  const prebuiltInDir =
    existsSync(join(previewDir, "index.html")) &&
    existsSync(join(previewDir, "assets"));
  const prebuiltInDist = existsSync(join(previewDir, "dist", "index.html"));
  const usePrebuilt = prebuiltInDir || prebuiltInDist;
  const assetsSource = prebuiltInDir ? previewDir : join(previewDir, "dist");

  return { usePrebuilt, assetsSource };
}

/**
 * Inject stats data into HTML content
 */
export function injectStatsData(html: string, statsData: string): string {
  // Escape the JSON for safe embedding in a script tag
  const escapedData = statsData
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e");
  const dataScript = `<script>window.__COMMITFLOW_DATA__ = ${escapedData};</script>`;

  // Insert before closing </head> or before </body>
  if (html.includes("</head>")) {
    return html.replace("</head>", `${dataScript}\n</head>`);
  } else {
    return html.replace("</body>", `${dataScript}\n</body>`);
  }
}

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

  // Check if changelog.json exists (optional)
  const changelogPath = join(process.cwd(), "changelog.json");
  let changelogData: string | null = null;
  if (existsSync(changelogPath)) {
    changelogData = readFileSync(changelogPath, "utf-8");
    console.error(
      "commitflow: changelog.json detected, will render changelog view",
    );
  }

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

  // Create a temporary directory under system temp folder
  const tempDir = mkdtempSync(join(tmpdir(), "commitflow-preview-"));
  const tempStatsPath = join(tempDir, "stats.json");
  console.error(`commitflow: using temporary directory ${tempDir}`);
  writeFileSync(tempStatsPath, statsData);

  console.error(`commitflow: launching preview server at ${url}`);

  // Determine if we have prebuilt assets
  // - Production: previewDir itself contains index.html and assets/
  // - Development: previewDir/dist contains the built files
  const prebuiltInDir =
    existsSync(join(previewDir, "index.html")) &&
    existsSync(join(previewDir, "assets"));
  const prebuiltInDist = existsSync(join(previewDir, "dist", "index.html"));
  const usePrebuilt = prebuiltInDir || prebuiltInDist;
  const assetsSource = prebuiltInDir ? previewDir : join(previewDir, "dist");

  if (usePrebuilt) {
    execSync(`cp -r "${assetsSource}"/* "${tempDir}"/`);
  } else {
    // Development mode without build, copy source files
    execSync(
      `cp -r "${previewDir}"/index.html "${previewDir}"/assets "${tempDir}"/ 2>/dev/null || true`,
    );
  }

  // Inject stats data directly into index.html
  const indexPath = join(tempDir, "index.html");
  if (existsSync(indexPath)) {
    let indexHtml = readFileSync(indexPath, "utf-8");
    // Escape the JSON for safe embedding in a script tag
    const escapedStats = statsData
      .replace(/</g, "\\u003c")
      .replace(/>/g, "\\u003e");
    let scripts = `<script>window.__COMMITFLOW_DATA__ = ${escapedStats};</script>`;

    // Inject changelog data if available
    if (changelogData) {
      const escapedChangelog = changelogData
        .replace(/</g, "\\u003c")
        .replace(/>/g, "\\u003e");
      scripts += `\n<script>window.__COMMITFLOW_CHANGELOG__ = ${escapedChangelog};</script>`;
    }

    // Insert before closing </head> or before </body>
    if (indexHtml.includes("</head>")) {
      indexHtml = indexHtml.replace("</head>", `${scripts}\n</head>`);
    } else {
      indexHtml = indexHtml.replace("</body>", `${scripts}\n</body>`);
    }
    writeFileSync(indexPath, indexHtml);
  }

  // Use 'vite preview' for prebuilt assets (serves static files properly)
  // Use 'vite' dev server for development mode
  // --outDir . tells vite preview to serve from current directory instead of 'dist'
  const viteArgs = usePrebuilt
    ? ["preview", "--outDir", ".", "--port", port.toString()]
    : ["--port", port.toString()];

  const vite = spawn("node", [vitePath, ...viteArgs], {
    cwd: tempDir,
    stdio: "inherit",
    env: {
      ...process.env,
      VITE_STATS_DATA: statsData,
    },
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

  // Handle Ctrl+C and termination signals
  const handleSignal = async () => {
    vite.kill();
    await cleanup();
    process.exit(0);
  };
  process.on("SIGINT", handleSignal);
  process.on("SIGTERM", handleSignal);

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
    }, 50); // Wait 1.5 seconds for server to start
  });
}
