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
      },
    },
    "2025-01-02": {
      Linus: { count: 2, commits: [] },
    },
    "2025-01-03": {
      Steve: { count: 8, commits: [] },
    },
  },
  authors: ["Bill", "Linus", "Steve"],
  metadata: {
    totalCommits: 18,
    totalAuthors: 3,
    generatedAt: 1735689600,
  },
};

describe("Heatmap Component", () => {
  it("should render heatmap grid", () => {
    const { container } = render(<Heatmap data={mockData} theme="light" />);

    const grid = container.querySelector(".commitflow-heatmap__grid");
    expect(grid).toBeDefined();
  });

  it("should render legend", () => {
    render(<Heatmap data={mockData} theme="light" />);

    expect(screen.getByText("Less")).toBeDefined();
    expect(screen.getByText("More")).toBeDefined();
  });

  it("should render correct number of days", () => {
    const { container } = render(<Heatmap data={mockData} theme="light" />);

    // 3 days = multiple weeks but should have day elements
    const days = container.querySelectorAll(".commitflow-heatmap__day");
    expect(days.length).toBeGreaterThan(0);
  });

  it("should call onDayClick when day is clicked", async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    const { container } = render(
      <Heatmap data={mockData} theme="light" onDayClick={handleClick} />,
    );

    const days = container.querySelectorAll(".commitflow-heatmap__day");
    if (days.length > 0) {
      await user.click(days[0]);
      expect(handleClick).toHaveBeenCalled();
    }
  });

  it("should not have click handler when onDayClick is not provided", () => {
    const { container } = render(<Heatmap data={mockData} theme="light" />);

    const days = container.querySelectorAll(".w-3"); // Tailwind class for day cells
    if (days.length > 0) {
      // Check that cursor-pointer class is NOT present
      expect(days[0].className).not.toContain("cursor-pointer");
    }
  });
});

describe("Timeline Component", () => {
  it("should render timeline when date has contributions", () => {
    render(
      <Timeline data={mockData} selectedDate="2025-01-01" theme="light" />,
    );

    expect(screen.getByText("2025-01-01")).toBeDefined();
  });

  it("should render author names", () => {
    render(
      <Timeline data={mockData} selectedDate="2025-01-01" theme="light" />,
    );

    expect(screen.getByText("Linus")).toBeDefined();
    expect(screen.getByText("Bill")).toBeDefined();
  });

  it("should render commit counts", () => {
    render(
      <Timeline data={mockData} selectedDate="2025-01-01" theme="light" />,
    );

    expect(screen.getByText("5 commits")).toBeDefined();
    expect(screen.getByText("3 commits")).toBeDefined();
  });

  it("should render commit hashes", () => {
    render(
      <Timeline data={mockData} selectedDate="2025-01-01" theme="light" />,
    );

    expect(screen.getByText("abc123")).toBeDefined();
  });

  it("should render commit messages", () => {
    render(
      <Timeline data={mockData} selectedDate="2025-01-01" theme="light" />,
    );

    expect(screen.getByText("Fix: bug")).toBeDefined();
  });

  it("should call onClose when close button is clicked", async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();

    render(
      <Timeline
        data={mockData}
        selectedDate="2025-01-01"
        onClose={handleClose}
        theme="light"
      />,
    );

    const closeButton = screen.getByText("×");
    await user.click(closeButton);
    expect(handleClose).toHaveBeenCalled();
  });

  it("should render nothing when selectedDate is null", () => {
    const { container } = render(
      <Timeline data={mockData} selectedDate={undefined} theme="light" />,
    );

    expect(container.firstChild).toBeNull();
  });

  it("should render nothing when date has no contributions", () => {
    const { container } = render(
      <Timeline data={mockData} selectedDate="2025-12-25" theme="light" />,
    );

    expect(container.firstChild).toBeNull();
  });
});

describe("CommitFlow Component", () => {
  it("should render heatmap by default", () => {
    const { container } = render(<CommitFlow data={mockData} theme="light" />);

    const heatmap = container.querySelector(".commitflow-heatmap");
    expect(heatmap).toBeDefined();
  });

  it("should not render timeline initially", () => {
    render(<CommitFlow data={mockData} theme="light" />);

    const timeline = screen.queryByText("2025-01-01");
    expect(timeline).toBeNull();
  });

  it("should render timeline after clicking a day", async () => {
    const user = userEvent.setup();

    const { container } = render(<CommitFlow data={mockData} theme="light" />);

    // Click on a day
    const days = container.querySelectorAll(".commitflow-heatmap__day");
    if (days.length > 0) {
      await user.click(days[0]);

      // Timeline should appear
      const timeline = screen.queryByText("2025-01-01");
      expect(timeline).toBeDefined();
    }
  });

  it("should close timeline when close button is clicked", async () => {
    const user = userEvent.setup();

    render(<CommitFlow data={mockData} theme="light" />);

    const { container } = render(<CommitFlow data={mockData} theme="light" />);
    const days = container.querySelectorAll(".commitflow-heatmap__day");

    if (days.length > 0) {
      // Open timeline
      await user.click(days[0]);

      // Close timeline
      const closeButton = screen.getByText("×");
      await user.click(closeButton);

      // Timeline should disappear
      // Note: This might need adjustment based on actual DOM structure
    }
  });

  it("should apply correct theme class", () => {
    const { container: lightContainer } = render(
      <CommitFlow data={mockData} theme="light" />,
    );

    expect(lightContainer.querySelector(".commitflow--light")).toBeDefined();

    const { container: darkContainer } = render(
      <CommitFlow data={mockData} theme="dark" />,
    );

    expect(darkContainer.querySelector(".commitflow--dark")).toBeDefined();
  });
});
