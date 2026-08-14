import React, { useState, useEffect, useRef, useCallback } from "react";
import { ArrowLeft, Upload, FileText, Loader2, Play, AlertCircle, CheckCircle2, Download } from "lucide-react";
import { projectAPI } from "../utils/api";
import { API_BASE_URL } from "../constants";

export default function DashboardPage({ project, onBack, onSelectAsset }) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const fetchAssets = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const data = await projectAPI.getAssets(project.id);
      setAssets(data);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Failed to load assets.");
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [project.id]);

  useEffect(() => {
    fetchAssets(true);
  }, [project.id, fetchAssets]);

  // Polling if any asset is pending or processing
  useEffect(() => {
    const hasPendingOrProcessing = assets.some(
      (a) => a.status === "PENDING" || a.status === "PROCESSING"
    );

    if (!hasPendingOrProcessing) return;

    const interval = setInterval(() => {
      fetchAssets(false);
    }, 3000);

    return () => clearInterval(interval);
  }, [assets, fetchAssets]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");
    try {
      await projectAPI.uploadAsset(project.id, file);
      await fetchAssets(false);
    } catch (err) {
      console.error(err);
      setError("Failed to upload asset.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleExport = async () => {
    try {
      const data = await projectAPI.exportData(project.id);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${project.name.toLowerCase().replace(/\s+/g, "_")}_annotations.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
      setError("Failed to export project annotations.");
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "COMPLETED":
        return (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "#4ade80", fontSize: "12px", background: "rgba(74, 222, 128, 0.1)", padding: "4px 8px", borderRadius: "12px" }}>
            <CheckCircle2 size={14} />
            Completed
          </span>
        );
      case "PROCESSING":
        return (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "#60a5fa", fontSize: "12px", background: "rgba(96, 165, 250, 0.1)", padding: "4px 8px", borderRadius: "12px" }}>
            <Loader2 size={14} className="animate-spin" />
            Processing
          </span>
        );
      case "FAILED":
        return (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "#f87171", fontSize: "12px", background: "rgba(248, 113, 113, 0.1)", padding: "4px 8px", borderRadius: "12px" }}>
            <AlertCircle size={14} />
            Failed
          </span>
        );
      default:
        return (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "#fbbf24", fontSize: "12px", background: "rgba(251, 191, 36, 0.1)", padding: "4px 8px", borderRadius: "12px" }}>
            <Loader2 size={14} className="animate-spin" />
            Pending
          </span>
        );
    }
  };

  return (
    <div style={{ maxWidth: "1000px", margin: "40px auto", padding: "0 20px" }}>
      
      {/* Top Header Controls */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
        <button onClick={onBack} className="btn-secondary" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <ArrowLeft size={16} />
          Back to Projects
        </button>
        
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button onClick={handleExport} className="btn-secondary" style={{ display: "flex", alignItems: "center", gap: "8px", borderColor: "#38bdf8" }}>
            <Download size={16} color="#38bdf8" />
            Export Annotations
          </button>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: "24px", marginBottom: "30px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <h1 style={{ fontSize: "28px", fontWeight: "600", color: "#f8fafc" }}>
            {project.name}
          </h1>
          {project.schemaKeys && project.schemaKeys.length > 0 && (
            <p style={{ color: "#94a3b8", fontSize: "14px", marginTop: "4px" }}>
              Active Schema Keys: {project.schemaKeys.join(", ")}
            </p>
          )}
        </div>

      </div>

      {error && (
        <div className="glass-panel" style={{ padding: "16px", marginBottom: "20px", borderColor: "rgba(248, 113, 113, 0.3)", display: "flex", alignItems: "center", gap: "10px", color: "#f87171" }}>
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Zone */}
      <div 
        className="glass-panel" 
        style={{ 
          padding: "40px", 
          textAlign: "center", 
          marginBottom: "30px", 
          borderStyle: "dashed", 
          borderWidth: "2px",
          borderColor: uploading ? "var(--accent-color)" : "var(--border-glow)",
          cursor: "pointer"
        }}
        onClick={() => !uploading && fileInputRef.current?.click()}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept="image/*,.pdf" 
          style={{ display: "none" }} 
        />
        {uploading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
            <Loader2 size={48} color="#38bdf8" className="animate-spin" />
            <h3 style={{ fontSize: "18px", color: "#f8fafc" }}>Uploading & Processing Page Documents...</h3>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
            <Upload size={48} color="#38bdf8" />
            <h3 style={{ fontSize: "18px", color: "#f8fafc" }}>Upload Image or PDF</h3>
            <p style={{ color: "#94a3b8", fontSize: "14px" }}>PNG, JPG, JPEG, WEBP or multi-page PDF documents.</p>
          </div>
        )}
      </div>

      {/* Assets List */}
      <div className="glass-panel" style={{ padding: "30px" }}>
        <h2 style={{ fontSize: "22px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "10px" }}>
          <FileText size={22} color="#38bdf8" />
          Document Assets ({assets.length})
        </h2>

        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "40px 0" }}>
            <Loader2 size={36} color="#38bdf8" className="animate-spin" />
          </div>
        ) : assets.length === 0 ? (
          <p style={{ color: "#94a3b8", textAlign: "center", padding: "40px 0" }}>
            No assets in this project. Drag & drop or click above to upload.
          </p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "20px" }}>
            {assets.map((asset) => (
              <div 
                key={asset.id} 
                className="glass-panel" 
                style={{ 
                  overflow: "hidden", 
                  display: "flex", 
                  flexDirection: "column",
                  border: "1px solid rgba(255, 255, 255, 0.05)",
                  transition: "transform 0.2s, border-color 0.2s"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.borderColor = "rgba(56, 189, 248, 0.3)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.05)";
                }}
              >
                {/* Thumbnail */}
                <div style={{ height: "160px", background: "rgba(0, 0, 0, 0.2)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", position: "relative" }}>
                  <img 
                    src={`${API_BASE_URL}/uploads/${asset.image}`} 
                    alt={asset.originalName} 
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                  <div style={{ position: "absolute", top: "10px", right: "10px" }}>
                    {getStatusBadge(asset.status)}
                  </div>
                </div>

                {/* Details */}
                <div style={{ padding: "16px", display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
                  <div>
                    <h4 style={{ fontSize: "16px", fontWeight: "500", color: "#f8fafc", marginBottom: "4px", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                      {asset.originalName}
                    </h4>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                      <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                        {new Date(asset.createdAt).toLocaleDateString()}
                      </span>
                      {asset.ocr?.engine && (
                        <span style={{ fontSize: "11px", color: "#64748b" }}>
                          {asset.ocr.engine.replace("-mock", " (Mock)")}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => onSelectAsset(asset)}
                    disabled={asset.status === "PENDING" || asset.status === "PROCESSING"}
                    className="btn-primary" 
                    style={{ 
                      width: "100%", 
                      justifyContent: "center",
                      opacity: (asset.status === "PENDING" || asset.status === "PROCESSING") ? 0.5 : 1,
                      cursor: (asset.status === "PENDING" || asset.status === "PROCESSING") ? "not-allowed" : "pointer"
                    }}
                  >
                    <Play size={16} />
                    Open Editor
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
