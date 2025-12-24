import { useState } from 'react';
import type { CommitFlowProps } from './types';
import { Heatmap } from './Heatmap';
import { Timeline } from './Timeline';

/**
 * CommitFlow - Main component
 * Composition of heatmap and timeline
 */
export function CommitFlow({ data, theme = 'light' }: CommitFlowProps) {
  const [selectedDate, setSelectedDate] = useState<string | undefined>();

  return (
    <div className={`commitflow commitflow--${theme}`}>
      <Heatmap
        data={data}
        theme={theme}
        onDayClick={(date) => setSelectedDate(date)}
      />
      {selectedDate && (
        <Timeline
          data={data}
          selectedDate={selectedDate}
          onClose={() => setSelectedDate(undefined)}
          theme={theme}
        />
      )}
    </div>
  );
}
