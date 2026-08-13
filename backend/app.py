import os
from flask import Flask, jsonify
from flask_cors import CORS
from database import init_db
from routes.ocr_route import ocr_bp
from services.scheduler import start_scheduler, stop_scheduler
import atexit

app = Flask(__name__)
# Enable CORS for frontend integration
CORS(app)

# Register routes
app.register_blueprint(ocr_bp, url_prefix="/api")

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "healthy", "service": "ocr-backend-api"})

# Handle setup and cleanup
init_db()
start_scheduler()

# Register exit handler to gracefully terminate background OCR threads
atexit.register(stop_scheduler)

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5001))
    app.run(host="0.0.0.0", port=port, debug=True, use_reloader=False)
