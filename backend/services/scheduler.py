import time
import threading
from datetime import datetime
from bson import ObjectId
from database import get_db
from constants import STATUS_PENDING, STATUS_PROCESSING, STATUS_COMPLETED, STATUS_FAILED
from services.ocr_engine import run_ocr
import os

class BackgroundOCRWorker:
    def __init__(self, interval_seconds=2):
        self.interval = interval_seconds
        self.running = False
        self.thread = None

    def start(self):
        if not self.running:
            self.running = True
            self.thread = threading.Thread(target=self._run_loop, daemon=True)
            self.thread.start()
            print("Background OCR Scheduler thread started successfully.")

    def stop(self):
        self.running = False
        if self.thread:
            self.thread.join(timeout=5)
            print("Background OCR Scheduler thread stopped.")

    def _run_loop(self):
        while self.running:
            try:
                self._process_pending_assets()
            except Exception as e:
                print(f"Error in background OCR loop: {e}")
            time.sleep(self.interval)

    def _process_pending_assets(self):
        db = get_db()
        if db is None:
            return

        # Find assets where status is PENDING or ocr.status is PENDING
        # We search both to handle clean uploads
        query = {
            "$or": [
                {"status": STATUS_PENDING},
                {"ocr.status": STATUS_PENDING}
            ]
        }
        
        pending_assets = list(db.assets.find(query).limit(5))
        
        for asset in pending_assets:
            asset_id = asset["_id"]
            
            # Set to PROCESSING state immediately
            db.assets.update_one(
                {"_id": asset_id},
                {
                    "$set": {
                        "status": STATUS_PROCESSING,
                        "ocr.status": STATUS_PROCESSING
                    }
                }
            )
            print(f"Processing asset {asset.get('id')} / original: {asset.get('originalName')}")

            # Get image path
            from constants import UPLOAD_DIR
            image_filename = asset.get("image")
            image_path = os.path.join(UPLOAD_DIR, image_filename)

            # Perform OCR
            ocr_results = run_ocr(image_path)
            
            if ocr_results:
                # Update document with results
                db.assets.update_one(
                    {"_id": asset_id},
                    {
                        "$set": {
                            "status": STATUS_COMPLETED,
                            "annotations": ocr_results["annotations"],
                            "ocr": {
                                "status": STATUS_COMPLETED,
                                "engine": "easyocr-v1.7",
                                "processedAt": datetime.utcnow().isoformat() + "Z",
                                "fullText": ocr_results["fullText"],
                                "words": ocr_results["words"]
                            }
                        }
                    }
                )
                print(f"Successfully processed OCR for asset {asset.get('id')}")
            else:
                db.assets.update_one(
                    {"_id": asset_id},
                    {
                        "$set": {
                            "status": STATUS_FAILED,
                            "ocr.status": STATUS_FAILED
                        }
                    }
                )
                print(f"Failed processing OCR for asset {asset.get('id')}")

# Global worker instance
_worker = BackgroundOCRWorker()

def start_scheduler():
    _worker.start()

def stop_scheduler():
    _worker.stop()
