"""Helper functions used by server.py."""

import re
from collections import Counter
from pathlib import Path
from typing import Any, Dict, List, Optional

BASE_DIR = Path(__file__).resolve().parent
WORKSPACE_DIR = BASE_DIR.parent / "study_materials"

STOP = {
    "the", "and", "for", "that", "this", "with", "from", "are", "was", "were",
    "have", "has", "had", "not", "but", "can", "will", "all", "any", "their",
    "which", "when", "what", "into", "also", "such", "than", "then", "they",
    "them", "each", "other", "more", "most", "some", "about", "these", "those",
}


def count_lines(content: str) -> int:
    """Number of non-empty lines."""
    if not content:
        return 0
    return len([ln for ln in content.split("\n") if ln.strip()])


def count_words(content: str) -> int:
    if not content:
        return 0
    return len(content.split())


def get_workspace_folder() -> Path:
    """Folder that holds study files (project_root/study_materials)."""
    folder = WORKSPACE_DIR if WORKSPACE_DIR.exists() else BASE_DIR
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def get_file_content(filename: str) -> Optional[str]:
    """Read a text file from the workspace folder. Returns None if not found."""
    folder = get_workspace_folder().resolve()
    path = (folder / filename).resolve()
    if folder not in path.parents or not path.is_file():
        return None
    try:
        return path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return None


def _headings(content: str) -> List[str]:
    return [ln.lstrip("# ").strip() for ln in content.split("\n")
            if ln.strip().startswith("#") and ln.lstrip("# ").strip()]


def _key_concepts(content: str, limit: int = 10) -> List[str]:
    concepts: List[str] = []

    for term in re.findall(r"\*\*([^*]{3,40})\*\*", content):
        concepts.append(term.strip())

    for line in content.split("\n"):
        m = re.match(r"^\s*(?:[-*\d.)]+\s+)?([^:=\n]{3,40}?)\s*[:=]\s*\S", line)
        if m:
            concepts.append(m.group(1).strip("* "))

    words = [w for w in re.findall(r"[A-Za-z][A-Za-z'-]{3,}", content.lower())
             if w not in STOP]
    concepts.extend(w for w, _ in Counter(words).most_common(limit))

    seen, result = set(), []
    for c in concepts:
        if c.lower() not in seen:
            seen.add(c.lower())
            result.append(c)
    return result[:limit]


def analyze_content(content: str, task_type: str = "summary") -> Dict[str, Any]:
    """Basic statistics and structure of the uploaded text."""
    lines = [ln.strip() for ln in content.split("\n") if ln.strip()]
    headings = _headings(content)
    title = headings[0] if headings else (lines[0][:60] if lines else "Study Material")

    n_questions = sum(1 for ln in lines if ln.endswith("?"))
    n_defs = sum(1 for ln in lines if re.match(r"^[^:=]{2,40}[:=]\s*\S", ln))

    if task_type and task_type != "auto":
        recommended = task_type
    elif n_questions >= 3:
        recommended = "quiz"
    elif n_defs >= 3:
        recommended = "flashcards"
    else:
        recommended = "summary"

    return {
        "title": title,
        "word_count": count_words(content),
        "line_count": count_lines(content),
        "sections": headings,
        "key_concepts": _key_concepts(content),
        "question_count": n_questions,
        "definition_count": n_defs,
        "recommended_task": recommended,
    }


def create_task_result(analysis: Dict[str, Any], task_type: str,
                       options: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Markdown summary of the analysis, returned by /api/analyze."""
    parts = [
        f"# {analysis.get('title', 'Study Material')}",
        "",
        f"- Words: {analysis.get('word_count', 0)}",
        f"- Lines: {analysis.get('line_count', 0)}",
        f"- Sections: {len(analysis.get('sections', []))}",
    ]
    if analysis.get("sections"):
        parts += ["", "## Sections"] + [f"- {s}" for s in analysis["sections"]]
    if analysis.get("key_concepts"):
        parts += ["", "## Key concepts"] + [f"- {c}" for c in analysis["key_concepts"]]

    return {
        "task_type": task_type,
        "options": options or {},
        "content": "\n".join(parts),
    }
