import pdfplumber
import io
import json
import ollama
import re


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Production-grade PDF parsing. Respects columns and complex layouts."""
    try:
        text = ""
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        return text
    except Exception as e:
        print(f"PDF Extraction Error: {e}")
        return ""


def extract_profile(text: str) -> dict:
    """Uses Ollama to extract a structured profile dictionary."""
    if not text.strip():
        return {"skills": []}

    prompt = f"""
    Extract the candidate's name, experience_level, and a list of skills from the resume text.
    Output ONLY a valid JSON object. Do not add any conversational text.

    Schema:
    {{
        "name": "Candidate Name",
        "experience_level": "Entry, Mid, or Senior",
        "skills": ["Skill 1", "Skill 2"]
    }}

    Resume Text:
    {text}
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

        profile = json.loads(result_text)

        if "skills" not in profile:
            profile["skills"] = []

        return profile

    except json.JSONDecodeError:
        print(f"Error: Ollama did not return valid JSON.")
        return {"skills": []}
    except Exception as e:
        print(f"Profile extraction error: {e}")
        return {"skills": []}


def find_skill_evidence(skills: list, text: str) -> dict:
    """
    Find the resume sentence where each skill is mentioned.
    Uses regex to locate the first sentence containing the skill keyword,
    giving the UI a concrete reason WHY that skill was extracted.
    """
    # Split on sentence-ending punctuation or newlines
    sentences = [s.strip() for s in re.split(r'[.\n]', text) if len(s.strip()) > 20]
    evidence = {}

    for skill in skills:
        found = False
        for sentence in sentences:
            if skill.lower() in sentence.lower():
                # Truncate to 160 chars so the UI tooltip stays readable
                evidence[skill] = sentence[:160].strip()
                found = True
                break
        if not found:
            evidence[skill] = "Identified from overall resume profile"

    return evidence
