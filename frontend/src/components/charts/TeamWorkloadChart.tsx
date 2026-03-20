import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import './Charts.css';

interface TeamWorkloadChartProps {
  data: Array<{
    userId: string;
    userName: string;
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
  }>;
}

export const TeamWorkloadChart: React.FC<TeamWorkloadChartProps> = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="chart-container">
        <h3>Team Workload</h3>
        <div className="chart-empty">No workload data available</div>
      </div>
    );
  }

  const chartData = data.map((item) => ({
    name: item.userName.length > 10 ? item.userName.substring(0, 10) + '...' : item.userName,
    total: item.totalTasks,
    completed: item.completedTasks,
    inProgress: item.inProgressTasks,
  }));

  return (
    <div className="chart-container">
      <h3>Team Workload</h3>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 12, fill: '#6b7280' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 12, fill: '#6b7280' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              fontSize: '12px',
            }}
          />
          <Legend />
          <Bar dataKey="completed" name="Completed" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
          <Bar dataKey="inProgress" name="In Progress" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
          <Bar dataKey="total" name="Total" stackId="a" fill="#e5e7eb" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
