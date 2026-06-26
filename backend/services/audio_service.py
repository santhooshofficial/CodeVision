"""
CodeVision AI — Voice Narration Service
Generates audio explanations using gTTS
"""

import os
import uuid


def generate_voice_narration(text: str, language: str, output_dir: str) -> str:
    """Generate an MP3 file from text using gTTS."""
    filename = f"audio_{uuid.uuid4().hex[:8]}.mp3"
    filepath = os.path.join(output_dir, filename)

    try:
        from gtts import gTTS
        tts = gTTS(text=text[:3000], lang=language if len(language) == 2 else "en")
        tts.save(filepath)
    except Exception:
        # Fallback: empty file
        with open(filepath, "wb") as f:
            f.write(b"")

    return filepath
