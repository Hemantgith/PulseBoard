import React, { useState, useEffect } from 'react';
import api from './api/client';
import { useAuth } from './context/AuthContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { KanbanBoard } from './components/board/KanbanBoard';
import { AutomationsPage } from './components/automations/AutomationsPage';
import { MembersPage } from './components/members/MembersPage';
import { ActivityDrawer } from './components/layout/ActivityDrawer';
import { CreateProjectModal } from './components/layout/CreateProjectModal';
import { LoginPage } from './pages/LoginPage';
import { Loader2 } from 'lucide-react';

export function App() {
  const { user, loading, currentTenant } = useAuth();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [activeTab, setActiveTab] = useState('board'); // 'board' | 'automations' | 'members'
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

  // Fetch Projects & Members when Tenant changes
  useEffect(() => {
    if (!user || !currentTenant) return;

    const loadWorkspaceData = async () => {
      try {
        const [projRes, memRes] = await Promise.all([
          api.get('/projects'),
          api.get('/tenants/current/members'),
        ]);

        const projectList = projRes.data.projects || [];
        setProjects(projectList);
        setMembers(memRes.data.members || []);

        if (projectList.length > 0) {
          setSelectedProject(projectList[0]);
        } else {
          setSelectedProject(null);
        }
      } catch (err) {
        console.error('Failed to load workspace data:', err);
      }
    };

    loadWorkspaceData();
  }, [user, currentTenant?.id]);

  const handleCreateProject = async (projectData) => {
    const res = await api.post('/projects', projectData);
    const newProj = res.data.project;
    setProjects((prev) => [newProj, ...prev]);
    setSelectedProject(newProj);
    setActiveTab('board');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-indigo-400">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Navbar */}
      <Navbar onOpenActivity={() => setIsActivityOpen(true)} />

      {/* Main Workspace Body */}
      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          projects={projects}
          selectedProject={selectedProject}
          onSelectProject={setSelectedProject}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onCreateProject={() => setIsCreateProjectOpen(true)}
        />

        <main className="flex-1 flex flex-col overflow-hidden bg-slate-950">
          {activeTab === 'board' && (
            <KanbanBoard project={selectedProject} members={members} />
          )}

          {activeTab === 'automations' && <AutomationsPage projects={projects} />}

          {activeTab === 'members' && <MembersPage />}
        </main>
      </div>

      {/* Live Activity Drawer */}
      <ActivityDrawer
        isOpen={isActivityOpen}
        onClose={() => setIsActivityOpen(false)}
      />

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={isCreateProjectOpen}
        onClose={() => setIsCreateProjectOpen(false)}
        onCreate={handleCreateProject}
      />
    </div>
  );
}

export default App;
