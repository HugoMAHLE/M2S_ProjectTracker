/**
 * GanttBar Component
 * Visual bar representing task duration with progress
 */

interface GanttBarProps {
  startPosition: number;
  width: number;
  progress: number;
  status: string;
  statusColor: string;
  priorityColor: string;
  title: string;
  estimatedHours: number | null;
  actualHours: number | null;
}

export function GanttBar({
  startPosition,
  width,
  progress,
  statusColor,
  priorityColor,
  title,
  estimatedHours,
  actualHours,
}: GanttBarProps) {
  return (
    <div
      className="gantt-bar"
      style={{
        left: `${startPosition}%`,
        width: `${width}%`,
      }}
      title={`${title}\nProgress: ${progress}%\nEstimated: ${estimatedHours || 0}h\nActual: ${actualHours || 0}h`}
    >
      <div
        className="gantt-bar-fill"
        style={{
          width: `${progress}%`,
          backgroundColor: statusColor,
        }}
      />
      <div
        className="gantt-bar-priority"
        style={{ backgroundColor: priorityColor }}
      />
      {width > 10 && (
        <span className="gantt-bar-label">{Math.round(progress)}%</span>
      )}
    </div>
  );
}
