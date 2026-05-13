import React, { useState, useEffect } from 'react';
import {
  Box, Tabs, Tab, Typography, Button, IconButton, Chip, Tooltip,
  LinearProgress, Stack, AppBar, Toolbar, Menu, MenuItem
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { getTasks, createTask, updateTask, deleteTask, exportProject, updateProject, deleteProject as apiDeleteProject } from '../api';
import TaskTable from './TaskTable';
import GanttChart from './GanttChart';
import TaskDialog from './TaskDialog';
import ProjectDialog from './ProjectDialog';

export default function ProjectView({ project, onProjectUpdated, onProjectDeleted }) {
  const [tab, setTab] = useState(0);
  const [tasks, setTasks] = useState([]);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [projDialogOpen, setProjDialogOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [exporting, setExporting] = useState(false);

  const load = async () => {
    const res = await getTasks(project.id);
    setTasks(res.data);
  };

  useEffect(() => { load(); }, [project.id]);

  const handleCreateTask = async (data) => {
    if (editingTask) {
      const res = await updateTask(editingTask.id, data);
      setTasks((t) => t.map((x) => (x.id === editingTask.id ? res.data : x)));
    } else {
      const res = await createTask(project.id, { ...data, project_id: project.id });
      setTasks((t) => [...t, res.data]);
    }
    setTaskDialogOpen(false);
    setEditingTask(null);
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    setTaskDialogOpen(true);
  };

  const handleDeleteTask = async (taskId) => {
    await deleteTask(taskId);
    setTasks((t) => t.filter((x) => x.id !== taskId));
  };

  const handleProgressChange = async (taskId, progress) => {
    const res = await updateTask(taskId, { progress });
    setTasks((t) => t.map((x) => (x.id === taskId ? res.data : x)));
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportProject(project.id, project.name);
    } finally {
      setExporting(false);
    }
  };

  const handleProjEdit = async (data) => {
    const res = await updateProject(project.id, data);
    onProjectUpdated(res.data);
    setProjDialogOpen(false);
  };

  const handleProjDelete = async () => {
    if (window.confirm(`Excluir projeto "${project.name}"? Esta ação não pode ser desfeita.`)) {
      await apiDeleteProject(project.id);
      onProjectDeleted();
    }
    setAnchorEl(null);
  };

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const avgProgress = totalTasks > 0
    ? Math.round(tasks.reduce((s, t) => s + (t.progress || 0), 0) / totalTasks)
    : 0;

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <AppBar position="static" elevation={0} sx={{ background: '#fff', borderBottom: '1px solid #e0e7f0' }}>
        <Toolbar sx={{ gap: 1 }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" fontWeight={700} color="primary" noWrap>
              {project.name}
            </Typography>
            {project.description && (
              <Typography variant="caption" color="text.secondary" noWrap>
                {project.description}
              </Typography>
            )}
          </Box>

          {/* Stats */}
          <Stack direction="row" spacing={1} sx={{ display: { xs: 'none', md: 'flex' } }}>
            <Chip label={`${totalTasks} tarefas`} size="small" color="primary" variant="outlined" />
            <Chip label={`${completedTasks} concluídas`} size="small" color="success" variant="outlined" />
            <Chip label={`${avgProgress}% progresso`} size="small" color="secondary" variant="outlined" />
          </Stack>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            size="small"
            onClick={() => { setEditingTask(null); setTaskDialogOpen(true); }}
          >
            Nova Tarefa
          </Button>

          <Tooltip title="Exportar para Excel">
            <span>
              <Button
                variant="outlined"
                startIcon={<FileDownloadIcon />}
                size="small"
                onClick={handleExport}
                disabled={exporting || tasks.length === 0}
              >
                {exporting ? 'Exportando...' : 'Excel'}
              </Button>
            </span>
          </Tooltip>

          <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
            <MoreVertIcon />
          </IconButton>
          <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
            <MenuItem onClick={() => { setProjDialogOpen(true); setAnchorEl(null); }}>
              <EditIcon fontSize="small" sx={{ mr: 1 }} /> Editar Projeto
            </MenuItem>
            <MenuItem onClick={handleProjDelete} sx={{ color: 'error.main' }}>
              <DeleteIcon fontSize="small" sx={{ mr: 1 }} /> Excluir Projeto
            </MenuItem>
          </Menu>
        </Toolbar>
        {avgProgress > 0 && (
          <LinearProgress
            variant="determinate"
            value={avgProgress}
            sx={{ height: 3 }}
          />
        )}
      </AppBar>

      {/* Tabs */}
      <Box sx={{ borderBottom: '1px solid #e0e7f0', background: '#fff' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2 }}>
          <Tab label="Lista de Tarefas" />
          <Tab label="Gráfico de Gantt" />
        </Tabs>
      </Box>

      {/* Content */}
      <Box sx={{ flex: 1, overflow: 'hidden' }}>
        {tab === 0 && (
          <TaskTable
            tasks={tasks}
            onEdit={handleEditTask}
            onDelete={handleDeleteTask}
            onProgressChange={handleProgressChange}
          />
        )}
        {tab === 1 && (
          <GanttChart tasks={tasks} onEdit={handleEditTask} />
        )}
      </Box>

      <TaskDialog
        open={taskDialogOpen}
        onClose={() => { setTaskDialogOpen(false); setEditingTask(null); }}
        onSubmit={handleCreateTask}
        initial={editingTask}
        tasks={tasks}
      />

      <ProjectDialog
        open={projDialogOpen}
        onClose={() => setProjDialogOpen(false)}
        onSubmit={handleProjEdit}
        initial={project}
      />
    </Box>
  );
}
