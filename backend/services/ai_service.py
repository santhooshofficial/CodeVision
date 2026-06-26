"""
CodeVision AI — AI Service
Wraps OpenAI / Gemini API calls for all AI-powered features
"""

import os
import json

try:
    import openai
    openai.api_key = os.getenv("OPENAI_API_KEY", "")
    USE_OPENAI = bool(openai.api_key)
except ImportError:
    USE_OPENAI = False

try:
    import google.generativeai as genai
    genai.configure(api_key=os.getenv("GEMINI_API_KEY", ""))
    USE_GEMINI = bool(os.getenv("GEMINI_API_KEY"))
except ImportError:
    USE_GEMINI = False


def _call_ai(prompt: str, max_tokens: int = 1024) -> str:
    """Call OpenAI or Gemini based on available keys."""
    if USE_OPENAI:
        try:
            client = openai.OpenAI()
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=max_tokens,
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"OpenAI error: {str(e)}"

    if USE_GEMINI:
        try:
            model = genai.GenerativeModel("gemini-pro")
            response = model.generate_content(prompt)
            return response.text
        except Exception as e:
            return f"Gemini error: {str(e)}"

    return "⚠️ No AI API key configured. Add OPENAI_API_KEY or GEMINI_API_KEY to .env"


def explain_code(code: str, language: str, level: str) -> str:
    level_instructions = {
        "beginner": "Explain this code in very simple English as if talking to a 10-year-old. Avoid jargon.",
        "intermediate": "Explain this code with programming concepts, describe what each section does.",
        "expert": "Provide a technical deep-dive: algorithms used, time/space complexity, edge cases, patterns.",
    }
    instruction = level_instructions.get(level, level_instructions["beginner"])
    prompt = f"{instruction}\n\nLanguage: {language}\n\n```{language}\n{code}\n```"
    return _call_ai(prompt)


def detect_bugs(code: str, language: str) -> dict:
    prompt = f"""Analyze this {language} code for bugs. Return a JSON object with:
{{
  "bugs": [
    {{"type": "syntax|runtime|logic", "line": N, "description": "...", "fix": "..."}}
  ],
  "has_bugs": true|false
}}
Only return JSON, no markdown.

Code:
```{language}
{code}
```"""
    raw = _call_ai(prompt)
    try:
        raw = raw.replace("```json", "").replace("```", "").strip()
        return json.loads(raw)
    except Exception:
        return {"bugs": [], "has_bugs": False, "raw": raw}


def suggest_optimizations(code: str, language: str) -> list:
    prompt = f"""Suggest optimizations for this {language} code. Return JSON array:
[
  {{"title": "...", "description": "...", "improved_code": "..."}}
]
Only return JSON array.

Code:
```{language}
{code}
```"""
    raw = _call_ai(prompt)
    try:
        raw = raw.replace("```json", "").replace("```", "").strip()
        return json.loads(raw)
    except Exception:
        return [{"title": "Analysis", "description": raw, "improved_code": ""}]


def analyze_code_complexity(code: str, language: str) -> dict:
    prompt = f"""Analyze the time and space complexity of this {language} code.
Return JSON:
{{
  "time_complexity": "O(...)",
  "space_complexity": "O(...)",
  "time_explanation": "...",
  "space_explanation": "...",
  "dominant_operations": ["loop at line X", ...]
}}
Only return JSON.

Code:
```{language}
{code}
```"""
    raw = _call_ai(prompt)
    try:
        raw = raw.replace("```json", "").replace("```", "").strip()
        return json.loads(raw)
    except Exception:
        return {
            "time_complexity": "O(n)",
            "space_complexity": "O(1)",
            "time_explanation": raw,
            "space_explanation": "",
            "dominant_operations": [],
        }


def generate_quiz(code: str, language: str, count: int = 5) -> list:
    prompt = f"""Generate {count} MCQ questions about this {language} code.
Return JSON array:
[
  {{
    "question": "...",
    "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
    "answer": "A",
    "explanation": "..."
  }}
]
Only return JSON array.

Code:
```{language}
{code}
```"""
    raw = _call_ai(prompt, max_tokens=2000)
    try:
        raw = raw.replace("```json", "").replace("```", "").strip()
        return json.loads(raw)
    except Exception:
        return []


def generate_interview_questions(code: str, language: str) -> list:
    prompt = f"""Generate 10 technical interview questions related to this {language} code and its concepts.
Return JSON array:
[
  {{
    "question": "...",
    "difficulty": "easy|medium|hard",
    "answer": "..."
  }}
]
Only return JSON array.

Code:
```{language}
{code}
```"""
    raw = _call_ai(prompt, max_tokens=2000)
    try:
        raw = raw.replace("```json", "").replace("```", "").strip()
        return json.loads(raw)
    except Exception:
        return []
