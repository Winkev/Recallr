#!/usr/bin/env python3
"""
Quiz Engine - Generates quizzes from study materials.

Supported question types: 'mcq', 'short_answer', 'matching'.
"""

import json
import random
import re
from dataclasses import dataclass, asdict
from typing import Any, Dict, List, Optional, Tuple

WORD_RE = re.compile(r"[A-Za-z][A-Za-z'-]{4,}")
IS_RE = re.compile(r"^(.{3,40}?)\s+(?:is|are)\s+(.+?)[.!]?$", re.IGNORECASE)
DEF_RE = re.compile(r"^([^:=]{2,40}?)\s*[:=]\s*(\S.*)$")
LIST_MARKER_RE = re.compile(r"^(\d+[.)]|[-*\u2022])\s+")

STOP_WORDS = {
    "which", "their", "there", "these", "those", "about", "would", "could",
    "other", "using", "where", "while", "should", "being", "between", "through",
}
FILLERS = ["None of the above", "All of the above", "Not covered in the material"]


@dataclass
class Question:
    """Represents a single quiz question with answer and metadata."""
    id: str
    question: str
    options: Optional[List[str]] = None
    answer: str = ""
    explanation: str = ""
    type: str = "mcq"          # mcq, short_answer, matching
    section: str = ""
    time_limit: float = 0.0

    def __post_init__(self):
        if not self.answer and not self.options:
            self.answer = "See material for answer"


