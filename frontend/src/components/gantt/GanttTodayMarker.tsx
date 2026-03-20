/**
 * GanttTodayMarker Component
 * Visual marker showing the current date
 */

interface GanttTodayMarkerProps {
  position: number;
}

export function GanttTodayMarker({ position }: GanttTodayMarkerProps) {
  return (
    <div
      className="gantt-today-marker"
      style={{ left: `${position}%` }}
    >
      <div className="gantt-today-line" />
      <div className="gantt-today-label">Today</div>
    </div>
  );
}
