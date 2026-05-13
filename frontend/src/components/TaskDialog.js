import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  TextField, Grid, MenuItem, Select, InputLabel, FormControl,
  Slider, Typography, Box, Chip, OutlinedInput, Checkbox, ListItemText
} from '@mui/material';

const PRIORITIES = ['High', 'Medium', 'Low'];
const PRIORITY_LABELS = { High: 'Alta', Medium: 'Média', Low: 'Baixa' };
const STATUSES = ['Not Started', 'In Progress', 'Completed', 'On Hold', 'Cancelled'];
const STATUS_LABELS = {
  'Not Started': 'Não iniciado', 'In Progress': 'Em andamento',
  'Completed': 'Concluído', 'On Hold': 'Em espera', 'Cancelled': 'Cancelado'
};
const COLORS = [
  '#4A90D9', '#E74C3C', '#2ECC71', '#F39C12', '#9B59B6',
  '#1ABC9C', '#E67E22', '#34495E', '#E91E63', '#00BCD4',
];

const DEFAULT = {
  name: '', description: '', start_date: '', end_date: '',
  duration: 1, progress: 0, priority: 'Medium',
  status: 'Not Started', assignee: '', parent_id: '',
  dependencies: [], color: '#4A90D9',
};

export default function TaskDialog({ open, onClose, onSubmit, initial, tasks }) {
  const [form, setForm] = useState(DEFAULT);

  useEffect(() => {
    if (open) {
      if (initial) {
        setForm({
          ...DEFAULT,
          ...initial,
          parent_id: initial.parent_id ?? '',
          dependencies: initial.dependencies || [],
          start_date: initial.start_date || '',
          end_date: initial.end_date || '',
        });
      } else {
        setForm(DEFAULT);
      }
    }
  }, [open, initial]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  // Auto-calc duration when dates change
  const handleDateChange = (field, value) => {
    setForm((f) => {
      const updated = { ...f, [field]: value };
      if (updated.start_date && updated.end_date) {
        const start = new Date(updated.start_date);
        const end = new Date(updated.end_date);
        if (end >= start) {
          updated.duration = Math.round((end - start) / 86400000) + 1;
        }
      }
      return updated;
    });
  };

  const handleSubmit = () => {
    if (!form.name.trim()) return;
    onSubmit({
      ...form,
      parent_id: form.parent_id || null,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      duration: Number(form.duration) || 1,
      progress: Number(form.progress) || 0,
    });
  };

  const parentOptions = tasks.filter((t) => !t.parent_id && t.id !== initial?.id);
  const depOptions = tasks.filter((t) => t.id !== initial?.id);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{initial ? 'Editar Tarefa' : 'Nova Tarefa'}</DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 0.5 }}>
          <Grid item xs={12} md={8}>
            <TextField label="Nome da Tarefa *" value={form.name} onChange={set('name')} fullWidth autoFocus />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField label="Responsável" value={form.assignee} onChange={set('assignee')} fullWidth />
          </Grid>

          <Grid item xs={12} md={4}>
            <TextField
              label="Data de Início" type="date" value={form.start_date}
              onChange={(e) => handleDateChange('start_date', e.target.value)}
              fullWidth InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField
              label="Data de Fim" type="date" value={form.end_date}
              onChange={(e) => handleDateChange('end_date', e.target.value)}
              fullWidth InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField
              label="Duração (dias)" type="number" value={form.duration}
              onChange={set('duration')} fullWidth inputProps={{ min: 1 }}
            />
          </Grid>

          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>Prioridade</InputLabel>
              <Select value={form.priority} onChange={set('priority')} label="Prioridade">
                {PRIORITIES.map((p) => (
                  <MenuItem key={p} value={p}>{PRIORITY_LABELS[p]}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select value={form.status} onChange={set('status')} label="Status">
                {STATUSES.map((s) => (
                  <MenuItem key={s} value={s}>{STATUS_LABELS[s]}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>Tarefa Pai</InputLabel>
              <Select value={form.parent_id} onChange={set('parent_id')} label="Tarefa Pai">
                <MenuItem value="">Nenhuma</MenuItem>
                {parentOptions.map((t) => (
                  <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={8}>
            <FormControl fullWidth>
              <InputLabel>Dependências</InputLabel>
              <Select
                multiple
                value={form.dependencies}
                onChange={(e) => setForm((f) => ({ ...f, dependencies: e.target.value }))}
                input={<OutlinedInput label="Dependências" />}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map((id) => {
                      const t = tasks.find((x) => x.id === id);
                      return <Chip key={id} label={t?.name || id} size="small" />;
                    })}
                  </Box>
                )}
              >
                {depOptions.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    <Checkbox checked={form.dependencies.includes(t.id)} />
                    <ListItemText primary={t.name} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={4}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Cor da Tarefa
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mt: 0.5, flexWrap: 'wrap' }}>
              {COLORS.map((c) => (
                <Box
                  key={c}
                  onClick={() => setForm((f) => ({ ...f, color: c }))}
                  sx={{
                    width: 24, height: 24, borderRadius: '50%', background: c,
                    cursor: 'pointer', border: form.color === c ? '3px solid #000' : '2px solid transparent',
                    transition: 'transform 0.1s',
                    '&:hover': { transform: 'scale(1.2)' },
                  }}
                />
              ))}
            </Box>
          </Grid>

          <Grid item xs={12}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Progresso: {form.progress}%
            </Typography>
            <Slider
              value={form.progress}
              min={0} max={100} step={5}
              onChange={(_, v) => setForm((f) => ({ ...f, progress: v }))}
              marks={[{ value: 0, label: '0%' }, { value: 50, label: '50%' }, { value: 100, label: '100%' }]}
              sx={{ color: form.progress >= 100 ? '#44BB44' : '#2E75B6' }}
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              label="Descrição" value={form.description}
              onChange={set('description')} fullWidth multiline rows={3}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={!form.name.trim()}>
          {initial ? 'Salvar' : 'Criar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
