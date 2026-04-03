import { useState, useMemo } from 'react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import { format, startOfDay } from 'date-fns';
import { useAppStore } from '../store/useAppStore';
import { DEFAULT_CATEGORIES } from '../types';
import {
  getEntriesForDay,
  aggregateByCategory,
  getLastNDays,
  averageSleepMs,
  formatDurationShort,
  getEntryDurationMs
} from '../lib/timeUtils';

const COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e',
  '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#3b82f6', '#06b6d4', '#84cc16', '#a855f7'
];

function getCategoryLabel(id: string, customCategories: Array<{ id: string; name: string }>): string {
  const def = DEFAULT_CATEGORIES.find(c => c.id === id);
  if (def) return def.label;
  return customCategories.find(c => c.id === id)?.name ?? id;
}

export function StatsScreen() {
  const entries = useAppStore(s => s.entries);
  const customCategories = useAppStore(s => s.customCategories);
  const [excludeSleep, setExcludeSleep] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('project');

  const today = new Date();
  const todayEntries = useMemo(() => getEntriesForDay(entries, today), [entries]);

  // Pie chart data
  const pieData = useMemo(() => {
    const agg = aggregateByCategory(excludeSleep ? todayEntries.filter(e => e.category !== 'sleep') : todayEntries);
    return Object.entries(agg)
      .filter(([, ms]) => ms > 0)
      .map(([category, ms], i) => ({
        name: getCategoryLabel(category, customCategories),
        value: Math.round(ms / 60_000),
        color: COLORS[i % COLORS.length]
      }));
  }, [todayEntries, excludeSleep, customCategories]);

  // Today's timeline data
  const timelineData = useMemo(() => {
    return todayEntries
      .filter(e => e.endTime)
      .map(e => {
        const start = (e.startTime - startOfDay(today).getTime()) / 3_600_000;
        const end = ((e.endTime ?? Date.now()) - startOfDay(today).getTime()) / 3_600_000;
        return {
          name: getCategoryLabel(e.category, customCategories),
          start: Math.max(0, start),
          duration: Math.max(0.05, end - start)
        };
      });
  }, [todayEntries, customCategories]);

  // Weekly comparison
  const last7Days = getLastNDays(7);
  const prev7Days = getLastNDays(14).slice(0, 7);

  const weeklyData = useMemo(() => {
    return last7Days.map((day, i) => {
      const dayEntries = getEntriesForDay(entries, day);
      const prevDayEntries = getEntriesForDay(entries, prev7Days[i]);
      const thisWeekMs = dayEntries.filter(e => e.category === selectedCategory).reduce((s, e) => s + getEntryDurationMs(e), 0);
      const prevWeekMs = prevDayEntries.filter(e => e.category === selectedCategory).reduce((s, e) => s + getEntryDurationMs(e), 0);
      return {
        day: format(day, 'EEE'),
        thisWeek: Math.round(thisWeekMs / 60_000),
        lastWeek: Math.round(prevWeekMs / 60_000)
      };
    });
  }, [entries, selectedCategory, last7Days, prev7Days]);

  // Top 5 projects
  const topProjects = useMemo(() => {
    const map: Record<string, number> = {};
    entries.filter(e => e.category === 'project' && e.projectName).forEach(e => {
      map[e.projectName!] = (map[e.projectName!] ?? 0) + getEntryDurationMs(e);
    });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, ms]) => ({ name, ms }));
  }, [entries]);

  // Average sleep
  const avgSleepMs = useMemo(() => averageSleepMs(entries, 7), [entries]);

  const allCategoryIds = [...new Set(entries.map(e => e.category))];

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="px-4 py-3">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Stats</h2>
      </div>

      <div className="px-4 pb-24 space-y-6">
        {/* Today Pie Chart */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-slate-900 dark:text-white">Today</h3>
            <button
              onClick={() => setExcludeSleep(v => !v)}
              className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                excludeSleep
                  ? 'bg-primary-100 dark:bg-primary-900/40 border-primary-400 text-primary-700 dark:text-primary-300'
                  : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400'
              }`}
            >
              {excludeSleep ? 'Including sleep' : 'Excluding sleep'}
            </button>
          </div>

          {pieData.length === 0 ? (
            <p className="text-center text-slate-400 dark:text-slate-500 py-8">No data for today</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, value }) => `${name} ${Math.floor(value / 60)}h${value % 60 > 0 ? `${value % 60}m` : ''}`}
                  labelLine={false}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [`${Math.floor(value / 60)}h ${value % 60}m`, 'Duration']}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Today's Timeline */}
        {timelineData.length > 0 && (
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-4">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-3">Today's Timeline</h3>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={timelineData} layout="vertical" barSize={12}>
                <XAxis type="number" domain={[0, 24]} tickFormatter={h => `${h}:00`} tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v: number) => [`${v.toFixed(1)}h`, '']} />
                <Bar dataKey="start" fill="transparent" stackId="a" />
                <Bar dataKey="duration" fill="#6366f1" radius={4} stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Weekly Comparison */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-slate-900 dark:text-white">7-Day Comparison</h3>
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="text-xs border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300"
            >
              {allCategoryIds.map(id => (
                <option key={id} value={id}>{getCategoryLabel(id, customCategories)}</option>
              ))}
            </select>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weeklyData} barGap={2} barSize={12}>
              <XAxis dataKey="day" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${v}m`} />
              <Tooltip formatter={(v: number) => [`${Math.floor(v / 60)}h ${v % 60}m`, '']} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="thisWeek" name="This week" fill="#6366f1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="lastWeek" name="Last week" fill="#c7d2fe" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top Projects */}
        {topProjects.length > 0 && (
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-4">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-3">Top Projects</h3>
            <div className="space-y-2">
              {topProjects.map((p, i) => (
                <div key={p.name} className="flex items-center gap-3">
                  <span className="text-sm font-bold text-slate-400 dark:text-slate-500 w-4">{i + 1}</span>
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">{p.name}</span>
                      <span className="text-sm font-semibold text-slate-900 dark:text-white ml-2 shrink-0">{formatDurationShort(p.ms)}</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-500 rounded-full"
                        style={{ width: `${(p.ms / topProjects[0].ms) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Avg Sleep */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-4">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Avg Sleep (7 days)</h3>
          {avgSleepMs === 0 ? (
            <p className="text-slate-400 dark:text-slate-500 text-sm">No sleep data yet</p>
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-primary-600 dark:text-primary-400">
                {formatDurationShort(avgSleepMs)}
              </span>
              <span className="text-sm text-slate-500 dark:text-slate-400">per night</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
