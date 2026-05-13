import React, { useState, useEffect } from 'react';
import {
  Box, CssBaseline, ThemeProvider, createTheme, AppBar, Toolbar,
  Typography, Drawer, List, ListItem, ListItemButton, ListItemText,
  ListItemIcon, Divider, Button, IconButton, Tooltip
} from '@mui/material';
import FolderIcon from '@mui/icons-material/Folder';
import AddIcon from '@mui/icons-material/Add';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import ProjectDialog from './components/ProjectDialog';
import ProjectView from './components/ProjectView';
import { getProjects, createProject, deleteProject } from './api';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1F4E79' },
    secondary: { main: '#2E75B6' },
    background: { default: '#F0F4FA', paper: '#FFFFFF' },
  },
  typography: { fontFamily: 'Inter, sans-serif' },
  components: {
    MuiButton: { styleOverrides: { root: { textTransform: 'none', borderRadius: 8 } } },
    MuiPaper: { styleOverrides: { root: { borderRadius: 12 } } },
  },
});

const DRAWER_WIDTH = 260;

export default function App() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const load = async () => {
    const res = await getProjects();
    setProjects(res.data);
    if (res.data.length > 0 && !selectedProject) {
      setSelectedProject(res.data[0]);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (data) => {
    const res = await createProject(data);
    setProjects((p) => [res.data, ...p]);
    setSelectedProject(res.data);
    setDialogOpen(false);
  };

  const handleDelete = async (id) => {
    await deleteProject(id);
    const updated = projects.filter((p) => p.id !== id);
    setProjects(updated);
    setSelectedProject(updated.length > 0 ? updated[0] : null);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', height: '100vh' }}>
        {/* Sidebar */}
        <Drawer
          variant="permanent"
          sx={{
            width: DRAWER_WIDTH,
            flexShrink: 0,
            '& .MuiDrawer-paper': {
              width: DRAWER_WIDTH,
              boxSizing: 'border-box',
              background: '#1F4E79',
              color: '#fff',
            },
          }}
        >
          <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
            <AccountTreeIcon sx={{ color: '#90CAF9', fontSize: 28 }} />
            <Typography variant="h6" fontWeight={700} color="#fff">
              Project Planner
            </Typography>
          </Box>
          <Divider sx={{ borderColor: 'rgba(255,255,255,0.15)' }} />
          <Box sx={{ p: 1.5 }}>
            <Button
              fullWidth
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setDialogOpen(true)}
              sx={{ background: '#2E75B6', '&:hover': { background: '#1565A0' } }}
            >
              Novo Projeto
            </Button>
          </Box>
          <Divider sx={{ borderColor: 'rgba(255,255,255,0.15)' }} />
          <List dense sx={{ flex: 1, overflowY: 'auto' }}>
            {projects.map((p) => (
              <ListItem key={p.id} disablePadding>
                <ListItemButton
                  selected={selectedProject?.id === p.id}
                  onClick={() => setSelectedProject(p)}
                  sx={{
                    borderRadius: 2,
                    mx: 0.5,
                    '&.Mui-selected': { background: 'rgba(255,255,255,0.15)' },
                    '&:hover': { background: 'rgba(255,255,255,0.1)' },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    <FolderIcon sx={{ color: '#90CAF9', fontSize: 20 }} />
                  </ListItemIcon>
                  <ListItemText
                    primary={p.name}
                    primaryTypographyProps={{ fontSize: 13, color: '#fff', noWrap: true }}
                    secondary={p.created_at}
                    secondaryTypographyProps={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }}
                  />
                </ListItemButton>
              </ListItem>
            ))}
            {projects.length === 0 && (
              <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, textAlign: 'center', mt: 4 }}>
                Nenhum projeto ainda
              </Typography>
            )}
          </List>
        </Drawer>

        {/* Main content */}
        <Box component="main" sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {selectedProject ? (
            <ProjectView
              project={selectedProject}
              onProjectUpdated={(p) => {
                setSelectedProject(p);
                setProjects((prev) => prev.map((x) => (x.id === p.id ? p : x)));
              }}
              onProjectDeleted={() => handleDelete(selectedProject.id)}
            />
          ) : (
            <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 2 }}>
              <AccountTreeIcon sx={{ fontSize: 80, color: '#ccc' }} />
              <Typography variant="h5" color="text.secondary">
                Selecione ou crie um projeto
              </Typography>
              <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
                Novo Projeto
              </Button>
            </Box>
          )}
        </Box>
      </Box>

      <ProjectDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleCreate}
      />
    </ThemeProvider>
  );
}
