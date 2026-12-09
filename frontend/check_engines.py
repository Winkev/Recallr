import json
import traceback
from dataclasses import asdict

from engines.flashcard import FlashcardEngine
from engines.quiz import QuizEngine
from engines.study_sheet import StudySheetEngine
from engines.speech import SpeechEngine
from engines.plan import PlanEngine

SAMPLE = """
## Networking Basics
TCP: a reliable, connection-oriented transport protocol
UDP: a connectionless transport protocol
What is ARP?
ARP maps IP addresses to MAC addresses on a local network.
Dijkstra's algorithm is a shortest-path algorithm for non-negative weights.
"""


def flash():
    e = FlashcardEngine(SAMPLE, num_cards=5)
    assert e.cards, "no cards generated"
    json.dumps([asdict(c) for c in e.cards])


def quiz():
    for t in ("mcq", "short_answer", "matching"):
        e = QuizEngine(SAMPLE, num_questions=3, question_type=t)
        assert e.questions, f"no questions for {t}"
        json.dumps([asdict(q) for q in e.questions])


def sheet():
    e = StudySheetEngine(SAMPLE)
    json.dumps(e.study_sheet)
    e.analysis.get("title")


def speech():
    e = SpeechEngine(SAMPLE)
    json.dumps(e.guide)
    e.analysis.get("sections")


def plan():
    e = PlanEngine(task_types=["study"], materials=["notes.txt"],
                   num_days=7, goal="exam", focus="")
    json.dumps(e.plan)


for name, fn in [("flashcard", flash), ("quiz", quiz), ("study_sheet", sheet),
                 ("speech", speech), ("plan", plan)]:
    try:
        fn()
        print("OK  ", name)
    except Exception:
        print("FAIL", name)
        traceback.print_exc()