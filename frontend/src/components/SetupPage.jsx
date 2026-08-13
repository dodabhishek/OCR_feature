import React, { useState } from "react";
import { FolderPlus, Folder, ArrowRight } from "lucide-react";

export default function SetupPage({ projects, onCreateProject, onSelectProject }) {
  const [newProjectName, setNewProjectName] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    onCreateProject(newProjectName);
    setNewProjectName("");
  };

  return (
    <div style={{ maxWidth: "800px", margin: "40px auto", padding: "0 20px" }}>
      <div className="glass-panel" style={{ padding: "30px", marginBottom: "30px" }}>
        <h2 style={{ fontSize: "24px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "10px" }}>
          <FolderPlus size={24} color="#38bdf8" />
          Create New Project
        </h2>
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: "12px" }}>
          <input
            type="text"
            className="glass-input"
            placeholder="E.g., Invoices 2026, Cargo Receipts..."
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn-primary">
            Create Project
          </button>
        </form>
      </div>

      <div className="glass-panel" style={{ padding: "30px" }}>
        <h2 style={{ fontSize: "24px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "10px" }}>
          <Folder size={24} color="#38bdf8" />
          Existing Projects
        </h2>

        {projects.length === 0 ? (
          <p style={{ color: "#94a3b8", textAlign: "center", padding: "20px 0" }}>
            No projects created yet. Use the box above to get started.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {projects.map((project) => (
              <div
                key={project.id}
                onClick={() => onSelectProject(project)}
                className="glass-panel"
                style={{
                  padding: "16px 20px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  cursor: "pointer",
                  border: "1px solid rgba(255, 255, 255, 0.05)",
                  transition: "background 0.2s, border-color 0.2s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(255, 255, 255, 0.08)";
                  e.currentTarget.style.borderColor = "rgba(56, 189, 248, 0.3)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(255, 255, 255, 0.05)";
                  e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.05)";
                }}
              >
                <div>
                  <h3 style={{ fontSize: "18px", fontWeight: "500", color: "#f8fafc" }}>{project.name}</h3>
                  <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                    Created: {new Date(project.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <ArrowRight size={20} color="#38bdf8" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
