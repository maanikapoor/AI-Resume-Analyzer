from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import analyzer

app = FastAPI(title="AI Resume Analyzer API")

# Allow React frontend to communicate with Python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Attach our API routes
app.include_router(analyzer.router, prefix="/api")

@app.get("/")
def read_root():
    return {"message": "AI Backend is running!"}