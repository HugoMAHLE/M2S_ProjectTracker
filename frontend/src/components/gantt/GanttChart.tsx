/**
 * GanttChart Component
 * Main container for the Gantt chart visualization
 */

import { useMemo, useState } from 'react';
import type { GanttPhase, GanttTask } from '../../services/projectService';
import { GanttTimeline } from './GanttTimeline';
import { GanttRow } from './GanttRow';
import { GanttTodayMarker } from './GanttTodayMarker';
import './GanttChart.css';
import './GanttChart.css';

export type ZoomLevel = 'day' | 'week' | 'month';

interface GanttChartProps {
  phases: GanttPhase[];
  onTaskClick?: (task: GanttTask) => void;
  onTaskUpdate?: (taskId: string, startDate: string, dueDate: string) => void;
}

interface TimelineDate {
  date: Date;
  label: string;
  isWeekend: boolean;
  isToday: boolean;
}

export function GanttChart({ phases, onTaskClick, onTaskUpdate }: GanttChartProps) {
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>('week');

  // Calculate the date range based on all tasks
  const { startDate, endDate, timelineDates } = useMemo(() => {
    let minDate: Date | null = null;
    let maxDate: Date | null = null;

    // Find earliest start date and latest end date
    phases.forEach((phase) => {
      // Check phase dates
      if (phase.startDate) {
        const phaseStart = new Date(phase.startDate);
        if (!minDate || phaseStart < minDate) {
          minDate = phaseStart;
        }
      }
      if (phase.endDate) {
        const phaseEnd = new Date(phase.endDate);
        if (!maxDate || phaseEnd > maxDate) {
          maxDate = phaseEnd;
        }
      }

      // Check task dates
      phase.tasks.forEach((task) => {
        if (task.startDate) {
          const taskStart = new Date(task.startDate);
          if (!minDate || taskStart < minDate) {
            minDate = taskStart;
          }
        }
        if (task.dueDate) {
          const taskDue = new Date(task.dueDate);
          if (!maxDate || taskDue > maxDate) {
            maxDate = taskDue;
          }
        }
      });
    });

    // If no dates, use current date range
    if (!minDate || !maxDate) {
      minDate = new Date();
      maxDate = new Date();
      maxDate.setMonth(maxDate.getMonth() + 3); // 3 months ahead
    }

    // Add some padding to the date range
    minDate = new Date(minDate);
    minDate.setDate(minDate.getDate() - 7); // 1 week before
    maxDate = new Date(maxDate);
    maxDate.setDate(maxDate.getDate() + 7); // 1 week after

    // Generate timeline dates based on zoom level
    const dates: TimelineDate[] = [];
    const current = new Date(minDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    while (current <= maxDate) {
      const dayOfWeek = current.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const isToday = current.getTime() === today.getTime();

      let label = '';
      switch (zoomLevel) {
        case 'day':
          label = current.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
          break;
        case 'week':
          if (dayOfWeek === 1) { // Monday
            label = current.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          }
          break;
        case 'month':
          if (current.getDate() === 1) {
            label = current.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
          }
          break;
      }

      dates.push({
        date: new Date(current),
        label,
        isWeekend,
        isToday,
      });

      // Increment based on zoom level
      switch (zoomLevel) {
        case 'day':
          current.setDate(current.getDate() + 1);
          break;
        case 'week':
          current.setDate(current.getDate() + 1);
          break;
        case 'month':
          current.setDate(current.getDate() + 1);
          break;
      }
    }

    return {
      startDate: minDate,
      endDate: maxDate,
      timelineDates: dates,
    };
  }, [phases, zoomLevel]);

  // Calculate the total number of days
  const totalDays = useMemo(() => {
    const diff = endDate.getTime() - startDate.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
  }, [startDate, endDate]);

  // Get today's position percentage
  const todayPosition = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (today < startDate || today > endDate) {
      return null;
    }
    
    const diff = today.getTime() - startDate.getTime();
    const dayOffset = diff / (1000 * 60 * 60 * 24);
    return (dayOffset / totalDays) * 100;
  }, [startDate, endDate, totalDays]);

  // Flatten phases and tasks for rendering
  const rows = useMemo(() => {
    const result: Array<{ type: 'phase' | 'task'; data: GanttPhase | GanttTask; phaseId?: string }> = [];
    
    phases.forEach((phase) => {
      result.push({ type: 'phase', data: phase });
      phase.tasks.forEach((task) => {
        result.push({ type: 'task', data: task, phaseId: phase.id });
      });
    });
    
    return result;
  }, [phases]);

  const getDatePosition = (dateStr: string | null): number => {
    if (!dateStr) return 0;
    const date = new Date(dateStr);
    const diff = date.getTime() - startDate.getTime();
    const dayOffset = diff / (1000 * 60 * 60 * 24);
    return Math.max(0, (dayOffset / totalDays) * 100);
  };

  const getDurationWidth = (startDate: string | null, endDate: string | null): number => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diff = end.getTime() - start.getTime();
    const days = diff / (1000 * 60 * 60 * 24);
    return Math.max(1, (days / totalDays) * 100);
  };

  return (
    <div className="gantt-chart">
      <div className="gantt-controls">
        <div className="gantt-zoom-controls">
          <span className="gantt-zoom-label">Zoom:</span>
          <button
            className={`gantt-zoom-btn ${zoomLevel === 'day' ? 'active' : ''}`}
            onClick={() => setZoomLevel('day')}
          >
            Day
          </button>
          <button
            className={`gantt-zoom-btn ${zoomLevel === 'week' ? 'active' : ''}`}
            onClick={() => setZoomLevel('week')}
          >
            Week
          </button>
          <button
            className={`gantt-zoom-btn ${zoomLevel === 'month' ? 'active' : ''}`}
            onClick={() => setZoomLevel('month')}
          >
            Month
          </button>
        </div>
      </div>

      <div className="gantt-container">
        <div className="gantt-sidebar">
          <div className="gantt-sidebar-header">Task</div>
          {rows.map((row, index) => (
            <div
              key={row.type === 'phase' ? `phase-${row.data.id}` : `task-${row.data.id}`}
              className={`gantt-sidebar-row ${row.type === 'phase' ? 'phase-row' : 'task-row'}`}
            >
              <span className="gantt-row-title">
                {row.type === 'phase' ? (row.data as GanttPhase).name : (row.data as GanttTask).title}
              </span>
              {row.type === 'phase' && (
                <span className="gantt-row-progress">
                  {(row.data as GanttPhase).progress}%
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="gantt-timeline-wrapper">
          <GanttTimeline dates={timelineDates} zoomLevel={zoomLevel} />
          
          <div className="gantt-timeline-body">
            {todayPosition !== null && (
              <GanttTodayMarker position={todayPosition} />
            )}
            
            {rows.map((row, index) => {
              if (row.type === 'phase') {
                const phase = row.data as GanttPhase;
                const phaseStartPos = getDatePosition(phase.startDate);
                const phaseWidth = getDurationWidth(phase.startDate, phase.endDate);
                
                return (
                  <div key={`phase-bar-${phase.id}`} className="gantt-row">
                    <div
                      className="gantt-phase-bar"
                      style={{
                        left: `${phaseStartPos}%`,
                        width: `${phaseWidth}%`,
                      }}
                    >
                      <div
                        className="gantt-phase-progress"
                        style={{ width: `${phase.progress}%` }}
                      />
                    </div>
                  </div>
                );
              }
              
              const task = row.data as GanttTask;
              const taskStartPos = getDatePosition(task.startDate);
              const taskWidth = getDurationWidth(task.startDate, task.dueDate);
              
              return (
                <GanttRow
                  key={`task-${task.id}`}
                  task={task}
                  startPosition={taskStartPos}
                  width={taskWidth}
                  onClick={() => onTaskClick?.(task)}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
