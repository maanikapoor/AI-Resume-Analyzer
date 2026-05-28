import json
import ollama
import re

DEFAULT_IMPROVEMENTS = [
    "Quantify achievements with numbers — e.g. 'Reduced API latency by 35%' instead of 'Improved performance'.",
    "Add a targeted Professional Summary at the top naming the exact role you are applying for.",
    "Use strong action verbs at the start of every bullet point (Architected, Delivered, Optimised, Led).",
    "Mirror the exact job-title keywords from postings so the ATS matches them verbatim.",
]


def generate_cover_letter(resume_text: str, job_role: str, company: str) -> str:
    """Uses Ollama to draft a highly tailored cover letter in HTML format."""
    
    # We truncate the resume text to keep the prompt lightweight
    candidate_context = resume_text[:1000] 

    prompt = f"""
    Write a professional cover letter for the role of {job_role} at {company} based ONLY on this resume snippet: {candidate_context}.
    
    You MUST output the letter as raw HTML using this exact traditional structure:

    <div style="text-align:center; border-bottom:1px solid black; padding-bottom:15px; margin-bottom:25px;">
        <h1 style="margin:0; font-family:serif;">[Candidate Name from Resume]</h1>
        <p style="margin:0; font-family:serif;">[Candidate Contact Info from Resume]</p>
    </div>
    <p style="font-family:serif;">Dear Hiring Team at {company},</p>
    <p style="font-family:serif; line-height: 1.5; text-align: justify;">[Write Paragraph 1: Introduction and interest here]</p>
    <p style="font-family:serif; line-height: 1.5; text-align: justify;">[Write Paragraph 2: Relevant skills and achievements here]</p>
    <p style="font-family:serif; line-height: 1.5; text-align: justify;">[Write Paragraph 3: Closing and call to action here]</p>
    <p style="font-family:serif;">Sincerely,<br><br>[Candidate Name]</p>

    CRITICAL INSTRUCTION: Output ONLY the HTML code. Do not include markdown, backticks (```html), or conversational filler.
    """

    try:
        response = ollama.chat(
            model='llama3.2:1b',
            messages=[{'role': 'user', 'content': prompt}]
        )
        # Strip away any accidental markdown backticks the AI might try to add
        html_output = response['message']['content'].replace('```html', '').replace('```', '').strip()
        return html_output
        
    except Exception as e:
        print(f"Cover Letter Generation Error: {e}")
        return "<p>Error generating cover letter. Please try again.</p>"

def generate_optimized_resume(resume_text: str, target_role: str) -> str:
    """Rewrites the resume to perfectly match ATS keywords, outputting as HTML."""
    
    prompt = f"""
    Act as an Expert Resume Writer. Rewrite the following resume to perfectly match the role of '{target_role}', bypassing ATS filters.
    
    1. Identify missing industry keywords for this role and naturally incorporate them.
    2. Use strong, action-oriented verbs.
    3. You MUST output the new resume as clean, professional HTML. 
       - Use <h1 style="text-align:center; border-bottom: 2px solid #333; padding-bottom: 5px;"> for the Name.
       - Use <h3> for section headers (Experience, Skills, Education).
       - Use <ul> and <li> for bullet points.
       - Use standard sans-serif font styling.

    Current Resume:
    {resume_text}

    CRITICAL INSTRUCTION: Output ONLY the raw HTML code. Do not include markdown, backticks (```html), or conversational filler.
    """

    try:
        response = ollama.chat(
            model='llama3.2:1b',
            messages=[{'role': 'user', 'content': prompt}]
        )
        # Strip away accidental markdown backticks
        html_output = response['message']['content'].replace('```html', '').replace('```', '').strip()
        return html_output
        
    except Exception as e:
        print(f"ATS Optimization Error: {e}")
        return "<p>Error generating optimized resume. Please try again.</p>"
    
def generate_missing_keywords(resume_text: str, target_role: str) -> list:
    """Identifies missing ATS keywords based on industry standards for the target role."""
    
    candidate_context = resume_text[:1000]

    prompt = f"""
    Act as a strict Corporate Applicant Tracking System (ATS). 
    Compare this candidate's resume against standard industry requirements for a {target_role}.
    Identify exactly 6 crucial technical skills, tools, or industry keywords that are MISSING from the resume.

    Resume Snippet:
    {candidate_context}

    CRITICAL INSTRUCTION: Output ONLY a strict JSON object containing a list of strings. Do not include markdown or explanations.
    Expected Format:
    {{"missing_keywords": ["keyword1", "keyword2", "keyword3"]}}
    """

    try:
        response = ollama.chat(
            model='llama3.2:1b',
            messages=[{'role': 'user', 'content': prompt}],
            format='json'
        )
        
        result_text = response['message']['content']
        
        # Regex safety net for the JSON object
        match = re.search(r'\{.*\}', result_text, re.DOTALL)
        if match:
            result_text = match.group(0)
            
        data = json.loads(result_text)
        return data.get("missing_keywords", [])
        
    except Exception as e:
        print(f"Keyword Generation Error: {e}")
        return ["Industry Standard 1", "Industry Standard 2"]


def generate_ats_suggestions(resume_text: str, target_role: str) -> dict:
    """
    Returns specific, actionable suggestions to improve ATS score.
    Uses an object wrapper schema so format='json' works reliably with the 1b model.
    """
    snippet = resume_text[:900]

    prompt = f"""
    Act as a strict ATS consultant. Analyze this resume for the role '{target_role}'.
    Identify exactly what is holding back the ATS score and give direct improvement actions.

    Output ONLY a JSON object with this exact structure — no markdown, no extra text:
    {{
        "improvements": [
            "Specific action 1 — say exactly what to add or change and why it helps",
            "Specific action 2",
            "Specific action 3",
            "Specific action 4"
        ],
        "missing_keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
        "estimated_gain": 15,
        "priority_section": "Experience"
    }}

    Rules:
    - improvements: exactly 4 concrete, actionable items — never vague advice
    - missing_keywords: exactly 5 industry-standard terms absent from the resume
    - estimated_gain: integer 5–25 representing realistic ATS point improvement if applied
    - priority_section: the single resume section that needs the most work (e.g. Experience, Skills, Summary)

    Resume snippet:
    {snippet}

    Target Role: {target_role}
    """

    try:
        response = ollama.chat(
            model='llama3.2:1b',
            messages=[{'role': 'user', 'content': prompt}],
            format='json'
        )

        result_text = response['message']['content']

        match = re.search(r'\{.*\}', result_text, re.DOTALL)
        if match:
            result_text = match.group(0)

        data = json.loads(result_text)

        # Normalise every field so the frontend always gets a consistent shape
        if not isinstance(data.get('improvements'), list) or len(data['improvements']) == 0:
            data['improvements'] = DEFAULT_IMPROVEMENTS

        if not isinstance(data.get('missing_keywords'), list):
            data['missing_keywords'] = []

        if not isinstance(data.get('estimated_gain'), int):
            try:
                data['estimated_gain'] = int(data.get('estimated_gain', 10))
            except (ValueError, TypeError):
                data['estimated_gain'] = 10

        data['estimated_gain'] = max(5, min(25, data['estimated_gain']))

        if not isinstance(data.get('priority_section'), str):
            data['priority_section'] = 'Experience'

        return data

    except Exception as e:
        print(f"ATS Suggestions Error: {e}")
        return {
            "improvements": DEFAULT_IMPROVEMENTS,
            "missing_keywords": [],
            "estimated_gain": 10,
            "priority_section": "Experience",
        }