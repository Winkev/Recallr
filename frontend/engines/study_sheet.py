#!/usr/bin/env python3
"""
Study Sheet Engine - Generates comprehensive study sheets from content.
Wraps study_tool.py create_study_sheet() function.
"""

import json
import re
from datetime import datetime
from typing import List, Dict, Any, Optional


class StudySheetEngine:
    """
    Engine for generating comprehensive study sheets.
    
    Features:
    - Content analysis and extraction
    - Key concepts identification
    - Important terms compilation
    - Quick summary generation
    - Potential questions derivation
    - Export to PDF/HTML
    
    Study sheet sections:
    1. Title and metadata
    2. Key concepts
    3. Important terms
    4. Potential quiz questions
    5. Quick summary
    """
    
    def __init__(self, content: str) -> "StudySheetEngine":
        """
        Initialize study sheet engine with content.
        
        Args:
            content: Text content to create study sheet from
        """
        self.content = content
        self.analysis = self._analyze_content(content)
        self.study_sheet = self._generate_sheet()
    
    def _analyze_content(self, content: str) -> Dict[str, Any]:
        """
        Analyze content to extract key information.
        
        Args:
            content: Text content to analyze
            
        Returns:
            Dictionary with analysis results
        """
        lines = content.split('\n')
        
        # Extract title from first non-empty line
        title = "Study Sheet"
        for line in lines:
            line = line.strip()
            if line and not line.startswith('#'):
                title = line.split()[0] if len(line.split()) > 0 else "Study Material"
                break
        
        # Count words and lines
        word_count = len(content.split())
        line_count = len([l for l in lines if l.strip()])
        
        # Extract key concepts
        key_concepts = self._extract_key_concepts(content)
        
        # Extract important terms
        important_terms = self._extract_terms(content)
        
        # Extract potential questions
        questions = self._extract_questions(content)
        
        return {
            "title": title,
            "word_count": word_count,
            "line_count": line_count,
            "key_concepts": key_concepts,
            "important_terms": important_terms,
            "questions": questions,
            "summary": content[:300] + ("..." if len(content) > 300 else "")
        }
    
    def _extract_key_concepts(self, content: str) -> List[str]:
        """
        Extract key concepts from content.
        
        Patterns looked for:
        - Numbered lists
        - Bold text
        - Headings
        - Definition pairs
        
        Args:
            content: Text content to analyze
            
        Returns:
            List of key concept strings or dictionaries
        """
        concepts = []
        
        # Pattern 1: Numbered lists
        numbered = re.findall(r'\d+\.\s+(.+?)(?=\n\d+\.|\n\w+\s*[:=]|\Z)', content)
        for item in numbered[:8]:
            item = item.strip()
            if len(item) > 5 and len(item) < 60:
                concepts.append(item)
        
        # Pattern 2: Bold text (**text**)
        bold_matches = re.findall(r'\*\*([^\*]+?)\*\*', content)
        for concept in bold_matches[:5]:
            concept = concept.strip()
            if len(concept) > 5 and concept not in concepts:
                concepts.append(concept)
        
        # Pattern 3: Headings (excluding ### and #)
        headings = []
        for line in content.split('\n'):
            for prefix in ['####', '#####']:
                if line.startswith(prefix):
                    heading = line.lstrip(prefix).lstrip('#').strip()
                    if len(heading) > 3 and len(heading) < 15:
                        headings.append(heading)
                    break
        headings = list(set(headings))[:5]
        
        for heading in headings:
            if heading not in concepts:
                concepts.append(heading)
        
        # Pattern 4: Terms (word: definition)
        term_matches = re.findall(r'(\w+(?:\s+\w+)?)\s*[:=]\s*(.+?)(?=\n\d+\.|\n\w+\s*[:=]|\Z)', content)
        for term, definition in term_matches[:5]:
            term = term.strip()
            if len(term) > 3 and len(term) < 15:
                concepts.append(f"{term}: {definition[:40]}")
        
        return concepts[:15]  # Limit to 15 key concepts
    
    def _extract_terms(self, content: str) -> List[str]:
        """
        Extract important terms from content.
        
        Args:
            content: Text content to analyze
            
        Returns:
            List of important term strings
        """
        terms = []
        
        # Look for term: definition patterns
        term_matches = re.findall(r'(\w+(?:\s+\w+)?)\s*[:=]\s*(.+?)(?=\n\d+\.|\n\w+\s*[:=]|\Z)', content)
        
        for match in term_matches[:15]:
            term = match[0].strip()
            if len(term) > 3 and len(term) < 20:
                terms.append(term)
        
        # Look for capitalized words in headings
        headings = []
        for line in content.split('\n'):
            for prefix in ['###', '##', '#']:
                if line.startswith(prefix):
                    headings.append(line.lstrip(prefix).lstrip('# ').strip())
                    break
        
        # Extract single capitalized words from headings
        all_caps_words = []
        for heading in headings[:5]:
            caps_words = [w for w in heading.split() if w[0].isupper() and len(w) > 4]
            all_caps_words.extend(caps_words)
        
        all_caps_words = list(set(all_caps_words))
        for term in all_caps_words[:10]:
            if term not in terms and term not in ['I', 'A', 'The', 'An', 'An']:
                terms.append(term)
        
        return list(set(terms))[:15]
    
    def _extract_questions(self, content: str) -> List[str]:
        """
        Extract potential quiz questions from content.
        
        Patterns looked for:
        - Question marks
        - Q/A patterns
        - Imperative statements (as potential questions)
        
        Args:
            content: Text content to analyze
            
        Returns:
            List of potential question strings
        """
        questions = []
        
        # Pattern 1: Direct questions with ?
        q_pattern = r'\?([^\?]+)\?'
        matches = re.findall(q_pattern, content)
        for match in matches[:5]:
            clean = re.sub(r'[!.,]+$', '', match).strip()
            if len(clean) > 5 and len(clean) < 40:
                questions.append(clean)
        
        # Pattern 2: Q: ... patterns
        qa_pattern = r'Q?:?\s*(.+?)\n.*?A?:?\s*([^\.]+)\n'
        matches = re.findall(qa_pattern, content, re.DOTALL)
        for q, a in matches[:3]:
            questions.append(f"What is {q.strip()[:20]}?")
        
        # Pattern 3: Imperative statements (can be converted to questions)
        imperative = re.findall(r'(?:Explain|Describe|Define|What is|Why|How)\s+([^\?]+[.!?])', content)
        for imp in imperative[:3]:
            imp = imp.strip()
            if len(imp) > 5 and len(imp) < 25:
                questions.append(imp)
        
        # Pattern 4: Based on key concepts
        concepts = self._extract_key_concepts(content)[:5]
        for concept in concepts:
            questions.append(f"What is the main idea of {concept[:20]}?")
        
        return list(set(questions))[:10]
    
    def _generate_sheet(self) -> str:
        """
        Generate the complete study sheet content.
        
        Returns:
            Formatted study sheet as string
        """
        now = datetime.now()
        date_str = now.strftime('%B %d, %Y')
        time_str = now.strftime('%I:%M %p')
        
        lines = []
        lines.append(f"# 📄 Study Sheet: {self.analysis['title'].title()}")
        lines.append("")
        lines.append(f"**Generated:** {date_str} at {time_str}")
        lines.append(f"**Word Count:** {self.analysis['word_count']:,} words")
        lines.append(f"**Lines:** {self.analysis['line_count']}")
        lines.append("---")
        lines.append("")
        
        # Section 1: Key Concepts
        lines.append("## 🔑 Key Concepts")
        lines.append("")
        for i, concept in enumerate(self.analysis['key_concepts'][:10], 1):
            if isinstance(concept, dict):
                lines.append(f"{i}. **{concept.get('term', 'Concept')}**: {concept.get('definition', 'See material')}")
            else:
                lines.append(f"{i}. **{concept}**")
        lines.append("")
        
        # Section 2: Important Terms
        lines.append("## 📝 Important Terms")
        lines.append("")
        for i, term in enumerate(self.analysis['important_terms'][:12], 1):
            lines.append(f"{i}. {term}")
        lines.append("")
        
        # Section 3: Quick Questions
        lines.append("## ❓ Quick Questions (Review Before Testing)")
        lines.append("")
        for i, q in enumerate(self.analysis['questions'][:8], 1):
            lines.append(f"{i}. {q}")
        lines.append("")
        
        # Section 4: Summary
        lines.append("## 📋 Quick Summary")
        lines.append("")
        lines.append(self.analysis['summary'])
        lines.append("")
        
        # Section 5: Study Tips
        lines.append("## 💡 Study Tips")
        lines.append("")
        lines.append("• **Review key concepts** first - understand the main ideas")
        lines.append("• **Memorize important terms** - use flashcards or mnemonics")
        lines.append("• **Practice with questions** - test your recall before checking answers")
        lines.append("• **Use active recall** - don't just re-read, try to remember")
        lines.append("• **Space out your study** - review at increasing intervals")
        lines.append("• **Focus on weak areas** - spend more time on what you don't know")
        lines.append("")
        
        return '\n'.join(lines)
    
    def extract_questions_for_quiz(self) -> List[Dict[str, Any]]:
        """
        Extract questions from study sheet in quiz-ready format.
        
        Returns:
            List of question dictionaries with type, question, options, answer, explanation
        """
        questions = []
        
        for q in self.analysis['questions'][:5]:
            questions.append({
                "id": f"qs-{len(questions)}",
                "type": "short_answer",
                "question": q,
                "answer": "See key concepts section for answer",
                "explanation": "Review key concepts for this answer",
                "section": "General"
            })
        
        return questions
    
    def add_to_sheet(self, additional_content: str) -> str:
        """
        Add additional content or notes to the study sheet.
        
        Args:
            additional_content: Extra text to append to the sheet
            
        Returns:
            Updated study sheet content
        """
        self.study_sheet += f"\n\n---\n\n## 📝 Additional Notes\n\n{additional_content}\n\n"
        return self.study_sheet
    
    def create_animated_pdf(self) -> bytes:
        """
        Create an animated study sheet with paperworks.
        
        Note: Paperworks with animation support requires a newer version.
        This creates a static PDF with embedded content.
        
        Returns:
            PDF bytes object
        """
        from paperworks.ppt_builder import Deck
        
        # Build HTML content for the study sheet
        html_content = self._to_html()
        
        # Create deck with slides
        deck = Deck(
            title="Study Sheet",
            subtitle=self.analysis['title'],
            theme="dark"
        )
        
        # Add title slide
        deck.add_slide(
            title=f"Study Sheet: {self.analysis['title'].title()}",
            subtitle=f"Generated {datetime.now().strftime('%B %d, %Y')}",
            type="title"
        )
        
        # Section slides
        deck.add_slide(
            title="🔑 Key Concepts",
            type="section"
        )
        
        deck.add_slide(
            title="📝 Important Terms",
            type="section"
        )
        
        deck.add_slide(
            title="❓ Quick Questions",
            type="section"
        )
        
        deck.add_slide(
            title="📋 Summary & Tips",
            type="section"
        )
        
        return deck.build_pdf()
    
    def _to_html(self) -> str:
        """
        Convert study sheet to HTML format.
        
        Returns:
            HTML string
        """
        return f"""
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Study Sheet: {self.analysis['title'].title()}</title>
            <style>
                * {{ margin: 0; padding: 0; box-sizing: border-box; }}
                body {{
                    background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4c1d95 100%);
                    min-height: 100vh;
                    padding: 40px 20px;
                }}
                .study-sheet {{
                    max-width: 950px;
                    margin: 0 auto;
                    background: rgba(255, 255, 255, 0.95);
                    border-radius: 20px;
                    padding: 50px;
                    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
                }}
                .sheet-header {{
                    text-align: center;
                    margin-bottom: 40px;
                    padding-bottom: 30px;
                    border-bottom: 3px solid #7c3aed;
                }}
                .sheet-header h1 {{
                    font-size: 36px;
                    color: #6d28d9;
                    text-transform: uppercase;
                    letter-spacing: 4px;
                    margin-bottom: 15px;
                    text-shadow: 2px 2px 4px rgba(126, 34, 206, 0.3);
                }}
                .sheet-header .meta {{
                    font-size: 14px;
                    color: #6b7280;
                    font-style: italic;
                    display: flex;
                    gap: 20px;
                    justify-content: center;
                }}
                .section {{
                    margin: 35px 0;
                    padding: 25px;
                    background: linear-gradient(135deg, rgba(124, 58, 237, 0.05) 0%, rgba(139, 92, 246, 0.08) 100%);
                    border-radius: 15px;
                    border: 2px solid rgba(124, 58, 237, 0.2);
                }}
                .section-title {{
                    font-size: 22px;
                    color: #7c3aed;
                    margin-bottom: 20px;
                    padding-bottom: 10px;
                    border-bottom: 2px solid #a78bfa;
                    font-weight: 700;
                }}
                .concept-list {{
                    list-style: none;
                    padding: 0;
                }}
                .concept-list li {{
                    padding: 12px 15px;
                    margin: 8px 0;
                    background: linear-gradient(135deg, rgba(147, 112, 218, 0.1) 0%, rgba(192, 132, 252, 0.15) 100%);
                    border-radius: 10px;
                    border-left: 4px solid #9370db;
                    cursor: pointer;
                    transition: all 0.3s ease;
                }}
                .concept-list li:hover {{
                    transform: translateX(5px);
                    box-shadow: 0 4px 15px rgba(147, 112, 218, 0.3);
                }}
                .term-list {{
                    list-style: none;
                    padding: 0;
                }}
                .term-list li {{
                    padding: 10px 12px;
                    margin: 5px 0;
                    background: rgba(147, 112, 218, 0.08);
                    border-radius: 8px;
                    font-weight: 500;
                }}
                .question-list {{
                    list-style: decimal;
                    padding-left: 30px;
                }}
                .question-list li {{
                    padding: 10px 0;
                    color: #374151;
                    font-size: 15px;
                }}
                .summary-box {{
                    background: linear-gradient(135deg, #f3e7ff 0%, #fae8ff 100%);
                    padding: 20px 25px;
                    border-radius: 12px;
                    border: 2px solid #c4b5fd;
                    line-height: 1.8;
                    color: #4c1d95;
                }}
                .tips-box {{
                    background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
                    padding: 20px 25px;
                    border-radius: 12px;
                    border: 2px solid #6ee7b7;
                }}
                .tips-box h3 {{
                    color: #059669;
                    margin-bottom: 15px;
                }}
                .tips-box ul {{
                    list-style: none;
                    padding: 0;
                }}
                .tips-box li {{
                    padding: 8px 0;
                    color: #065f46;
                }}
                .note {{
                    background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
                    padding: 12px 18px;
                    border-radius: 8px;
                    border-left: 4px solid #f59e0b;
                    margin: 10px 0;
                }}
                .note em {{
                    color: #92400e;
                    font-style: normal;
                    font-weight: 600;
                }}
                @media (max-width: 768px) {{
                    .study-sheet {{
                        padding: 25px;
                    }}
                    .sheet-header h1 {{
                        font-size: 28px;
                    }}
                    .section {{
                        padding: 20px;
                    }}
                }}
            </style>
        </head>
        <body>
            <div class="study-sheet">
                <div class="sheet-header">
                    <h1>📄 Study Sheet</h1>
                    <div class="meta">
                        <span><strong>Title:</strong> {self.analysis['title'].title()}</span>
                        <span><strong>Generated:</strong> {datetime.now().strftime('%Y-%m-%d %H:%M')}</span>
                    </div>
                </div>
                
                <div class="section">
                    <div class="section-title">🔑 Key Concepts</div>
                    <ul class="concept-list">
                        {self._render_concepts()}
                    </ul>
                </div>
                
                <div class="section">
                    <div class="section-title">📝 Important Terms</div>
                    <ul class="term-list">
                        {self._render_terms()}
                    </ul>
                </div>
                
                <div class="section">
                    <div class="section-title">❓ Quick Questions</div>
                    <ul class="question-list">
                        {self._render_questions()}
                    </ul>
                </div>
                
                <div class="section">
                    <div class="section-title">📋 Summary</div>
                    <div class="summary-box">
                        {self.analysis['summary']}
                    </div>
                </div>
                
                <div class="section">
                    <div class="section-title">💡 Study Tips</div>
                    <div class="tips-box">
                        <ul>
                            <li>📖 <strong>Preview First:</strong> Read the summary and key concepts before testing yourself</li>
                            <li>🎯 <strong>Active Recall:</strong> Cover the answers and try to remember from memory</li>
                            <li>⏰ <strong>Time Yourself:</strong> Set a timer for each question (2-5 minutes)</li>
                            <li>🔄 <strong>Spaced Repetition:</strong> Review at 1 day, 3 days, 1 week, 1 month</li>
                            <li>🗣️ <strong>Teach It:</strong> Explain concepts out loud as if teaching someone else</li>
                        </ul>
                    </div>
                </div>
            </div>
        </body>
        </html>
        """
    
    def _render_concepts(self) -> str:
        """Render key concepts as HTML list items."""
        items = []
        for i, concept in enumerate(self.analysis['key_concepts'][:10], 1):
            if isinstance(concept, dict):
                items.append(f'<li><strong>{i}. {concept.get("term", "Concept")[:25]}...</strong> {concept.get("definition", "")[:40]}</li>')
            else:
                items.append(f'<li><strong>{i}. {concept[:35]}...</strong></li>')
        return '\n'.join(items)
    
    def _render_terms(self) -> str:
        """Render important terms as HTML list items."""
        items = []
        for i, term in enumerate(self.analysis['important_terms'][:12], 1):
            items.append(f'<li><strong>{i}. {term}</strong></li>')
        return '\n'.join(items)
    
    def _render_questions(self) -> str:
        """Render quick questions as HTML list items."""
        items = []
        for i, q in enumerate(self.analysis['questions'][:8], 1):
            items.append(f'<li><strong>{i}. {q[:60]}</strong>...</li>')
        return '\n'.join(items)


# Export for use
if __name__ == "__main__":
    # Example usage
    sample_content = """
    ## Introduction to Computer Science
    
    Computer Science is the study of computation and information processing.
    Programming is a key skill in computer science.
    Algorithms are step-by-step procedures for solving problems.
    Data structures organize and store data efficiently.
    Software engineering applies engineering principles to software development.
    """
    
    sheet = StudySheetEngine(sample_content)
    
    print("Study Sheet Generated:")
    print(sheet.study_sheet)