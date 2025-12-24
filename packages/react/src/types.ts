import type { ContributionData } from "@commitflow/shared";

export interface CommitFlowProps {
  data: ContributionData;
  theme?: "light" | "dark";
}

export interface HeatmapProps {
  data: ContributionData;
  onDayClick?: (
    date: string,
    contributions: Record<string, { count: number; commits: any[] }>,
  ) => void;
  theme?: "light" | "dark";
}

export interface TimelineProps {
  data: ContributionData;
  selectedDate?: string;
  onClose?: () => void;
  theme?: "light" | "dark";
}
