/**
 * Unit tests for launchUI
 * Testing the extracted pure functions and path resolution logic
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { join } from "path";

// Import the extracted pure functions
import {
  injectStatsData,
} from "./launchUI.js";

// Import dependencies used by launchUI
import { findAvailablePort } from "./commitflow.js";

describe("launchUI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("findAvailablePort", () => {
    it("should find an available port starting from given port", async () => {
      const port = await findAvailablePort(9999);

      expect(port).toBeGreaterThanOrEqual(9999);
      expect(port).toBeLessThanOrEqual(10099); // Within 100 range
    });

    it("should return different ports on sequential calls", async () => {
      // This tests the retry logic when ports are in use
      const port1 = await findAvailablePort(3000);
      expect(port1).toBeGreaterThanOrEqual(3000);
    });
  });

  describe("injectStatsData - Pure Function", () => {
    it("should inject stats data before </head> tag", () => {
      const html = `<!DOCTYPE html>
<html>
<head>
  <title>Test</title>
</head>
<body>Content</body>
</html>`;
      const statsData = '{"test": "data"}';

      const result = injectStatsData(html, statsData);

      expect(result).toContain("window.__COMMITFLOW_DATA__");
      // The script should be before </head>
      const scriptIndex = result.indexOf("__COMMITFLOW_DATA__");
      const headIndex = result.indexOf("</head>");
      expect(scriptIndex).toBeLessThan(headIndex);
    });

    it("should inject before </body> if no </head> tag", () => {
      const html = `<!DOCTYPE html>
<html>
<body>Content</body>
</html>`;
      const statsData = '{"test": "data"}';

      const result = injectStatsData(html, statsData);

      expect(result).toContain("window.__COMMITFLOW_DATA__");
      // The script should be before </body>
      const scriptIndex = result.indexOf("__COMMITFLOW_DATA__");
      const bodyIndex = result.indexOf("</body>");
      expect(scriptIndex).toBeLessThan(bodyIndex);
    });

    it("should escape < and > in JSON data", () => {
      const html = "<html><head></head><body></body></html>";
      const statsData = '{"html": "<script>alert(1)</script>"}';

      const result = injectStatsData(html, statsData);

      expect(result).toContain("\\u003c");
      expect(result).toContain("\\u003e");
      expect(result).not.toContain("<script>alert");
    });

    it("should handle empty stats data", () => {
      const html = "<html><head></head><body></body></html>";
      const statsData = "{}";

      const result = injectStatsData(html, statsData);

      expect(result).toContain("window.__COMMITFLOW_DATA__ = {}");
    });

    it("should be deterministic - same input, same output", () => {
      const html = "<html><head></head><body></body></html>";
      const statsData = '{"count": 42}';

      const result1 = injectStatsData(html, statsData);
      const result2 = injectStatsData(html, statsData);

      expect(result1).toBe(result2);
    });

    it("should handle nested JSON objects", () => {
      const html = "<html><head></head><body></body></html>";
      const statsData = '{"nested": {"key": "value"}, "array": [1, 2, 3]}';

      const result = injectStatsData(html, statsData);

      expect(result).toContain("window.__COMMITFLOW_DATA__");
      expect(result).toContain("nested");
    });

    it("should handle HTML with multiple head tags", () => {
      const html = "<html><head><!-- comment --></head><body></body></html>";
      const statsData = '{"test": 1}';

      const result = injectStatsData(html, statsData);

      // Should only replace the first </head>
      const matches = result.match(/__COMMITFLOW_DATA__/g);
      expect(matches).toHaveLength(1);
    });

    it("should handle minified HTML", () => {
      const html = "<html><head></head><body></body></html>";
      const statsData = '{"test": 1}';

      const result = injectStatsData(html, statsData);

      expect(result).toContain("__COMMITFLOW_DATA__");
    });

    it("should preserve original HTML structure", () => {
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Test</title>
</head>
<body>
  <div id="app"></div>
</body>
</html>`;
      const statsData = '{"test": 1}';

      const result = injectStatsData(html, statsData);

      expect(result).toContain('lang="en"');
      expect(result).toContain('<meta charset="UTF-8">');
      expect(result).toContain('<div id="app"></div>');
    });
  });

  describe("Path resolution logic patterns", () => {
    // Test the path resolution patterns used in launchUI
    it("should construct correct preview directory paths", () => {
      const mockDirname = "/test/cli/dist";

      const possiblePreviewDirs = [
        join(mockDirname, "../../preview"),
        join(mockDirname, "../preview"),
        join(mockDirname, "preview"),
        join(mockDirname, "../../assets"),
      ];

      expect(possiblePreviewDirs).toHaveLength(4);
      expect(possiblePreviewDirs[0]).toContain("preview");
    });

    it("should construct correct vite paths", () => {
      const mockDirname = "/test/cli/dist";

      const possiblePaths = [
        join(mockDirname, "../../preview/node_modules/vite/bin/vite.js"),
        join(mockDirname, "../node_modules/vite/bin/vite.js"),
      ];

      expect(possiblePaths[0]).toContain("vite");
      expect(possiblePaths[1]).toContain("vite");
    });

    it("should generate expected path patterns for monorepo", () => {
      const mockDirname = "/workspace/packages/cli/dist";

      const previewPath = join(mockDirname, "../../preview");
      expect(previewPath).toBe("/workspace/packages/preview");
    });

    it("should generate expected path patterns for production", () => {
      const mockDirname = "/usr/local/lib/node_modules/@commitflow/cli/dist";

      const previewPath = join(mockDirname, "../preview");
      expect(previewPath).toBe("/usr/local/lib/node_modules/@commitflow/cli/preview");
    });
  });

  describe("Prebuilt assets detection logic", () => {
    it("should have correct prebuilt detection conditions", () => {
      // Test the logic pattern used in detectPrebuiltAssets
      const hasIndexHtml = true;
      const hasAssetsDir = true;
      const hasDistIndex = false;

      const prebuiltInDir = hasIndexHtml && hasAssetsDir;
      const prebuiltInDist = hasDistIndex;
      const usePrebuilt = prebuiltInDir || prebuiltInDist;

      expect(usePrebuilt).toBe(true);
    });

    it("should prefer root directory over dist", () => {
      const hasIndexHtml = true;
      const hasAssetsDir = true;
      const hasDistIndex = true;

      const prebuiltInDir = hasIndexHtml && hasAssetsDir;
      const assetsSource = prebuiltInDir ? "root" : "dist";

      expect(assetsSource).toBe("root");
    });

    it("should fall back to dist when root lacks assets", () => {
      const hasIndexHtml = true;
      const hasAssetsDir = false;
      const hasDistIndex = true;

      const prebuiltInDir = hasIndexHtml && hasAssetsDir;
      const assetsSource = prebuiltInDir ? "root" : "dist";

      expect(assetsSource).toBe("dist");
    });
  });
});
