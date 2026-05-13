import React, { useMemo } from 'react';
import { Box, Typography, Tooltip, IconButton, Paper } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';

dayjs.locale('pt-br');

const ROW_HEIGHT = 36;
const LABEL_WIDTH = 220;
const DAY_WIDTH = 28;

export default function GanttChart({ tasks, onEdit }) {
  const { minDate, maxDate, days } = useMemo(() => {
    const starts = tasks.filter((t) => t.start_date).map((t) => dayjs(t.start_date));
    const ends = tasks.filter((t) => t.end_date).map((t) => dayjs(t.end_date));
    if (!starts.length) return { minDate: dayjs(), maxDate: dayjs().add(30, 'day'), days: [] };
    const min = starts.reduce((a, b) => (a.isBefore(b) ? a : b)).subtract(1, 'day');
    const max = ends.reduce((a, b) => (a.isAfter(b) ? a : b)).add(2, 'day');
    const days = [];
    let cur = min;
    while (cur.isBefore(max) || cur.isSame(max)) {
      days.push(cur);
      cur = cur.add(1, 'day');
    }
    return { minDate: min, maxDate: max, days };
  }, [tasks]);

  const today = dayjs();
  const todayOffset = today.diff(minDate, 'day');

  // Group by month for header
  const months = useMemo(() => {
    const m = [];
    days.forEach((d, i) => {
      const key = d.format('MMM YYYY');
      if (!m.length || m[m.length - 1].label !== key) {
        m.push({ label: key, startIdx: i, count: 1 });
      } else {
        m[m.length - 1].count += 1;
      }
    });
    return m;
  }, [days]);

  if (!tasks.length) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <Typography color="text.secondary">Adicione tarefas com datas para ver o Gantt</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100%', overflow: 'auto', p: 2 }}>
      <Paper elevation={2} sx={{ display: 'inline-block', minWidth: '100%', overflow: 'hidden' }}>
        {/* Month header */}
        <Box sx={{ display: 'flex', background: '#1F4E79' }}>
          <Box sx={{ width: LABEL_WIDTH, flexShrink: 0, borderRight: '1px solid rgba(255,255,255,0.2)' }} />
          {months.map((m) => (
            <Box
              key={m.label}
              sx={{
                width: m.count * DAY_WIDTH,
                borderRight: '1px solid rgba(255,255,255,0.2)',
                px: 1, py: 0.5,
              }}
            >
              <Typography fontSize={11} fontWeight={700} color="#fff" noWrap>
                {m.label}
              </Typography>
            </Box>
          ))}
        </Box>

        {/* Day header */}
        <Box sx={{ display: 'flex', background: '#2E75B6', borderBottom: '2px solid #1F4E79' }}>
          <Box
            sx={{
              width: LABEL_WIDTH, flexShrink: 0, px: 1.5, py: 0.5,
              borderRight: '1px solid rgba(255,255,255,0.2)',
            }}
          >
            <Typography fontSize={11} fontWeight={700} color="#fff">Tarefa</Typography>
          </Box>
          {days.map((d, i) => {
            const isToday = d.isSame(today, 'day');
            const isWeekend = d.day() === 0 || d.day() === 6;
            return (
              <Box
                key={i}
                sx={{
                  width: DAY_WIDTH, flexShrink: 0, textAlign: 'center', py: 0.5,
                  background: isToday ? '#FFC107' : isWeekend ? 'rgba(0,0,0,0.15)' : 'transparent',
                  borderRight: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <Typography fontSize={10} color={isToday ? '#000' : '#fff'} fontWeight={isToday ? 700 : 400}>
                  {d.format('D')}
                </Typography>
              </Box>
            );
          })}
        </Box>

        {/* Task rows */}
        {tasks.map((task, idx) => {
          const isParent = !task.parent_id;
          const startOff = task.start_date ? dayjs(task.start_date).diff(minDate, 'day') : null;
          const endOff = task.end_date ? dayjs(task.end_date).diff(minDate, 'day') : null;
          const barWidth = startOff !== null && endOff !== null ? (endOff - startOff + 1) * DAY_WIDTH : 0;
          const barLeft = startOff !== null ? startOff * DAY_WIDTH : 0;
          const color = task.color || '#4A90D9';
          const progress = task.progress || 0;

          return (
            <Box
              key={task.id}
              sx={{
                display: 'flex',
                height: ROW_HEIGHT,
                background: idx % 2 === 0 ? '#fff' : '#F5F8FD',
                borderBottom: '1px solid #e8eef5',
                '&:hover': { background: '#EBF3FB' },
              }}
            >
              {/* Label */}
              <Box
                sx={{
                  width: LABEL_WIDTH,
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  px: 1.5,
                  gap: 0.5,
                  borderRight: '2px solid #e0e7f0',
                  cursor: 'pointer',
                }}
                onClick={() => onEdit(task)}
              >
                {!isParent && <Box sx={{ width: 12, flexShrink: 0 }} />}
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
                <Tooltip title={task.name}>
                  <Typography
                    fontSize={12}
                    fontWeight={isParent ? 700 : 400}
                    noWrap
                    sx={{ flex: 1 }}
                  >
                    {task.name}
                  </Typography>
                </Tooltip>
              </Box>

              {/* Timeline */}
              <Box sx={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
                {/* Weekend overlays */}
                {days.map((d, i) => {
                  const isWeekend = d.day() === 0 || d.day() === 6;
                  if (!isWeekend) return null;
                  return (
                    <Box
                      key={i}
                      sx={{
                        position: 'absolute',
                        left: i * DAY_WIDTH,
                        top: 0,
                        width: DAY_WIDTH,
                        height: '100%',
                        background: 'rgba(0,0,0,0.04)',
                        pointerEvents: 'none',
                      }}
                    />
                  );
                })}

                {/* Today line */}
                {todayOffset >= 0 && todayOffset < days.length && (
                  <Box
                    sx={{
                      position: 'absolute',
                      left: todayOffset * DAY_WIDTH + DAY_WIDTH / 2,
                      top: 0,
                      width: 2,
                      height: '100%',
                      background: '#FFC107',
                      zIndex: 2,
                      pointerEvents: 'none',
                    }}
                  />
                )}

                {/* Bar */}
                {startOff !== null && endOff !== null && (
                  <Tooltip
                    title={`${task.name} | ${task.start_date} → ${task.end_date} | ${progress}%`}
                    arrow
                  >
                    <Box
                      sx={{
                        position: 'absolute',
                        left: barLeft,
                        width: barWidth,
                        height: isParent ? 18 : 14,
                        borderRadius: isParent ? 2 : 6,
                        background: color,
                        cursor: 'pointer',
                        overflow: 'hidden',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.18)',
                        zIndex: 1,
                      }}
                      onClick={() => onEdit(task)}
                    >
                      {/* Progress fill */}
                      <Box
                        sx={{
                          width: `${progress}%`,
                          height: '100%',
                          background: 'rgba(0,0,0,0.25)',
                          borderRadius: 'inherit',
                        }}
                      />
                    </Box>
                  </Tooltip>
                )}
              </Box>
            </Box>
          );
        })}
      </Paper>
    </Box>
  );
}
