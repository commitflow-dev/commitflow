import type { CommitFlowProps } from './types';
import { Heatmap } from './Heatmap';
import { Timeline } from './Timeline';

/**
 * CommitFlow - Main component
 * Composition of heatmap and timeline
 */
export function CommitFlow({ data, theme = 'light' }: CommitFlowProps) {
  return (
    <div className={`commitflow commitflow--${theme} space-y-12`}>
      <Heatmap
        data={data}
        theme={theme}
      />
      <Timeline
        data={data}
        theme={theme}
      />
    </div>
  );
}