class QuizEngine:
    """Generates and manages quizzes from text content."""

    VALID_TYPES = ("mcq", "short_answer", "matching")

    def __init__(self, content: str, num_questions: int = 5, question_type: str = "mcq"):
        question_type = (question_type or "mcq").replace("-", "_").lower()
        if question_type not in self.VALID_TYPES:
            question_type = "mcq"
        self.content = content or ""
        self.num_questions = int(num_questions)
        self.question_type = question_type
        self.questions: List[Question] = self._generate_questions(
            self.content, self.num_questions, question_type
        )

    # ---------- generation ----------

    def _generate_questions(self, content: str, num_questions: int,
                            question_type: str) -> List[Question]:
        pairs, sentences, headings = self._extract_content_info(content)

        if question_type == "short_answer":
            questions = self._generate_short_answer_questions(pairs, sentences)
        elif question_type == "matching":
            questions = self._generate_matching_questions(pairs)
        else:
            questions = self._generate_mcq_questions(pairs, sentences)

        if not questions:
            questions = self._fallback_questions(headings)

        random.shuffle(questions)
        questions = questions[:num_questions]

        prefix = {"mcq": "mcq", "short_answer": "sa", "matching": "match"}[question_type]
        for i, q in enumerate(questions):
            q.id = f"{prefix}-{i}"
        return questions

    def _extract_content_info(self, content: str) -> Tuple[List[Tuple[str, str]], List[str], List[str]]:
        """Return (term/definition pairs, full sentences, headings)."""
        pairs: List[Tuple[str, str]] = []
        sentences: List[str] = []
        headings: List[str] = []
        seen_terms = set()

        def add_pair(term: str, definition: str) -> None:
            term = term.strip("* _`")
            definition = definition.strip()
            if term and definition and term.lower() not in seen_terms:
                seen_terms.add(term.lower())
                pairs.append((term, definition))

        for raw in content.split("\n"):
            line = raw.strip()
            if not line:
                continue
            if line.startswith("#"):
                heading = line.lstrip("# ").strip()
                if heading:
                    headings.append(heading)
                continue

            text = LIST_MARKER_RE.sub("", line)

            m = DEF_RE.match(text)
            if m:
                add_pair(m.group(1), m.group(2))
                continue

            for sent in re.split(r"(?<=[.!?])\s+", text):
                sent = sent.strip()
                if len(sent.split()) >= 5:
                    sentences.append(sent)
                    m = IS_RE.match(sent)
                    if m:
                        add_pair(m.group(1), m.group(2))

        return pairs, sentences, headings

    def _keyword(self, sentence: str) -> Optional[str]:
        words = [w for w in WORD_RE.findall(sentence) if w.lower() not in STOP_WORDS]
        return max(words, key=len) if words else None

    def _keyword_pool(self, sentences: List[str]) -> List[str]:
        pool, seen = [], set()
        for s in sentences:
            kw = self._keyword(s)
            if kw and kw.lower() not in seen:
                seen.add(kw.lower())
                pool.append(kw)
        return pool

    def _options(self, correct: str, pool: List[str]) -> List[str]:
        """Correct answer plus up to 3 distractors (padded with fillers)."""
        distractors = [p for p in dict.fromkeys(pool) if p != correct]
        random.shuffle(distractors)
        options = [correct] + distractors[:3]
        for filler in FILLERS:
            if len(options) >= 4:
                break
            options.append(filler)
        random.shuffle(options)
        return options

    def _blank(self, sentence: str, keyword: str) -> str:
        return re.sub(rf"\b{re.escape(keyword)}\b", "_____", sentence,
                      count=1, flags=re.IGNORECASE)

    def _generate_mcq_questions(self, pairs: List[Tuple[str, str]],
                                sentences: List[str]) -> List[Question]:
        questions: List[Question] = []
        definitions = [d[:90] for _, d in pairs]

        for term, definition in pairs:
            correct = definition[:90]
            questions.append(Question(
                id="", section="Terminology", type="mcq",
                question=f"Which of the following best describes '{term}'?",
                options=self._options(correct, definitions),
                answer=correct,
                explanation=f"{term}: {definition}",
            ))

        pool = self._keyword_pool(sentences)
        for sent in sentences:
            kw = self._keyword(sent)
            if not kw:
                continue
            questions.append(Question(
                id="", section="Fill in the blank", type="mcq",
                question=f"Fill in the blank: {self._blank(sent, kw)}",
                options=self._options(kw, pool),
                answer=kw,
                explanation=f"Original sentence: {sent}",
            ))
        return questions

    def _generate_short_answer_questions(self, pairs: List[Tuple[str, str]],
                                         sentences: List[str]) -> List[Question]:
        questions: List[Question] = []
        for term, definition in pairs:
            questions.append(Question(
                id="", section="Terminology", type="short_answer",
                question=f"Explain in your own words: {term}",
                answer=definition,
                explanation=f"Your answer should cover: {definition}",
            ))
        for sent in sentences:
            kw = self._keyword(sent)
            if kw:
                questions.append(Question(
                    id="", section="Complete the sentence", type="short_answer",
                    question=f"Complete the sentence: {self._blank(sent, kw)}",
                    answer=kw,
                    explanation=f"Original sentence: {sent}",
                ))
        return questions

    def _generate_matching_questions(self, pairs: List[Tuple[str, str]]) -> List[Question]:
        questions: List[Question] = []
        definitions = [d[:90] for _, d in pairs]
        for term, definition in pairs:
            correct = definition[:90]
            questions.append(Question(
                id="", section="Terminology Matching", type="matching",
                question=f"Match '{term}' to its correct definition:",
                options=self._options(correct, definitions),
                answer=correct,
                explanation=f"{term}: {definition}",
            ))
        return questions

    def _fallback_questions(self, headings: List[str]) -> List[Question]:
        if headings:
            q = f"In your own words, what does the section '{headings[0]}' cover?"
        else:
            q = "Summarize the main points of the study material."
        return [Question(
            id="", section="General Comprehension", type="short_answer",
            question=q,
            answer="See the study material for the key points.",
            explanation="Not enough structured content was found to build specific questions. "
                        "Try notes written as 'Term: definition' or 'X is Y' sentences.",
        )]

    # ---------- utilities ----------

    def generate_answer_key(self) -> Dict[str, str]:
        return {q.id: q.answer for q in self.questions}

    def get_question_by_id(self, question_id: str) -> Optional[Question]:
        for q in self.questions:
            if q.id == question_id:
                return q
        return None

    def convert_to_json(self) -> str:
        summary = self.content[:100] + "..." if len(self.content) > 100 else self.content
        return json.dumps({
            "quiz": [asdict(q) for q in self.questions],
            "metadata": {
                "questionType": self.question_type,
                "questionCount": len(self.questions),
                "contentSummary": summary,
            },
        }, indent=2)

    def validate_answer(self, question_id: str, user_answer: str) -> Dict[str, Any]:
        question = self.get_question_by_id(question_id)
        if not question:
            return {"correct": False, "reason": "Question not found", "score": 0}
        is_correct = self._check_answer(question, user_answer)
        return {
            "correct": is_correct,
            "score": 1 if is_correct else 0,
            "maxScore": 1,
            "answer": question.answer,
            "explanation": question.explanation,
        }

    def _check_answer(self, question: Question, user_answer: str) -> bool:
        user = (user_answer or "").strip().lower()
        expected = question.answer.strip().lower()

        if question.type in ("mcq", "matching"):
            return user == expected

        if question.type == "short_answer":
            if user == expected:
                return True
            key_terms = [t for t in re.findall(r"[a-z]+", expected) if len(t) > 3][:3]
            if not key_terms:
                return False
            matches = sum(1 for t in key_terms if t in user)
            return matches >= min(2, len(key_terms))

        return False

    def calculate_score(self, results: List[Dict[str, Any]]) -> Dict[str, Any]:
        max_score = len(results)
        total_score = sum(r.get("score", 0) for r in results)
        correct_count = sum(1 for r in results if r.get("correct", False))
        percentage = (total_score / max_score * 100) if max_score > 0 else 0
        return {
            "score": total_score,
            "maxScore": max_score,
            "percentage": min(percentage, 100),
            "correctAnswers": correct_count,
            "totalQuestions": max_score,
            "passed": percentage >= 70,
        }

    def get_statistics(self) -> Dict[str, Any]:
        return {
            "totalQuestions": len(self.questions),
            "questionTypes": {
                t: len([q for q in self.questions if q.type == t])
                for t in self.VALID_TYPES
            },
            "hasTimer": any(q.time_limit > 0 for q in self.questions),
            "sections": sorted(set(q.section for q in self.questions)),
            "difficulty": "intermediate",
        }


if __name__ == "__main__":
    sample_content = """
    ## Networking Basics

    TCP: a reliable, connection-oriented transport protocol
    UDP: a connectionless transport protocol
    ARP: maps IP addresses to MAC addresses on a local network
    Dijkstra's algorithm is a shortest-path algorithm for non-negative weights.
    Bellman-Ford can handle graphs with negative edge weights.
    """

    for qtype in ("mcq", "short_answer", "matching"):
        quiz = QuizEngine(sample_content, num_questions=3, question_type=qtype)
        print(f"\n=== {qtype} ({len(quiz.questions)} questions) ===")
        for q in quiz.questions:
            print(f"[{q.type}] {q.id}: {q.question}")
            if q.options:
                print("   options:", q.options)
            print("   answer:", q.answer)