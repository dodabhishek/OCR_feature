import os
import uuid
import fitz  # PyMuPDF for PDF page extraction
from flask import Blueprint, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
from database import get_db
from constants import STATUS_PENDING, UPLOAD_DIR, ALLOWED_EXTENSIONS
from bson import ObjectId
from datetime import datetime

ocr_bp = Blueprint("ocr", __name__)

def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

# Serve uploaded assets directly
@ocr_bp.route("/uploads/<path:filename>", methods=["GET"])
def serve_upload(filename):
    return send_from_directory(UPLOAD_DIR, filename)

# Projects list/create
@ocr_bp.route("/projects", methods=["GET", "POST"])
def manage_projects():
    db = get_db()
    if db is None:
        return jsonify({"error": "Database connection unavailable"}), 500

    if request.method == "POST":
        data = request.json or {}
        name = data.get("name")
        schema_keys = data.get("schemaKeys", [])
        if not name:
            return jsonify({"error": "Project name is required"}), 400

        project_id = str(uuid.uuid4())
        project_doc = {
            "id": project_id,
            "name": name,
            "schemaKeys": schema_keys,
            "createdAt": datetime.utcnow().isoformat() + "Z"
        }
        db.projects.insert_one(project_doc)
        project_doc["_id"] = str(project_doc["_id"])
        return jsonify(project_doc), 201

    # GET method
    projects = list(db.projects.find({}))
    for p in projects:
        p["_id"] = str(p["_id"])
        if "id" not in p and "projectId" in p:
            p["id"] = p["projectId"]
    return jsonify(projects)

