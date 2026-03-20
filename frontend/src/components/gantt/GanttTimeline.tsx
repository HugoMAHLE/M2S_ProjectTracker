/**
 * GanttTimeline Component
 * Timeline header showing dates/weeks/months
 */

import type { ZoomLevel } from './GanttChart';

interface TimelineDate {
  date: Date;
  label: string;
  isWeekend: boolean;
  isToday: boolean;
}

interface GanttTimelineProps {
  dates: TimelineDate[];
  zoomLevel: ZoomLevel;
}

export function GanttTimeline({ dates, zoomLevel }: GanttTimelineProps) {
  // Calculate cell width based on zoom level
  const getCellWidth = () => {
    switch (zoomLevel) {
      case 'day':
        return 40;
      case 'week':
        return 20;
      case 'month':
        return 10;
    }
  };

  const cellWidth = getCellWidth();

  return (
    <div className="gantt-timeline-header" style={{ minWidth: `${dates.length * cellWidth}px` }}>
      {dates.map((dateInfo, index) => (
        <div
          key={index}
          className={`gantt-timeline-cell ${dateInfo.isWeekend ? 'weekend' : ''} ${dateInfo.isToday ? 'today' : ''}`}
          style={{ width: `${cellWidth}px`, minWidth: `${cellWidth}px` }}
        >
          {dateInfo.label && <span className="gantt-timeline-label">{dateInfo.label}</span>}
        </div>
      ))}
    </div>
  );
}
