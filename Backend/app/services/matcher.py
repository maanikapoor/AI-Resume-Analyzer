import json
import ollama
import re


def compute_ats_breakdown(raw_score: int) -> dict:
    """
    Splits the ATS score into three weighted components.
    Weights: Skills Match 60%, Experience Relevance 25%, Keyword Density 15%.
    """
    skills_match = round(raw_score * 0.60)
    experience = round(raw_score * 0.25)
    keywords = raw_score - skills_match - experience
    return {
        "skills_match": skills_match,
        "experience": experience,
        "keywords": keywords
    }


def _fallback_score(resume_skills: list) -> int:
    """Heuristic ATS score when the LLM call fails, based on skill count."""
    count = len(resume_skills)
    if count >= 12: return 78
    if count >= 8:  return 68
    if count >= 5:  return 55
    if count >= 3:  return 42
    return 30


def get_recommendations_and_score(resume_skills: list, resume_text: str) -> tuple:
    """
    Calls Ollama to generate job recommendations with match reasoning and skill gaps.
    Uses {"jobs": [...]} wrapper so format='json' produces a reliable object — not a bare array.
    """
    if not resume_skills and not resume_text.strip():
        return [], 0

    candidate_skills_str = ", ".join(resume_skills) if resume_skills else "Not specified"
    candidate_context = resume_text[:600]

    prompt = f"""
    Act as an expert Career Advisor. Analyze the candidate's profile and generate 3 job recommendations.

    For each job provide:
    - role: specific Job Title
    - company: realistic Company or Industry type
    - match: percentage string like "85%"
    - raw_score: integer 0-100 (must match the percentage above)
    - course: ONE skill or tool they must learn to improve their chances
    - match_reasons: array of 2 short strings explaining WHY this role fits the candidate
    - missing_skills: array of 2 specific skills or tools the candidate currently lacks

    Candidate Skills: {candidate_skills_str}
    Background: {candidate_context}

    IMPORTANT: Output ONLY a JSON object with a "jobs" key. No markdown, no extra text.

    Expected format:
    {{
        "jobs": [
            {{
                "role": "Job Title",
                "company": "Company Name",
                "match": "85%",
                "raw_score": 85,
                "course": "Skill to learn",
                "match_reasons": ["Reason 1", "Reason 2"],
                "missing_skills": ["Skill A", "Skill B"]
            }}
        ]
    }}
    """

    try:
        response = ollama.chat(
            model='llama3.2:1b',
            messages=[{'role': 'user', 'content': prompt}],
            format='json'
        )

        result_text = response['message']['content']

        # Extract outermost JSON object (handles any extra text the model sneaks in)
        match = re.search(r'\{.*\}', result_text, re.DOTALL)
        if match:
            result_text = match.group(0)

        data = json.loads(result_text)

        # Support both {"jobs": [...]} and a bare single-object fallback
        if isinstance(data, dict) and "jobs" in data:
            scored_jobs = data["jobs"]
        elif isinstance(data, dict):
            # Model returned a single job object — wrap it
            scored_jobs = [data]
        elif isinstance(data, list):
            scored_jobs = data
        else:
            scored_jobs = []

        if not isinstance(scored_jobs, list) or len(scored_jobs) == 0:
            return [], _fallback_score(resume_skills)

        for job in scored_jobs:
            # Ensure raw_score is always an integer
            if "raw_score" not in job or not isinstance(job["raw_score"], (int, float)):
                try:
                    job["raw_score"] = int(str(job.get("match", "50")).replace("%", ""))
                except (ValueError, TypeError):
                    job["raw_score"] = 50

            job["raw_score"] = int(job["raw_score"])

            if "match" not in job:
                job["match"] = f"{job['raw_score']}%"

            if "course" not in job:
                job["course"] = "Continue building current skills."

            if not isinstance(job.get("match_reasons"), list):
                job["match_reasons"] = [
                    f"Your skills align with {job.get('role', 'this role')}",
                    "Profile matches industry requirements"
                ]

            if not isinstance(job.get("missing_skills"), list):
                job["missing_skills"] = []

        scored_jobs.sort(key=lambda x: int(x.get("raw_score", 0)), reverse=True)

        best_ats_score = scored_jobs[0]["raw_score"] if scored_jobs else _fallback_score(resume_skills)

        # If the model returned 0 for everyone, use the heuristic
        if best_ats_score == 0:
            best_ats_score = _fallback_score(resume_skills)

        return scored_jobs, best_ats_score

    except Exception as e:
        print(f"LLM recommendation error: {e}")
        return [], _fallback_score(resume_skills)
