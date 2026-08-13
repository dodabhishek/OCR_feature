# Annotation Studio - OCR Annotation Platform

Annotation Studio is a premium web application for uploading document images and multi-page PDFs, automatically running OCR text extraction, and refining text bounding boxes with metadata schema keys.

---

## Architecture Overview

1. **Flask Backend**:
   - Asynchronous background worker using EasyOCR for text extraction.
   - Page splitter for PDF files utilizing PyMuPDF (`pymupdf`).
   - MongoDB database connection layer.
2. **React + Vite Frontend**:
   - Modern glassmorphism UI styled with vanilla CSS.
   - Interactive drawing canvas supporting click-and-drag bounding box creation.
   - Highlighting search indicator and schema classification tags.
   - One-click structured JSON data exporting.

---

## Getting Started

### Prerequisites
- **MongoDB**: Ensure MongoDB is installed and running on your local machine (`mongodb://localhost:27017`).

### 1. Setup Backend
Navigate to the root directory and configure the Python environment:
```bash
# 1. Activate the Python virtual environment
source .venv/bin/activate

# 2. Start the Flask application server
python backend/app.py
```
*The backend API will start running on `http://localhost:5001/api`.*

### 2. Setup Frontend
Navigate to the `frontend` directory in a new terminal window:
```bash
# 1. Enter the frontend directory
cd frontend

# 2. Install dependencies
npm install

# 3. Launch Vite development server
npm run dev
```
*The React application will launch at `http://localhost:5173`.*

---

## Features

- **Multi-page PDF Parsing**: Splits PDFs page-by-page into high-resolution PNGs so they process concurrently in the scheduler.
- **Interactive Search**: Highlight matching text lines on the visual canvas instantly.
- **Custom Schema Builder**: Define extraction metadata keys (e.g. `Total_Due`, `Invoice_Date`) and assign bounding boxes directly to them.
- **Data Export**: Export your annotations in a single, clean JSON package suitable for training ML models or importing into databases.
