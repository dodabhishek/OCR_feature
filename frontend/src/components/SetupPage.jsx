import React, { useState } from "react";
import { FolderPlus, Folder, ArrowRight, Plus, X } from "lucide-react";

export default function SetupPage({ projects, onCreateProject, onSelectProject }) {
  const [newProjectName, setNewProjectName] = useState("");
  const [newSchemaKey, setNewSchemaKey] = useState("");
  const [schemaKeys, setSchemaKeys] = useState([]);

  const handleAddKey = (e) => {
    e.preventDefault();
    const cleanKey = newSchemaKey.trim().replace(/[^a-zA-Z0-9_]/g, ""); // allow alphanumeric and underscore
    if (!cleanKey) return;
    if (!schemaKeys.includes(cleanKey)) {
      setSchemaKeys((prev) => [...prev, cleanKey]);
    }
    setNewSchemaKey("");
  };

  const handleRemoveKey = (keyToRemove) => {
    setSchemaKeys((prev) => prev.filter((k) => k !== keyToRemove));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    onCreateProject(newProjectName.trim(), schemaKeys);
    setNewProjectName("");
    setSchemaKeys([]);
  };

  return (
    <div style={{ maxWidth: "800px", margin: "40px auto", padding: "0 20px" }}>
      {/* Creation card */}
      <div className="glass-panel" style={{ padding: "30px", marginBottom: "30px" }}>
        <h2 style={{ fontSize: "24px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "10px" }}>
          <FolderPlus size={24} color="#38bdf8" />
          Create New Project
        </h2>
        
        <form onSubmit={handleSubmit}>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            
            {/* Project Name */}
            <div>
              <label style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "6px" }}>Project Name</label>
              <input
                type="text"
                className="glass-input"
                placeholder="E.g., Invoices 2026, Cargo Receipts..."
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                style={{ width: "100%" }}
                required
              />
            </div>

            {/* Schema Key Builder */}
            <div>
              <label style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "6px" }}>
                Metadata Schema Keys (Optional - e.g., Total_Amount, Invoice_Date)
              </label>
              <div style={{ display: "flex", gap: "12px" }}>
                <input
                  type="text"
                  className="glass-input"
                  placeholder="Type a key and press Add"
                  value={newSchemaKey}
                  onChange={(e) => setNewSchemaKey(e.target.value)}
                  style={{ flex: 1 }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddKey(e);
                    }
                  }}
                />
                <button type="button" onClick={handleAddKey} className="btn-secondary" style={{ padding: "10px 16px" }}>
                  <Plus size={16} />
                  Add
                </button>
              </div>
              
              {/* Badges */}
              {schemaKeys.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "12px" }}>
                  {schemaKeys.map((key) => (
                    <span 
                      key={key} 
                      style={{ 
                        display: "inline-flex", 
                        alignItems: "center", 
                        gap: "6px", 
                        background: "rgba(56, 189, 248, 0.1)", 
                        color: "#38bdf8", 
                        padding: "4px 10px", 
                        borderRadius: "16px",
                        fontSize: "12px",
                        border: "1px solid rgba(56, 189, 248, 0.2)"
                      }}
                    >
                      {key}
                      <X 
                        size={12} 
                        style={{ cursor: "pointer" }} 
                        onClick={() => handleRemoveKey(key)}
                      />
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" className="btn-primary" style={{ alignSelf: "flex-end", padding: "12px 24px" }}>
              Create Project
            </button>
          </div>
        </form>
      </div>

      {/* Projects List */}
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
                  <div style={{ display: "flex", gap: "12px", alignItems: "center", marginTop: "4px" }}>
                    <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                      Created: {new Date(project.createdAt).toLocaleDateString()}
                    </span>
                    {project.schemaKeys && project.schemaKeys.length > 0 && (
                      <span style={{ fontSize: "11px", color: "#38bdf8", background: "rgba(56, 189, 248, 0.05)", padding: "2px 8px", borderRadius: "10px" }}>
                        {project.schemaKeys.length} Schema Keys
                      </span>
                    )}
                  </div>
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
