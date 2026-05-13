import React, { useState } from 'react';
import {
  Box, Table, TableHead, TableBody, TableRow, TableCell,
  TableContainer, Paper, IconButton, Chip, Slider, Tooltip,
  Typography, TableSortLabel, TextField, InputAdornment
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';

const PRIORITY_COLORS = { High: 'error', Medium: 'warning', Low: 'success' };
const STATUS_COLORS = {
  'Not Started': 'default',
  'In Progress': 'primary',
  'Completed': 'success',
  'On Hold': 'warning',
  'Cancelled': 'error',
};

const PRIORITY_LABELS = { High: 'Alta', Medium: 'Média', Low: 'Baixa' };
const STATUS_LABELS = {
  'Not Started': 'Não iniciado',
  'In Progress': 'Em andamento',
  'Completed': 'Concluído',
  'On Hold': 'Em espera',
  'Cancelled': 'Cancelado',
};

export default function TaskTable({ tasks, onEdit, onDelete, onProgressChange }) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('sort_order');
  const [sortDir, setSortDir] = useState('asc');

  const handleSort = (col) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortBy(col); setSortDir('asc'); }
  };

  const filtered = tasks
    .filter((t) => t.name.toLowerCase().includes(search.toLowerCase()) ||
      (t.assignee || '').toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      const aVal = a[sortBy] ?? '';
      const bVal = b[sortBy] ?? '';
      const cmp = String(aVal).localeCompare(String(bVal), 'pt-BR', { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });

  const SCol = ({ id, label, width }) => (
    <TableCell sx={{ fontWeight: 700, background: '#1F4E79', color: '#fff', whiteSpace: 'nowrap', width }}>
      <TableSortLabel
        active={sortBy === id}
        direction={sortBy === id ? sortDir : 'asc'}
        onClick={() => handleSort(id)}
        sx={{ color: '#fff !important', '& .MuiTableSortLabel-icon': { color: '#90CAF9 !important' } }}
      >
        {label}
      </TableSortLabel>
    </TableCell>
  );

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', p: 2, gap: 1.5 }}>
      <TextField
        placeholder="Buscar tarefa ou responsável..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        size="small"
        sx={{ maxWidth: 360 }}
        InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
      />

      <TableContainer component={Paper} elevation={2} sx={{ flex: 1, overflow: 'auto' }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <SCol id="sort_order" label="#" width={40} />
              <SCol id="name" label="Tarefa" width={220} />
              <SCol id="assignee" label="Responsável" width={140} />
              <SCol id="start_date" label="Início" width={110} />
              <SCol id="end_date" label="Fim" width={110} />
              <SCol id="duration" label="Dias" width={70} />
              <SCol id="progress" label="Progresso" width={160} />
              <SCol id="priority" label="Prioridade" width={110} />
              <SCol id="status" label="Status" width={140} />
              <TableCell sx={{ fontWeight: 700, background: '#1F4E79', color: '#fff', width: 90 }}>Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                  Nenhuma tarefa encontrada
                </TableCell>
              </TableRow>
            )}
            {filtered.map((task, idx) => (
              <TableRow
                key={task.id}
                hover
                sx={{
                  background: task.parent_id ? '#F8FAFE' : '#fff',
                  '&:hover': { background: '#EBF3FB' },
                }}
              >
                <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>{idx + 1}</TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {task.parent_id && (
                      <Box sx={{ width: 12, height: 2, background: '#90CAF9', mr: 0.5, borderRadius: 1 }} />
                    )}
                    <Box
                      sx={{ width: 10, height: 10, borderRadius: '50%', background: task.color || '#4A90D9', flexShrink: 0 }}
                    />
                    <Typography fontSize={13} fontWeight={task.parent_id ? 400 : 600} noWrap>
                      {task.name}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Typography fontSize={12} color="text.secondary">{task.assignee || '—'}</Typography>
                </TableCell>
                <TableCell>
                  <Typography fontSize={12}>{task.start_date ? task.start_date.slice(0, 10) : '—'}</Typography>
                </TableCell>
                <TableCell>
                  <Typography fontSize={12}>{task.end_date ? task.end_date.slice(0, 10) : '—'}</Typography>
                </TableCell>
                <TableCell align="center">
                  <Typography fontSize={12}>{task.duration ?? '—'}</Typography>
                </TableCell>
                <TableCell sx={{ minWidth: 150 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Slider
                      size="small"
                      value={task.progress || 0}
                      min={0} max={100} step={5}
                      onChange={(_, v) => onProgressChange(task.id, v)}
                      sx={{ flex: 1, color: task.progress >= 100 ? '#44BB44' : '#2E75B6' }}
                    />
                    <Typography fontSize={11} sx={{ minWidth: 30 }}>{task.progress || 0}%</Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Chip
                    label={PRIORITY_LABELS[task.priority] || task.priority}
                    color={PRIORITY_COLORS[task.priority] || 'default'}
                    size="small"
                    sx={{ fontSize: 11, fontWeight: 600 }}
                  />
                </TableCell>
                <TableCell>
                  <Chip
                    label={STATUS_LABELS[task.status] || task.status}
                    color={STATUS_COLORS[task.status] || 'default'}
                    size="small"
                    variant="outlined"
                    sx={{ fontSize: 11 }}
                  />
                </TableCell>
                <TableCell>
                  <Tooltip title="Editar">
                    <IconButton size="small" onClick={() => onEdit(task)} color="primary">
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Excluir">
                    <IconButton
                      size="small"
                      onClick={() => { if (window.confirm('Excluir tarefa?')) onDelete(task.id); }}
                      color="error"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
