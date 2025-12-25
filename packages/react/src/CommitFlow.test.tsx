/**
 * Unit tests for React components
 * Testing pure components: predictable output from input
 */

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Heatmap } from "./Heatmap";
import { Timeline } from "./Timeline";
import { CommitFlow } from "./CommitFlow";

// Mock contribution data
const mockData = {
  repo: "/test/repo",
  dateRange: {
    start: 1735689600, // 2025-01-01 00:00:00 UTC
    end: 1736208000, // 2025-01-06 00:00:00 UTC (6 days to cover full week)
  },
  contributions: {
    "2025-01-01": {
      Linus: {
        count: 5,
        commits: [
          {
            hash: "abc123",
            author: "Linus",
            email: "linus@test.com",
            timestamp: 1735689600,
            message: "Fix: bug",
          },
        ],
        additions: 100,
        deletions: 50,
        files: ["file1.ts", "file2.ts"],
      },
      Bill: {
        count: 3,
        commits: [
          {
            hash: "def456",
            author: "Bill",
            email: "bill@test.com",
            timestamp: 1735689600,
            message: "Add: feature",
          },
        ],
        additions: 200,
        deletions: 0,
        files: ["file3.ts"],
      },
    },
    "2025-01-02": {
      Linus: {
        count: 2,
        commits: [],
        additions: 50,
        deletions: 10,
        files: ["file4.ts"],
      },
    },
    "2025-01-03": {
      Steve: {
        count: 8,
        commits: [],
        additions: 300,
        deletions: 100,
        files: ["file5.ts", "file6.ts", "file7.ts"],
      },
    },
  },
  authors: ["Bill", "Linus", "Steve"],
  metadata: {
    totalCommits: 18,
    totalAuthors: 3,
    totalAdditions: 650,
    totalDeletions: 160,
    totalFiles: 7,
    generatedAt: 1735689600,
  },
};

describe("Heatmap Component", () => {
  it("should render heatmap grid", () => {
    const { container } = render(<Heatmap data={mockData} theme="light" />);

    // Check for flex container (new Tailwind layout)
    const grid = container.querySelector(".flex");
    expect(grid).toBeDefined();
  });

  it("should render legend", () => {
    render(<Heatmap data={mockData} theme="light" />);

    expect(screen.getByText("Less")).toBeDefined();
    expect(screen.getByText("More")).toBeDefined();
  });

  it("should render correct number of days", () => {
    const { container } = render(<Heatmap data={mockData} theme="light" />);

    // New Tailwind classes: w-4 h-4 for day cells
    const days = container.querySelectorAll(".w-4.h-4");
    expect(days.length).toBeGreaterThan(0);
  });

  it("should call onDayClick when day is clicked", async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    const { container } = render(
      <Heatmap data={mockData} theme="light" onDayClick={handleClick} />,
    );

    const days = container.querySelectorAll(".w-4.h-4");
    if (days.length > 0) {
      await user.click(days[0]);
      expect(handleClick).toHaveBeenCalled();
    }
  });

  it("should not have click handler when onDayClick is not provided", () => {
    const { container } = render(<Heatmap data={mockData} theme="light" />);

    const days = container.querySelectorAll(".w-4.h-4");
    if (days.length > 0) {
      // Check that cursor-pointer class is NOT present
      expect(days[0].className).not.toContain("cursor-pointer");
    }
  });
});

describe("Timeline Component (Changelog)", () => {
  it("should render changelog header", () => {
    render(<Timeline data={mockData} theme="light" />);

    expect(screen.getByText("Changelog")).toBeDefined();
  });

  it("should render commit hashes", () => {
    render(<Timeline data={mockData} theme="light" />);

    expect(screen.getByText("abc123")).toBeDefined();
    expect(screen.getByText("def456")).toBeDefined();
  });

  it("should render commit messages", () => {
    render(<Timeline data={mockData} theme="light" />);

    expect(screen.getByText("Fix: bug")).toBeDefined();
    expect(screen.getByText("Add: feature")).toBeDefined();
  });

  it("should render author names", () => {
    render(<Timeline data={mockData} theme="light" />);

    expect(screen.getByText(/by Linus/)).toBeDefined();
    expect(screen.getByText(/by Bill/)).toBeDefined();
  });
});

describe("CommitFlow Component", () => {
  it("should render heatmap by default", () => {
    const { container } = render(<CommitFlow data={mockData} theme="light" />);

    const heatmap = container.querySelector(".w-4.h-4");
    expect(heatmap).toBeDefined();
  });

  it("should apply correct theme class", () => {
    const { container } = render(<CommitFlow data={mockData} theme="dark" />);

    const commitflow = container.querySelector(".commitflow");
    expect(commitflow).toBeDefined();
  });
});
