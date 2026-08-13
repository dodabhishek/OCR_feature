import React, { useState, useEffect, useRef } from "react";
import { ArrowLeft, Save, Plus, Trash2, ZoomIn, ZoomOut, Check, Search, Tag } from "lucide-react";
import { assetAPI } from "../utils/api";
import { API_BASE_URL } from "../constants";

export default function AnnotationWorkspace({ assetId, project, onBack }) {
  const [asset, setAsset] = useState(null);
  const [annotations, setAnnotations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Zoom & Image Dimensions
  const [zoom, setZoom] = useState(1);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0, naturalWidth: 1, naturalHeight: 1 });
  const imageRef = useRef(null);
  const containerRef = useRef(null);

  // Dragging/creating boxes state
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState({ x: 0, y: 0 });
  const [currentDraw, setCurrentDraw] = useState(null);

  useEffect(() => {
    const fetchAsset = async () => {
      setLoading(true);
      try {
        const data = await assetAPI.get(assetId);
        setAsset(data);
        setAnnotations(data.annotations || []);
      } catch (err) {
        console.error(err);
        setError("Failed to load asset details.");
      } finally {
        setLoading(false);
      }
    };
    fetchAsset();
  }, [assetId]);

  const handleImageLoad = (e) => {
    const { width, height, naturalWidth, naturalHeight } = e.target;
    setImageSize({ width, height, naturalWidth, naturalHeight });
  };

  // Recalculate dimensions on window resize or zoom change
  useEffect(() => {
    if (!imageRef.current) return;
    const updateDimensions = () => {
      setImageSize((prev) => ({
        ...prev,
        width: imageRef.current.clientWidth,
        height: imageRef.current.clientHeight,
      }));
    };
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, [zoom, loading]);

  const scaleX = imageSize.width / imageSize.naturalWidth;
  const scaleY = imageSize.height / imageSize.naturalHeight;

  const handleSave = async () => {
    setSaving(true);
    setSuccess(false);
    setError("");
    try {
      await assetAPI.updateAnnotations(assetId, annotations);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      setError("Failed to save annotations.");
    } finally {
      setSaving(false);
    }
  };

  const handleTextChange = (id, newText) => {
    setAnnotations((prev) =>
      prev.map((ann) => (ann.id === id ? { ...ann, ocrText: newText } : ann))
    );
  };

  const handleLabelChange = (id, newLabel) => {
    setAnnotations((prev) =>
      prev.map((ann) => (ann.id === id ? { ...ann, label: newLabel } : ann))
    );
  };

  const handleDelete = (id) => {
    setAnnotations((prev) => prev.filter((ann) => ann.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleAddAnnotation = () => {
    const newId = `ann_user_${Date.now()}`;
    const newAnn = {
      id: newId,
      label: "TextLine",
      type: "bbox",
      coordinates: {
        x: imageSize.naturalWidth * 0.1,
        y: imageSize.naturalHeight * 0.1,
        width: imageSize.naturalWidth * 0.3,
        height: imageSize.naturalHeight * 0.08,
      },
      ocrText: "New Text Line",
      confidence: 1.0,
    };
    setAnnotations((prev) => [...prev, newAnn]);
    setSelectedId(newId);
  };

  // Draw Box handlers
  const handleMouseDown = (e) => {
    if (e.target !== imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scaleX;
    const y = (e.clientY - rect.top) / scaleY;

    setIsDrawing(true);
    setDrawStart({ x, y });
    setCurrentDraw({ x, y, width: 0, height: 0 });
  };

  const handleMouseMove = (e) => {
    if (!isDrawing || !currentDraw) return;
    const rect = imageRef.current.getBoundingClientRect();
    const currentX = (e.clientX - rect.left) / scaleX;
    const currentY = (e.clientY - rect.top) / scaleY;

    const x = Math.min(drawStart.x, currentX);
    const y = Math.min(drawStart.y, currentY);
    const width = Math.abs(drawStart.x - currentX);
    const height = Math.abs(drawStart.y - currentY);

    setCurrentDraw({ x, y, width, height });
  };

  const handleMouseUp = () => {
    if (!isDrawing || !currentDraw) return;
    setIsDrawing(false);

    // Only add if box is of meaningful size
    if (currentDraw.width > 5 && currentDraw.height > 5) {
      const newId = `ann_user_${Date.now()}`;
      const newAnn = {
        id: newId,
        label: "TextLine",
        type: "bbox",
        coordinates: {
          x: Math.round(currentDraw.x),
          y: Math.round(currentDraw.y),
          width: Math.round(currentDraw.width),
          height: Math.round(currentDraw.height),
        },
        ocrText: "",
        confidence: 1.0,
      };
      setAnnotations((prev) => [...prev, newAnn]);
      setSelectedId(newId);
    }
    setCurrentDraw(null);
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "80vh" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ display: "inline-block", width: "50px", height: "50px", border: "3px solid rgba(56, 189, 248, 0.3)", borderRadius: "50%", borderTopColor: "#38bdf8", animation: "spin 1s linear infinite" }}></div>
          <p style={{ marginTop: "16px", color: "#94a3b8" }}>Loading Document Editor...</p>
        </div>
      </div>
    );
  }

  const selectedAnnotation = annotations.find((ann) => ann.id === selectedId);

  // Search filter
  const filteredAnnotations = annotations.filter((ann) =>
    ann.ocrText.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ display: "flex", height: "calc(100vh - 60px)", flexDirection: "column" }}>
      
      {/* Top Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 24px", borderBottom: "1px solid var(--border-glow)", background: "rgba(6, 13, 32, 0.8)", backdropFilter: "blur(8px)", zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <button onClick={onBack} className="btn-secondary" style={{ padding: "6px 12px" }}>
            <ArrowLeft size={16} />
            Back
          </button>
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: "600", color: "#f8fafc" }}>
              {asset?.originalName}
            </h3>
            <span style={{ fontSize: "12px", color: "#94a3b8" }}>
              OCR Confidence: {((annotations.reduce((acc, curr) => acc + (curr.confidence || 0), 0) / (annotations.length || 1)) * 100).toFixed(0)}%
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))} className="btn-secondary" style={{ padding: "6px 10px" }} title="Zoom Out">
            <ZoomOut size={16} />
          </button>
          <span style={{ fontSize: "14px", color: "#94a3b8", minWidth: "40px", textAlign: "center" }}>
            {Math.round(zoom * 100)}%
          </span>
          <button onClick={() => setZoom((z) => Math.min(2, z + 0.1))} className="btn-secondary" style={{ padding: "6px 10px" }} title="Zoom In">
            <ZoomIn size={16} />
          </button>

          <button onClick={handleAddAnnotation} className="btn-secondary" style={{ padding: "6px 12px", gap: "6px" }}>
            <Plus size={16} />
            Add Box
          </button>

          <button onClick={handleSave} disabled={saving} className="btn-primary" style={{ padding: "6px 16px", gap: "6px" }}>
            {success ? <Check size={16} /> : <Save size={16} />}
            {saving ? "Saving..." : success ? "Saved!" : "Save Changes"}
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: "rgba(248, 113, 113, 0.1)", color: "#f87171", padding: "10px 24px", fontSize: "14px", borderBottom: "1px solid rgba(248, 113, 113, 0.2)" }}>
          {error}
        </div>
      )}

      {/* Main Workspace Area */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        
        {/* Canvas / Image Display */}
        <div 
          ref={containerRef}
          style={{ 
            flex: 1, 
            overflow: "auto", 
            padding: "40px", 
            display: "flex", 
            justifyContent: "center", 
            alignItems: "flex-start",
            background: "#030712"
          }}
        >
          <div 
            style={{ 
              position: "relative", 
              transform: `scale(${zoom})`, 
              transformOrigin: "top center",
              transition: "transform 0.1s ease",
              cursor: isDrawing ? "crosshair" : "default",
              userSelect: "none"
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
          >
            <img 
              ref={imageRef}
              src={`${API_BASE_URL}/uploads/${asset?.image}`} 
              alt={asset?.originalName} 
              onLoad={handleImageLoad}
              style={{ display: "block", maxWidth: "800px", height: "auto", pointerEvents: "auto" }}
              draggable="false"
            />

            {/* Existing Annotations Overlays */}
            {annotations.map((ann) => {
              const { x, y, width, height } = ann.coordinates;
              const isSelected = ann.id === selectedId;
              const matchesSearch = searchQuery && ann.ocrText.toLowerCase().includes(searchQuery.toLowerCase());
              const isMapped = ann.label !== "TextLine";
              
              return (
                <div
                  key={ann.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(ann.id);
                  }}
                  style={{
                    position: "absolute",
                    left: `${x * scaleX}px`,
                    top: `${y * scaleY}px`,
                    width: `${width * scaleX}px`,
                    height: `${height * scaleY}px`,
                    border: isSelected 
                      ? "2px solid #38bdf8" 
                      : matchesSearch 
                        ? "2px solid #fbbf24" 
                        : isMapped 
                          ? "1.5px solid #a855f7" 
                          : "1px solid rgba(56, 189, 248, 0.5)",
                    background: isSelected 
                      ? "rgba(56, 189, 248, 0.15)" 
                      : matchesSearch 
                        ? "rgba(251, 191, 36, 0.2)" 
                        : isMapped
                          ? "rgba(168, 85, 247, 0.1)"
                          : "rgba(56, 189, 248, 0.05)",
                    boxShadow: isSelected 
                      ? "0 0 8px rgba(56, 189, 248, 0.5)" 
                      : matchesSearch 
                        ? "0 0 8px rgba(251, 191, 36, 0.6)" 
                        : "none",
                    cursor: "pointer",
                    transition: "border-color 0.1s, background-color 0.1s",
                  }}
                  title={isMapped ? `[${ann.label}] ${ann.ocrText}` : ann.ocrText}
                />
              );
            })}

            {/* Currently Drawing Box Overlay */}
            {currentDraw && (
              <div
                style={{
                  position: "absolute",
                  left: `${currentDraw.x * scaleX}px`,
                  top: `${currentDraw.y * scaleY}px`,
                  width: `${currentDraw.width * scaleX}px`,
                  height: `${currentDraw.height * scaleY}px`,
                  border: "2px dashed #38bdf8",
                  background: "rgba(56, 189, 248, 0.1)",
                  pointerEvents: "none",
                }}
              />
            )}
          </div>
        </div>

        {/* Sidebar Controls */}
        <div 
          style={{ 
            width: "350px", 
            borderLeft: "1px solid var(--border-glow)", 
            background: "rgba(6, 13, 32, 0.95)", 
            display: "flex", 
            flexDirection: "column",
            overflow: "hidden"
          }}
        >
          {/* Active Bounding Box Detail Form */}
          <div style={{ padding: "20px", borderBottom: "1px solid var(--border-glow)" }}>
            <h4 style={{ fontSize: "16px", fontWeight: "600", color: "#f8fafc", marginBottom: "12px" }}>
              Active Bounding Box
            </h4>
            
            {selectedAnnotation ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                
                {/* Key-Value Schema Field Mapping Dropdown */}
                {project?.schemaKeys && project.schemaKeys.length > 0 && (
                  <div>
                    <label style={{ fontSize: "12px", color: "#94a3b8", display: "flex", alignItems: "center", gap: "6px", marginBottom: "6px" }}>
                      <Tag size={13} color="#38bdf8" />
                      Map to Schema Key
                    </label>
                    <select
                      value={selectedAnnotation.label}
                      onChange={(e) => handleLabelChange(selectedAnnotation.id, e.target.value)}
                      className="glass-input"
                      style={{ 
                        width: "100%", 
                        background: "#060d20", 
                        border: "1px solid var(--border-glow)", 
                        color: "#f8fafc", 
                        padding: "8px", 
                        borderRadius: "8px",
                        fontSize: "14px",
                        cursor: "pointer"
                      }}
                    >
                      <option value="TextLine">None (Generic Text Line)</option>
                      {project.schemaKeys.map((k) => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Annotation Textarea */}
                <div>
                  <label style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "6px" }}>Recognized Text</label>
                  <textarea
                    value={selectedAnnotation.ocrText}
                    onChange={(e) => handleTextChange(selectedAnnotation.id, e.target.value)}
                    className="glass-input"
                    style={{ width: "100%", height: "80px", resize: "none", fontSize: "14px" }}
                  />
                </div>
                
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                    Confidence: {(selectedAnnotation.confidence * 100).toFixed(0)}%
                  </span>
                  
                  <button 
                    onClick={() => handleDelete(selectedAnnotation.id)}
                    style={{ 
                      background: "rgba(248, 113, 113, 0.1)", 
                      color: "#f87171", 
                      border: "none", 
                      padding: "6px 12px", 
                      borderRadius: "6px",
                      fontSize: "12px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px"
                    }}
                  >
                    <Trash2 size={12} />
                    Delete Box
                  </button>
                </div>
              </div>
            ) : (
              <p style={{ color: "#94a3b8", fontSize: "14px", fontStyle: "italic", textAlign: "center", padding: "20px 0" }}>
                Select a bounding box on the image or list below to edit. Click and drag on the image to create a new box.
              </p>
            )}
          </div>

          {/* Interactive Text Search Input */}
          <div style={{ padding: "12px", borderBottom: "1px solid var(--border-glow)" }}>
            <div style={{ position: "relative" }}>
              <Search size={16} color="#94a3b8" style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }} />
              <input
                type="text"
                className="glass-input"
                placeholder="Search extracted text..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: "100%", paddingLeft: "36px", fontSize: "13px" }}
              />
            </div>
          </div>

          {/* List of all annotations */}
          <div style={{ flex: 1, overflowY: "auto", padding: "12px" }}>
            <h5 style={{ fontSize: "12px", fontWeight: "600", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em", padding: "8px", marginBottom: "8px" }}>
              Segments ({filteredAnnotations.length})
            </h5>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {filteredAnnotations.map((ann) => {
                const isMapped = ann.label !== "TextLine";
                return (
                  <div
                    key={ann.id}
                    onClick={() => setSelectedId(ann.id)}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "6px",
                      background: ann.id === selectedId 
                        ? "rgba(56, 189, 248, 0.1)" 
                        : isMapped 
                          ? "rgba(168, 85, 247, 0.05)" 
                          : "rgba(255, 255, 255, 0.02)",
                      border: ann.id === selectedId 
                        ? "1px solid rgba(56, 189, 248, 0.3)" 
                        : isMapped 
                          ? "1px solid rgba(168, 85, 247, 0.2)"
                          : "1px solid transparent",
                      cursor: "pointer",
                      transition: "background 0.2s",
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ 
                        fontSize: "14px", 
                        color: ann.id === selectedId ? "#f8fafc" : "#cbd5e1",
                        textOverflow: "ellipsis", 
                        overflow: "hidden", 
                        whiteSpace: "nowrap",
                        maxWidth: "220px",
                        fontWeight: isMapped ? "500" : "normal"
                      }}>
                        {ann.ocrText || <span style={{ color: "#ef4444", fontStyle: "italic" }}>[Empty Text]</span>}
                      </span>
                      
                      <span style={{ fontSize: "10px", color: "#64748b" }}>
                        {(ann.confidence * 100).toFixed(0)}%
                      </span>
                    </div>

                    {isMapped && (
                      <span style={{ 
                        fontSize: "10px", 
                        color: "#c084fc", 
                        background: "rgba(168, 85, 247, 0.1)", 
                        padding: "1px 6px", 
                        borderRadius: "4px",
                        alignSelf: "flex-start" 
                      }}>
                        Schema Key: {ann.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