# Upload assets to a project
@ocr_bp.route("/projects/<project_id>/upload", methods=["POST"])
def upload_asset(project_id):
    db = get_db()
    if db is None:
        return jsonify({"error": "Database connection unavailable"}), 500

    # Verify project exists
    project = db.projects.find_one({"$or": [{"id": project_id}, {"projectId": project_id}]})
    if not project:
        return jsonify({"error": "Project not found"}), 404

    if "file" not in request.files:
        return jsonify({"error": "No file part in request"}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No file selected"}), 400

    if file and allowed_file(file.filename):
        original_name = file.filename
        ext = original_name.rsplit(".", 1)[1].lower()
        engine = request.form.get("engine", "easyocr-v1.7")
        
        os.makedirs(UPLOAD_DIR, exist_ok=True)

        if ext == "pdf":
            # Save PDF temporarily
            temp_pdf_name = f"temp-{int(datetime.utcnow().timestamp())}-{uuid.uuid4().hex[:8]}.pdf"
            temp_pdf_path = os.path.join(UPLOAD_DIR, temp_pdf_name)
            file.save(temp_pdf_path)

            try:
                # Open PDF and process each page
                doc = fitz.open(temp_pdf_path)
                first_page_doc = None
                
                for page_num in range(len(doc)):
                    page = doc[page_num]
                    # Render page as PNG image
                    pix = page.get_pixmap(dpi=150)
                    page_filename = f"asset-{int(datetime.utcnow().timestamp())}-{uuid.uuid4().hex[:8]}-page-{page_num + 1}.png"
                    page_path = os.path.join(UPLOAD_DIR, page_filename)
                    pix.save(page_path)

                    asset_id = f"asset_{uuid.uuid4().hex[:10]}"
                    asset_doc = {
                        "id": asset_id,
                        "projectId": project_id,
                        "image": page_filename,
                        "originalName": f"{original_name} (Page {page_num + 1} of {len(doc)})",
                        "status": STATUS_PENDING,
                        "annotations": [],
                        "labels": ["TextLine"],
                        "ocr": {
                            "status": STATUS_PENDING,
                            "engine": engine,
                            "processedAt": None,
                            "fullText": "",
                            "words": []
                        },
                        "createdAt": datetime.utcnow().isoformat() + "Z"
                    }

                    db.assets.insert_one(asset_doc)
                    asset_doc["_id"] = str(asset_doc["_id"])
                    
                    if page_num == 0:
                        first_page_doc = asset_doc
                
                # Cleanup the original PDF file
                try:
                    os.remove(temp_pdf_path)
                except Exception as e:
                    print(f"Failed to delete temp PDF: {e}")

                if first_page_doc:
                    return jsonify(first_page_doc), 201
                else:
                    return jsonify({"error": "Failed to parse PDF pages"}), 400

            except Exception as e:
                # Cleanup temp file on failure
                if os.path.exists(temp_pdf_path):
                    try:
                        os.remove(temp_pdf_path)
                    except:
                        pass
                print(f"Error processing PDF: {e}")
                return jsonify({"error": f"Failed to process PDF: {str(e)}"}), 500
        else:
            # Handle normal images
            unique_name = f"asset-{int(datetime.utcnow().timestamp())}-{uuid.uuid4().hex[:8]}.{ext}"
            file.save(os.path.join(UPLOAD_DIR, unique_name))

            asset_id = f"asset_{uuid.uuid4().hex[:10]}"
            asset_doc = {
                "id": asset_id,
                "projectId": project_id,
                "image": unique_name,
                "originalName": original_name,
                "status": STATUS_PENDING,
                "annotations": [],
                "labels": ["TextLine"],
                "ocr": {
                    "status": STATUS_PENDING,
                    "engine": engine,
                    "processedAt": None,
                    "fullText": "",
                    "words": []
                },
                "createdAt": datetime.utcnow().isoformat() + "Z"
            }

            db.assets.insert_one(asset_doc)
            asset_doc["_id"] = str(asset_doc["_id"])
            return jsonify(asset_doc), 201

    return jsonify({"error": "Unsupported file format"}), 400

# Get assets list for a project
@ocr_bp.route("/projects/<project_id>/assets", methods=["GET"])
def get_assets(project_id):
    db = get_db()
    if db is None:
        return jsonify({"error": "Database connection unavailable"}), 500

    assets = list(db.assets.find({"projectId": project_id}))
    for a in assets:
        a["_id"] = str(a["_id"])
    return jsonify(assets)

# Retrieve details of a specific asset
@ocr_bp.route("/assets/<asset_id>", methods=["GET"])
def get_asset(asset_id):
    db = get_db()
    if db is None:
        return jsonify({"error": "Database connection unavailable"}), 500

    asset = db.assets.find_one({"id": asset_id})
    if not asset:
        return jsonify({"error": "Asset not found"}), 404

    asset["_id"] = str(asset["_id"])
    return jsonify(asset)

# Update/Refine annotations (Human-in-the-loop)
@ocr_bp.route("/assets/<asset_id>/annotations", methods=["POST"])
def update_annotations(asset_id):
    db = get_db()
    if db is None:
        return jsonify({"error": "Database connection unavailable"}), 500

    data = request.json or {}
    annotations = data.get("annotations")
    if annotations is None:
        return jsonify({"error": "Annotations data is required"}), 400

    # Ensure format and ids are clean
    db.assets.update_one(
        {"id": asset_id},
        {"$set": {"annotations": annotations}}
    )
    return jsonify({"status": "success", "message": "Annotations updated successfully"})

# Export project data
@ocr_bp.route("/projects/<project_id>/export", methods=["GET"])
def export_project_data(project_id):
    db = get_db()
    if db is None:
        return jsonify({"error": "Database connection unavailable"}), 500
    
    project = db.projects.find_one({"$or": [{"id": project_id}, {"projectId": project_id}]})
    if not project:
        return jsonify({"error": "Project not found"}), 404
        
    assets = list(db.assets.find({"projectId": project_id}))
    for a in assets:
        a["_id"] = str(a["_id"])
        
    export_payload = {
        "projectId": project.get("id") or project.get("projectId"),
        "projectName": project.get("name"),
        "schemaKeys": project.get("schemaKeys", []),
        "exportedAt": datetime.utcnow().isoformat() + "Z",
        "assets": assets
    }
    return jsonify(export_payload)

