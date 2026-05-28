import os
import uuid
from fastapi import APIRouter, UploadFile, File
from pydantic import BaseModel

from app.services.nlp_processor import extract_text_from_pdf, extract_profile, find_skill_evidence
from app.services.matcher import get_recommendations_and_score, compute_ats_breakdown
from app.services.generator import generate_cover_letter, generate_missing_keywords, generate_optimized_resume, generate_ats_suggestions

router = APIRouter()

UPLOAD_DIR = "uploads"
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)


class CoverLetterRequest(BaseModel):
    resume_text: str
    job_role: str
    company: str


class KeywordRequest(BaseModel):
    resume_text: str
    job_role: str


class SuggestionsRequest(BaseModel):
    resume_text: str
    target_role: str


class ReanalyzeRequest(BaseModel):
    resume_text: str


@router.post("/resume/upload")
async def upload_resume(file: UploadFile = File(...)):
    """
    Main analysis endpoint.
    Returns extracted profile, job recommendations, ATS score,
    and full explainability data (skill evidence + score breakdown + match reasons).
    """
    file_extension = os.path.splitext(file.filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)

    file_bytes = await file.read()
    with open(file_path, "wb") as buffer:
        buffer.write(file_bytes)

    resume_text = extract_text_from_pdf(file_bytes)
    profile = extract_profile(resume_text)
    skills = profile.get("skills", [])

    # Explainability layer 1: where was each skill found in the resume?
    skill_evidence = find_skill_evidence(skills, resume_text)

    recommendations, ats_score = get_recommendations_and_score(skills, resume_text)

    # Explainability layer 2: break the ATS score into weighted components
    ats_breakdown = compute_ats_breakdown(ats_score)

    return {
        "resume_id": unique_filename,
        "candidate_name": profile.get("name", "Unknown"),
        "experience_level": profile.get("experience_level", "Unknown"),
        "skills": skills,
        "skill_evidence": skill_evidence,
        "atsScore": ats_score,
        "ats_breakdown": ats_breakdown,
        "recommendations": recommendations,
        "raw_text": resume_text,
    }


@router.post("/resume/reanalyze")
async def reanalyze_resume(request: ReanalyzeRequest):
    """
    Re-runs the full analysis pipeline on already-extracted text.
    Called when the user edits the resume text in the sidebar.
    """
    resume_text = request.resume_text
    if not resume_text.strip():
        return {"error": "Empty resume text provided"}

    profile = extract_profile(resume_text)
    skills = profile.get("skills", [])
    skill_evidence = find_skill_evidence(skills, resume_text)
    recommendations, ats_score = get_recommendations_and_score(skills, resume_text)
    ats_breakdown = compute_ats_breakdown(ats_score)

    return {
        "candidate_name": profile.get("name", "Unknown"),
        "experience_level": profile.get("experience_level", "Unknown"),
        "skills": skills,
        "skill_evidence": skill_evidence,
        "atsScore": ats_score,
        "ats_breakdown": ats_breakdown,
        "recommendations": recommendations,
        "raw_text": resume_text,
    }


@router.post("/resume/cover-letter")
async def create_cover_letter(request: CoverLetterRequest):
    """Generates a tailored cover letter based on resume text and target role."""
    letter = generate_cover_letter(
        resume_text=request.resume_text,
        job_role=request.job_role,
        company=request.company
    )
    return {"cover_letter": letter}


@router.post("/resume/keywords")
async def get_missing_keywords(request: KeywordRequest):
    """Returns ATS keywords the resume is missing for the target role."""
    keywords = generate_missing_keywords(
        resume_text=request.resume_text,
        target_role=request.job_role
    )
    return {"target_role": request.job_role, "missing_keywords": keywords}


@router.post("/resume/suggestions")
async def get_ats_suggestions(request: SuggestionsRequest):
    """
    On-demand ATS improvement suggestions.
    Called when user clicks 'Improve Score' in the ATS card — not on initial upload,
    so the first analysis stays fast.
    """
    result = generate_ats_suggestions(
        resume_text=request.resume_text,
        target_role=request.target_role,
    )
    return result


@router.post("/resume/optimize")
async def optimize_resume(request: KeywordRequest):
    """Rewrites the resume optimized for ATS keyword filters."""
    optimized_text = generate_optimized_resume(
        resume_text=request.resume_text,
        target_role=request.job_role
    )
    return {"optimized_resume": optimized_text}
