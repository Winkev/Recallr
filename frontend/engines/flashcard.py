#!/usr/bin/env python3
"""
Flashcard Engine - Generates flashcards from study materials.
"""

import re
import random
from typing import List, Dict, Any, Optional
from dataclasses import dataclass, field


@dataclass
class Flashcard:
    """Represents a single flashcard with front and back content."""
    front: str
    back: str
    id: str = "card-0"
    questions: List[str] = field(default_factory=list)
    answer: str = ""


class FlashcardEngine:
    """
    Generates flashcards from study text.

    Recognised patterns:
    1. Question lines ending in '?' (answer = next non-empty line)
    2. Definitions written as 'Term: definition' or 'Term = definition'
    3. Statements like 'X is a Y' / 'X are Y'
    """

    def __init__(self, content: str, num_cards: int = 10):
        self.content = content
        self.num_cards = num_cards
        self.cards: List[Flashcard] = self._generate_flashcards(content, num_cards)

    def _generate_flashcards(self, content: str, num_cards: int) -> List[Flashcard]:
        cards: List[Flashcard] = []
        lines = [l.strip() for l in content.split('\n')]

        def add(front: str, back: str) -> None:
            cards.append(Flashcard(
                front=front.strip(),
                back=back.strip(),
                id=f"card-{len(cards)}",
                answer=back.strip(),
            ))

        for idx, line in enumerate(lines):
            if len(cards) >= num_cards:
                break
            if not line or re.match(r'^#+\s', line):
                continue

            # Strip list markers such as "1.", "2)", "-", "*"
            text = re.sub(r'^(\d+[.)]|[-*\u2022])\s+', '', line)

            if text.endswith('?'):
                answer = next(
                    (l for l in lines[idx + 1:] if l and not re.match(r'^#+\s', l)),
                    ''
                )
                if answer and not answer.endswith('?'):
                    add(text, answer)

            elif re.search(r'\s*[:=]\s*\S', text):
                term, definition = re.split(r'\s*[:=]\s*', text, maxsplit=1)
                term = term.strip('* ')
                if term and definition.strip():
                    add(f"What is {term}?", definition)

            else:
                m = re.match(r'^(.{3,60}?)\s+(is|are)\s+(.+)$', text, re.IGNORECASE)
                if m:
                    add(f"What {m.group(2).lower()} {m.group(1)}?", m.group(3))

        return cards[:num_cards]

    def generate_practice_questions(self) -> List[Dict[str, Any]]:
        """Create multiple-choice, true/false and short-answer questions from the cards."""
        questions: List[Dict[str, Any]] = []

        for card in self.cards:
            questions.append({
                "id": f"mcq-{card.id}",
                "type": "multiple_choice",
                "question": card.front,
                "options": self._generate_mcq_options(card),
                "answer": card.back,
                "explanation": f"The answer is: {card.back}",
            })

            if len(card.back) < 50:
                questions.append({
                    "id": f"tf-{card.id}",
                    "type": "true_false",
                    "question": f"{card.front} Answer: {card.back}. True or False?",
                    "answer": "True",
                    "explanation": "This matches the study material.",
                })

            questions.append({
                "id": f"sa-{card.id}",
                "type": "short_answer",
                "question": card.front,
                "answer": card.back,
                "explanation": f"See the flashcard: {card.back[:80]}",
            })

        return questions

    def _generate_mcq_options(self, card: Flashcard) -> List[str]:
        """Correct answer plus up to 3 distractors taken from other cards' backs."""
        distractors = [c.back for c in self.cards if c.id != card.id and c.back != card.back]
        random.shuffle(distractors)
        options = [card.back] + distractors[:3]
        random.shuffle(options)
        return options

    def get_card_by_id(self, card_id: str) -> Optional[Flashcard]:
        for card in self.cards:
            if card.id == card_id:
                return card
        return None

    def get_all_fronts(self) -> List[str]:
        return [card.front for card in self.cards]

    def get_all_backs(self) -> List[str]:
        return [card.back for card in self.cards]

    def get_answer_key(self) -> Dict[str, str]:
        return {card.front: card.answer for card in self.cards}

    def create_deck_metadata(self) -> Dict[str, Any]:
        return {
            "title": "Flashcard Deck",
            "description": "Interactive flashcards generated from study materials",
            "cardCount": len(self.cards),
            "questionCount": len(self.cards) * 3,
            "recommendedDaily": min(len(self.cards), 10),
            "difficulty": "moderate",
            "topics": ["Study Material", "Key Concepts"],
        }

    def convert_to_cloze_cards(self) -> List[Dict[str, str]]:
        cloze_cards = []
        for card in self.cards:
            cloze_cards.append({
                "front": "Key Concept",
                "back": f"{card.front}\n\nExplanation:\n{card.back}",
                "cloze": f"{card.front}\n\n{{{{c1::{card.back}}}}}",
            })
        return cloze_cards


if __name__ == "__main__":
    sample_content = """
    ## Introduction to Machine Learning

    Machine Learning is a subset of artificial intelligence.
    Supervised learning: uses labeled data for training
    What is overfitting?
    When a model memorises training data and performs poorly on new data.
    """

    engine = FlashcardEngine(sample_content, num_cards=5)

    print("Generated Flashcards:")
    for card in engine.cards:
        print(f"\nFront: {card.front}")
        print(f"Back: {card.back}")
        print(f"Answer: {card.answer}")