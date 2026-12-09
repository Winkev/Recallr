import os
import re
import json
import requests
 
BASE_URL = os.environ.get("LM_BASE_URL", "http://localhost:1235/v1").rstrip("/")
API_KEY = os.environ.get("LM_API_KEY", "lm-studio")
MODEL = os.environ.get("LM_MODEL", "")
MAX_CHARS = int(os.environ.get("LM_MAX_CHARS", "12000"))
 
SYSTEM = (
    "You are a precise study assistant. Use ONLY the notes provided. "
    "Do not invent facts that are not supported by the notes."
)
 
 
def ai_configured():
    return bool(MODEL)
 
 
def strip_thinking(text):
    text = re.sub(r"<think>.*?</think>", "", text or "", flags=re.S)
    if "</think>" in text:
        text = text.split("</think>")[-1]
    if "<think>" in text:
        return ""
    return text.strip()
 
 
def chat(prompt, temperature=0.3, max_tokens=6000, timeout=300):
    response = requests.post(
        f"{BASE_URL}/chat/completions",
        headers={"Content-Type": "application/json",
                 "Authorization": f"Bearer {API_KEY}"},
        json={
            "model": MODEL,
            "messages": [
                {"role": "system", "content": SYSTEM},
                {"role": "user", "content": prompt},
            ],
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": False,
        },
        timeout=timeout,
    )
    response.raise_for_status()
    choice = response.json()["choices"][0]
    raw = choice["message"].get("content") or ""
    finish = choice.get("finish_reason")
    cleaned = strip_thinking(raw)
    print(f"[AI] finish_reason={finish} raw_chars={len(raw)} reply_start={cleaned[:150]!r}")
    if not cleaned:
        raise ValueError(
            f"Model returned no usable text (finish_reason={finish}). "
            "Thinking probably used all the tokens. Turn thinking off in Bionic or raise max_tokens."
        )
    return cleaned
 
 
def extract_json(text):
    text = re.sub(r"```(?:json)?", "", text).strip()
    decoder = json.JSONDecoder()
    for i, ch in enumerate(text):
        if ch in "[{":
            try:
                obj, _ = decoder.raw_decode(text[i:])
            except json.JSONDecodeError:
                continue
            if isinstance(obj, dict):
                obj = next((v for v in obj.values() if isinstance(v, list)), None)
            if isinstance(obj, list):
                return obj
    raise ValueError("AI did not return a JSON list. Reply started: " + text[:200])
 
 
def ai_flashcards(content, num_cards=10):
    text = chat(
        f"Create {num_cards} flashcards from the notes below. Reply with ONLY a JSON array "
        'like [{"front": "question", "back": "short answer"}]. No other text.\n\n'
        f"NOTES:\n{content[:MAX_CHARS]}"
    )
    items = extract_json(text)
    return [
        {"id": f"card-{i}", "front": str(c["front"]), "back": str(c["back"]),
         "questions": [], "answer": str(c["back"])}
        for i, c in enumerate(items[:num_cards])
        if c.get("front") and c.get("back")
    ]
 
 
def ai_quiz(content, num_questions=5, question_type="mcq"):
    if question_type == "short_answer":
        shape = '{"question": "...", "options": [], "correct_answer": "...", "explanation": "..."}'
        kind = "short-answer questions"
    elif question_type == "matching":
        shape = '{"question": "Match: term", "options": ["definition A", "definition B", "definition C", "definition D"], "correct_answer": "the matching definition", "explanation": "..."}'
        kind = "matching questions (a term and four candidate definitions)"
    else:
        shape = '{"question": "...", "options": ["A", "B", "C", "D"], "correct_answer": "exactly one of the options", "explanation": "..."}'
        kind = "multiple-choice questions with 4 options"
    text = chat(
        f"Write {num_questions} {kind} from the notes below. Reply with ONLY a JSON array "
        f"where each item looks like {shape}.\n\nNOTES:\n{content[:MAX_CHARS]}"
    )
    items = extract_json(text)
    return [
        {"id": f"q-{i}", "type": question_type, "question": str(q.get("question", "")),
         "options": [str(o) for o in q.get("options", [])],
         "correct_answer": str(q.get("correct_answer", "")),
         "explanation": str(q.get("explanation", ""))}
        for i, q in enumerate(items[:num_questions]) if q.get("question")
    ]
 
 
