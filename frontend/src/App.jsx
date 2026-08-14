import { useState, useEffect } from "react";
import SetupPage from "./components/SetupPage";
import DashboardPage from "./components/DashboardPage";
import AnnotationWorkspace from "./components/AnnotationWorkspace";
import { projectAPI } from "./utils/api";
import { Folder } from "lucide-react";
import "./App.css";

function App() {
  const [currentView, setCurrentView] = useState("projects"); // "projects", "dashboard", "workspace"
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedAssetId, setSelectedAssetId] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const data = await projectAPI.list();
      setProjects(data);
    } catch (err) {
      console.error("Failed to load projects", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreateProject = async (name, schemaKeys = []) => {
    try {
      const newProj = await projectAPI.create(name, schemaKeys);
      setProjects((prev) => [...prev, newProj]);
    } catch (err) {
      console.error("Failed to create project", err);
    }
  };

  const handleSelectProject = (project) => {
    setSelectedProject(project);
    setCurrentView("dashboard");
  };

  const handleSelectAsset = (asset) => {
    setSelectedAssetId(asset.id);
    setCurrentView("workspace");
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* App Header */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 30px",
          borderBottom: "1px solid var(--border-glow)",
          background: "rgba(6, 13, 32, 0.5)",
          backdropFilter: "blur(12px)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Folder size={24} color="#38bdf8" />
          <span style={{ fontSize: "20px", fontWeight: "600", letterSpacing: "0.5px" }}>
            OCR Annotation Tool
          </span>
        </div>
        <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
          OCR Annotation Platform v1.0
        </span>
      </header>

      {/* Main content body */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {loading ? (
          <div style={{ display: "flex", flex: 1, justifyContent: "center", alignItems: "center" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ display: "inline-block", width: "40px", height: "40px", border: "3px solid rgba(56, 189, 248, 0.3)", borderRadius: "50%", borderTopColor: "#38bdf8", animation: "spin 1s linear infinite" }}></div>
              <p style={{ marginTop: "12px", color: "var(--text-muted)" }}>Loading components...</p>
            </div>
          </div>
        ) : (
          <>
            {currentView === "projects" && (
              <SetupPage
                projects={projects}
                onCreateProject={handleCreateProject}
                onSelectProject={handleSelectProject}
              />
            )}

            {currentView === "dashboard" && selectedProject && (
              <DashboardPage
                project={selectedProject}
                onBack={() => {
                  setCurrentView("projects");
                  setSelectedProject(null);
                }}
                onSelectAsset={handleSelectAsset}
              />
            )}

            {currentView === "workspace" && selectedAssetId && (
              <AnnotationWorkspace
                assetId={selectedAssetId}
                project={selectedProject}
                onBack={() => {
                  setCurrentView("dashboard");
                  setSelectedAssetId(null);
                }}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
