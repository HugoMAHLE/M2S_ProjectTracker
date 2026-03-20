import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import './Charts.css';

interface TaskStatusPieChartProps {
  data: {
    todo: number;
    in_progress: number;
    in_review: number;
    done: number;
    blocked: number;
  };
}

const COLORS = {
  todo: '#6b7280',
  in_progress: '#f59e0b',
  in_review: '#3b82f6',
  done: '#10b981',
  blocked: '#ef4444',
};

const STATUS_LABELS: Record<string, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
  blocked: 'Blocked',
};

export const TaskStatusPieChart: React.FC<TaskStatusPieChartProps> = ({ data }) => {
  const chartData = Object.entries(data)
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({
      name: STATUS_LABELS[name] || name,
      value,
      color: COLORS[name as keyof typeof COLORS] || '#6b7280',
    }));

  if (chartData.length === 0) {
    return (
      <div className="chart-container">
        <h3>Task Status Distribution</h3>
        <div className="chart-empty">No tasks available</div>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <h3>Task Status Distribution</h3>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={5}
            dataKey="value"
            label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};