def ai_study_sheet(content):
    return chat(
        "Create a well-organised study sheet in Markdown from the notes below. "
        "Use exactly these sections, in this order, each as a '##' heading:\n"
        "1. Key Concepts: 6 to 10 numbered items, each with a bold term and a one-sentence definition.\n"
        "2. Important Terms: a bulleted list of vocabulary with a short meaning each.\n"
        "3. Key Facts and Formulas: bullet points of specific facts, dates, numbers or formulas from the notes.\n"
        "4. Quick Summary: a short paragraph.\n"
        "5. Self-Test Questions: 5 numbered questions, each followed by its answer on the next line in italics.\n"
        "Start with a single '#' title that names the topic. "
        "Use only information from the notes. Do not add any text before the title or after the last section.\n\n"
        f"NOTES:\n{content[:MAX_CHARS]}",
        max_tokens=3500,
    )

 
 
def ai_speech_guide(content):
    return chat(
        "The notes below are a speech or presentation. Create a memorisation guide in Markdown: "
        "a one-line summary, the main sections with 3 key points each, memory hooks or mnemonics "
        f"for each section, and a short rehearsal checklist.\n\nNOTES:\n{content[:MAX_CHARS]}",
        max_tokens=3500,
    )
 
 
def ai_study_plan(content, goal="exam", days=7, focus=""):
    days = max(1, min(int(days), 30))
    return chat(
        f"Create a {days}-day study plan in Markdown for this goal: {goal}. "
        f"Focus areas: {focus or 'all key topics'}. "
        "Start with a single '#' title. "
        f"Then write exactly {days} sections, each a '##' heading in the form 'Day N: theme'. "
        "Under each day give a bulleted list of topics to cover, taken from the notes, "
        "then 2 to 3 activities such as flashcards, practice questions, writing summaries or review, "
        "and an estimated study time. "
        "Make later days revisit earlier material, and make the last day a final review or mock test. "
        "Use only topics found in the notes. Do not add text before the title or after the last day.\n\n"
        f"NOTES:\n{content[:MAX_CHARS]}",
        max_tokens=min(7000, 800 + 350 * days),
    )

def extract_json_object(text):
    text = re.sub(r"```(?:json)?", "", text).strip()
    decoder = json.JSONDecoder()
    for i, ch in enumerate(text):
        if ch == "{":
            try:
                obj, _ = decoder.raw_decode(text[i:])
            except json.JSONDecodeError:
                continue
            if isinstance(obj, dict):
                return obj
    raise ValueError("AI did not return a JSON object. Reply started: " + text[:200])


def ai_grade_answer(question, correct_answer, user_answer, explanation=""):
    text = chat(
        "You are grading a student's short answer. Compare it with the reference answer. "
        "Accept different wording if the meaning is the same. Mark 'partial' if it has some "
        "of the key ideas but misses important parts, and 'incorrect' if it is wrong or off-topic. "
        'Reply with ONLY a JSON object like {"verdict": "correct", "feedback": "one or two short sentences"}. '
        "The verdict must be exactly one of: correct, partial, incorrect.\n\n"
        f"QUESTION: {question}\n"
        f"REFERENCE ANSWER: {correct_answer}\n"
        f"EXTRA CONTEXT: {explanation}\n"
        f"STUDENT ANSWER: {user_answer}",
        temperature=0.1,
        max_tokens=800,
    )
    data = extract_json_object(text)
    verdict = str(data.get("verdict", "")).strip().lower()
    if verdict not in ("correct", "partial", "incorrect"):
        raise ValueError(f"Unexpected verdict: {verdict!r}")
    return {"verdict": verdict, "feedback": str(data.get("feedback", "")).strip()}
