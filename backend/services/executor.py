"""
CodeVision AI — Executor
Runs code natively (no Docker required).
Handles stdin via pre-supplied input lines.
"""

import subprocess
import tempfile
import os
import sys
import re

TIMEOUT_SECONDS = 10


def execute_code_in_sandbox(code: str, language: str, stdin_input: str = "") -> dict:
    """Execute code and return stdout/stderr."""

    if language == "python":
        return _run_python(code, stdin_input)
    if language == "javascript":
        return _run_with_cmd(code, ".js", ["node"], stdin_input)
    if language == "typescript":
        return _run_with_cmd(code, ".ts", ["npx", "--yes", "ts-node"], stdin_input)
    if language == "c":
        return _run_compiled(code, ".c", "gcc", stdin_input)
    if language == "cpp":
        return _run_compiled(code, ".cpp", "g++", stdin_input)
    if language == "java":
        return _run_java(code, stdin_input)
    if language == "go":
        return _run_with_cmd(code, ".go", ["go", "run"], stdin_input)
    if language == "php":
        return _run_with_cmd(code, ".php", ["php"], stdin_input)

    return {
        "stdout": f"ℹ Language '{language}' requires Docker to execute.\nInstall Docker Desktop and build the sandbox image to enable it.",
        "stderr": "",
        "exit_code": 0,
    }


def _run_python(code: str, stdin_input: str) -> dict:
    """Run Python directly. Feeds stdin_input line-by-line to input() calls."""
    with tempfile.NamedTemporaryFile(
        suffix=".py", mode="w", delete=False, encoding="utf-8"
    ) as f:
        f.write(code)
        fname = f.name

    try:
        proc = subprocess.run(
            [sys.executable, fname],
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS,
            input=stdin_input,
        )
        stdout = proc.stdout
        stderr = proc.stderr

        # Friendly error for EOFError caused by missing stdin
        if "EOFError" in stderr:
            stderr = (
                "⚠ Your code uses input() but no stdin was provided.\n"
                "→ Click the 📥 Stdin button in the toolbar and type your input there.\n\n"
                + stderr
            )

        return {"stdout": stdout, "stderr": stderr, "exit_code": proc.returncode}

    except subprocess.TimeoutExpired:
        return {
            "stdout": "",
            "stderr": (
                "⏱ Execution timed out.\n"
                "If your code uses input(), provide stdin values using the 📥 Stdin button."
            ),
            "exit_code": 124,
        }
    except Exception as e:
        return {"stdout": "", "stderr": str(e), "exit_code": 1}
    finally:
        try:
            os.unlink(fname)
        except Exception:
            pass


def _run_with_cmd(code: str, ext: str, cmd: list, stdin_input: str) -> dict:
    with tempfile.NamedTemporaryFile(
        suffix=ext, mode="w", delete=False, encoding="utf-8"
    ) as f:
        f.write(code)
        fname = f.name
    try:
        proc = subprocess.run(
            cmd + [fname],
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS,
            input=stdin_input,
        )
        return {"stdout": proc.stdout, "stderr": proc.stderr, "exit_code": proc.returncode}
    except FileNotFoundError:
        tool = cmd[0]
        return {
            "stdout": "",
            "stderr": f"⚠ '{tool}' is not installed.\nInstall it or use Python for now.",
            "exit_code": 1,
        }
    except subprocess.TimeoutExpired:
        return {"stdout": "", "stderr": f"⏱ Timed out after {TIMEOUT_SECONDS}s", "exit_code": 124}
    except Exception as e:
        return {"stdout": "", "stderr": str(e), "exit_code": 1}
    finally:
        try:
            os.unlink(fname)
        except Exception:
            pass


def _run_compiled(code: str, ext: str, compiler: str, stdin_input: str) -> dict:
    with tempfile.TemporaryDirectory() as tmpdir:
        src = os.path.join(tmpdir, f"solution{ext}")
        out = os.path.join(tmpdir, "solution")
        with open(src, "w", encoding="utf-8") as f:
            f.write(code)
        try:
            cp = subprocess.run(
                [compiler, src, "-o", out],
                capture_output=True, text=True, timeout=15,
            )
            if cp.returncode != 0:
                return {"stdout": "", "stderr": cp.stderr, "exit_code": cp.returncode}
            rp = subprocess.run(
                [out],
                capture_output=True, text=True,
                timeout=TIMEOUT_SECONDS, input=stdin_input,
            )
            return {"stdout": rp.stdout, "stderr": rp.stderr, "exit_code": rp.returncode}
        except FileNotFoundError:
            return {"stdout": "", "stderr": f"⚠ '{compiler}' not installed.", "exit_code": 1}
        except subprocess.TimeoutExpired:
            return {"stdout": "", "stderr": "⏱ Timed out", "exit_code": 124}
        except Exception as e:
            return {"stdout": "", "stderr": str(e), "exit_code": 1}


def _run_java(code: str, stdin_input: str) -> dict:
    with tempfile.TemporaryDirectory() as tmpdir:
        src = os.path.join(tmpdir, "Solution.java")
        with open(src, "w", encoding="utf-8") as f:
            f.write(code)
        try:
            cp = subprocess.run(
                ["javac", src], capture_output=True, text=True, timeout=20,
            )
            if cp.returncode != 0:
                return {"stdout": "", "stderr": cp.stderr, "exit_code": cp.returncode}
            rp = subprocess.run(
                ["java", "-cp", tmpdir, "Solution"],
                capture_output=True, text=True,
                timeout=TIMEOUT_SECONDS, input=stdin_input,
            )
            return {"stdout": rp.stdout, "stderr": rp.stderr, "exit_code": rp.returncode}
        except FileNotFoundError:
            return {"stdout": "", "stderr": "⚠ Java not installed.", "exit_code": 1}
        except subprocess.TimeoutExpired:
            return {"stdout": "", "stderr": "⏱ Timed out", "exit_code": 124}
        except Exception as e:
            return {"stdout": "", "stderr": str(e), "exit_code": 1}


def detect_needs_stdin(code: str, language: str) -> dict:
    """
    Scan code to detect if it uses stdin / input().
    Returns { needs_stdin: bool, prompts: [str] }
    """
    prompts = []
    if language == "python":
        # Find all input("...") calls and extract the prompt strings
        matches = re.findall(r'input\s*\(\s*["\']([^"\']*)["\']', code)
        bare    = re.findall(r'input\s*\(\s*\)', code)
        prompts = matches + ["<value>" for _ in bare]
    elif language in ("javascript", "typescript"):
        if "readline" in code or "prompt(" in code:
            prompts = ["<value>"]
    elif language in ("c", "cpp"):
        if "scanf" in code or "cin" in code or "gets(" in code:
            prompts = ["<value>"]
    elif language == "java":
        if "Scanner" in code or "BufferedReader" in code:
            prompts = ["<value>"]

    return {"needs_stdin": len(prompts) > 0, "prompts": prompts}
