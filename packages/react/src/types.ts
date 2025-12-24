import type { ContributionData } from "@commitflow/shared";
import type { HTMLAttributes } from "react";

export interface CommitFlowProps {
  data: ContributionData;
  theme?: "light" | "dark";
}

export interface HeatmapProps extends HTMLAttributes<HTMLDivElement> {
  data: ContributionData;
  onDayClick?: (
    date: string,
    contributions: Record<string, { count: number; commits: any[] }>,
  ) => void;
  theme?: "light" | "dark";
  showLegend?: boolean;
}

export interface TimelineProps extends HTMLAttributes<HTMLDivElement> {
  data: ContributionData;
  selectedDate?: string;
  onClose?: () => void;
  theme?: "light" | "dark";
}
