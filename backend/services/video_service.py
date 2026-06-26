"""
CodeVision AI — Video Generation Service
Creates MP4 execution walkthrough videos using MoviePy + FFmpeg
"""

import os
import uuid

try:
    from moviepy.editor import (
        TextClip, ColorClip, CompositeVideoClip, concatenate_videoclips
    )
    HAS_MOVIEPY = True
except ImportError:
    HAS_MOVIEPY = False


def generate_execution_video(
    code: str,
    language: str,
    steps: list,
    variables: list,
    output_dir: str,
) -> tuple:
    """
    Generate an MP4 walkthrough video.
    Returns (filepath, duration_seconds).
    """
    filename = f"video_{uuid.uuid4().hex[:8]}.mp4"
    filepath = os.path.join(output_dir, filename)

    if not HAS_MOVIEPY or not steps:
        # Create placeholder file
        _create_placeholder_video(filepath, code, language)
        return filepath, 5.0

    clips = []
    lines = code.split("\n")
    fps = 24
    frame_duration = 2  # seconds per step

    for step in steps[:30]:  # Max 30 steps
        line_num = step.get("line", 1) - 1
        current_line = lines[line_num] if 0 <= line_num < len(lines) else ""
        variables_text = str(step.get("variables", {}))[:100]

        bg = ColorClip(size=(1280, 720), color=(30, 30, 46), duration=frame_duration)
        txt = TextClip(
            f"Line {step['line']}: {current_line[:60]}\n\nVariables: {variables_text}",
            fontsize=28,
            color="white",
            size=(1100, None),
            method="caption",
        ).set_position(("center", "center")).set_duration(frame_duration)

        clip = CompositeVideoClip([bg, txt])
        clips.append(clip)

    if clips:
        final = concatenate_videoclips(clips)
        final.write_videofile(filepath, fps=fps, logger=None)
        duration = final.duration
        return filepath, duration

    _create_placeholder_video(filepath, code, language)
    return filepath, 5.0


def _create_placeholder_video(filepath: str, code: str, language: str):
    """Create a placeholder .mp4 stub when MoviePy is unavailable."""
    # Write empty file as placeholder
    with open(filepath, "wb") as f:
        f.write(b"")
