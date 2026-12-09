#!/usr/bin/env python3
"""
Speech Engine - Generates speech memorization guides from content.
Analyzes speech/presentation material and provides memorization structure.
"""

import re
from typing import List, Dict, Any, Optional


class SpeechEngine:
    """
    Engine for creating speech memorization guides.
    
    Features:
    - Content analysis and structure detection
    - Chunking plan for memorization
    - Memorization tips and strategies
    - Practice question generation
    - Flashcard generation from speech content
    - Summary extraction
    
    Guide sections:
    1. Content Overview
    2. Suggested Structure (Intro, Body, Conclusion)
    3. Chunking Plan (break into memorizable sections)
    4. Memorization Tips
    """
    
    def __init__(self, content: str) -> "SpeechEngine":
        """
        Initialize speech engine with content.
        
        Args:
            content: Text content (speech/presentation) to analyze
        """
        self.content = content
        self.analysis = self._analyze_speech(content)
        self.guide = self._generate_guide()
    
    def _analyze_speech(self, content: str) -> Dict[str, Any]:
        """
        Analyze speech content to understand structure and content.
        
        Args:
            content: Speech text content
            
        Returns:
            Dictionary with speech analysis results
        """
        lines = content.split('\n')
        
        # Detect speech sections
        sections = []
        current_section = None
        section_content = []
        
        for line in lines:
            line = line.strip()
            
            # Check for section headers
            if line.startswith(('#', '##', '###')):
                # Save previous section if exists
                if current_section and section_content:
                    sections.append({
                        "title": current_section,
                        "points": section_content,
                        "line_count": len(section_content)
                    })
                
                current_section = line.strip('#').strip('# ').strip()
                section_content = []
            elif current_section and line:
                # Add to current section
                section_content.append(line.strip())
        
        # Don't forget the last section
        if current_section and section_content:
            sections.append({
                "title": current_section,
                "points": section_content,
                "line_count": len(section_content)
            })
        
        # Identify structure type
        intro_count = len(sections) // 3 if len(sections) >= 3 else 0
        body_count = len(sections) // 2 if len(sections) >= 2 else 0
        conclusion_count = 1 if len(sections) >= 3 else 0
        
        # Detect if this looks like a speech/presentation
        speech_indicators = [
            "thank you", "good morning", "good afternoon", "ladies and gentlemen",
            "dear audience", "respectfully", "speech", "presentation"
        ]
        
        is_speech = any(ind in content.lower() for ind in speech_indicators)
        
        analysis = {
            "is_speech": is_speech,
            "word_count": len(content.split()),
            "total_sections": len(sections),
            "sections": sections,
            "content": content,
            "estimated_duration_minutes": max(5, len(content.split()) // 200)
        }
        
        return analysis
    
    def _generate_guide(self) -> str:
        """
        Generate complete speech memorization guide.
        
        Returns:
            Formatted speech guide string
        """
        lines = []
        lines.append("# 🎤 Speech Memorization Guide")
        lines.append("")
        lines.append(f"**Content Length:** {self.analysis['word_count']:,} words")
        lines.append(f"**Estimated Duration:** {self.analysis['estimated_duration_minutes']} minutes")
        lines.append("---")
        lines.append("")
        
        # Section 1: Content Overview
        lines.extend(self._generate_content_overview())
        
        # Section 2: Suggested Structure
        lines.extend(self._generate_structure())
        
        # Section 3: Chunking Plan
        lines.extend(self._generate_chunking_plan())
        
        # Section 4: Memorization Tips
        lines.extend(self._generate_memorization_tips())
        
        # Section 5: Practice Questions (optional but helpful)
        lines.extend(self._generate_practice_questions())
        
        return '\n'.join(lines)
    
    def _generate_content_overview(self) -> List[str]:
        """Generate content overview section."""
        lines = []
        lines.append("## 📖 Content Overview")
        lines.append("")
        lines.append("Here's what your speech is about:")
        lines.append("")
        
        # Extract main topic
        first_sentence = self.content.split('.')[0] if '.' in self.content else self.content[:50]
        lines.append(f"**Main Topic:** {first_sentence}")
        lines.append("")
        
        # Summary of key points
        key_points = []
        for section in self.analysis['sections'][:5]:
            for point in section['points'][:2]:
                key_point = point[:100] + "..." if len(point) > 100 else point
                key_points.append(key_point)
        
        lines.append("**Key Points:**")
        lines.extend([f"- {point}" for point in key_points[:5]])
        lines.append("")
        
        return lines
    
    def _generate_structure(self) -> List[str]:
        """Generate suggested speech structure."""
        lines = []
        lines.append("## 📊 Suggested Structure")
        lines.append("")
        
        if self.analysis['is_speech'] and len(self.analysis['sections']) >= 3:
            # Standard speech structure detected
            intro = self.analysis['sections'][0]
            body = self.analysis['sections'][1:-1] if len(self.analysis['sections']) > 2 else []
            conclusion = self.analysis['sections'][-1]
        else:
            # Generic structure for shorter content
            intro = {"title": "Introduction", "points": []}
            body = [{"title": "Main Content", "points": self.analysis['content'].split('\n')[:5]}]
            conclusion = {"title": "Conclusion", "points": ["Thank the audience and summarize key points"]}
        
        lines.append("**I. Introduction**")
        lines.append(f"- Hook/Opening: {intro['title']}")
        lines.append("- State your main purpose")
        lines.append("- Outline what you'll cover")
        lines.append("")
        
        for i, section in enumerate(body[:2]):
            lines.append(f"**II. Body - {section['title']}**")
            for j, point in enumerate(section['points'][:2]):
                lines.append(f"- Key point: {point[:60]}")
            lines.append("")
        
        lines.append("**III. Conclusion**")
        lines.append("- Restate main points")
        lines.append("- Call to action / final thought")
        lines.append(f"- Ending: {conclusion['title']}")
        lines.append("")
        
        return lines
    
    def _generate_chunking_plan(self) -> List[str]:
        """Generate memorization chunking plan."""
        lines = []
        lines.append("## 🧩 Chunking Plan")
        lines.append("")
        lines.append("Break the speech into manageable chunks for memorization:")
        lines.append("")
        
        chunk_size = 150  # words per chunk
        content = self.analysis['content']
        
        # Create chunks
        chunks = []
        for i in range(0, len(content), chunk_size):
            chunk = content[i:i+chunk_size]
            chunks.append(chunk)
        
        for i, chunk in enumerate(chunks[:6]):  # Limit to 6 chunks
            chunk_lines = chunk.strip().split('\n')
            chunk_summary = '\n'.join(chunk_lines[:3])
            lines.append(f"**Chunk {i+1}** ({len(chunk)} words)")
            lines.append(f"- Focus on: {chunk_summary}")
            lines.append("")
        
        # Add section-based chunking if speech has structure
        if len(self.analysis['sections']) >= 3:
            lines.append("")
            lines.append("## 📌 Section-Based Chunking")
            lines.append("")
            for i, section in enumerate(self.analysis['sections'][:5]):
                lines.append(f"**{section['title']}**")
                lines.append(f"- Memorize these {section['line_count']} key points")
                for j, point in enumerate(section['points'][:2]):
                    lines.append(f"  • {point}")
            lines.append("")
        
        return lines
    
    def _generate_memorization_tips(self) -> List[str]:
        """Generate speech memorization tips."""
        lines = []
        lines.append("## 💡 Memorization Tips")
        lines.append("")
        lines.append("Follow these strategies to memorize your speech effectively:")
        lines.append("")
        
        tips = [
            ("**1. Understand First**", "Don't just memorize words. Understand the main ideas and logic behind each point."),
            ("**2. Use the Structure**", "Memorize by sections (Introduction, Body, Conclusion) rather than word-for-word."),
            ("**3. Create Mnemonics**", "Make up memorable phrases or acronyms for key points."),
            ("**4. Practice Out Loud**", "Say the speech aloud repeatedly. Hearing your own voice helps memory."),
            ("**5. Record and Review**", "Record yourself and listen to the recording. This simulates actual speaking."),
            ("**6. Chunk and Connect**", "Break into 5-minute chunks and connect each chunk to the previous one."),
            ("**7. Visualize**", "Create mental images for key concepts. The brain remembers pictures better than words."),
            ("**8. Teach Someone**", "Explain your speech to a friend or imagine teaching an audience."),
            ("**9. Sleep on It**", "Listen to your speech before sleep, and again after waking up."),
            ("**10. Stay Calm**", "Get plenty of rest before your speech. A relaxed brain memorizes better."),
            ("**11. Have Notes**", "It's okay to have cue cards or a brief outline as backup."),
            ("**12. Focus on Flow**", "Memorize transitions between sections to maintain natural flow."),
        ]
        
        for tip in tips:
            lines.append(f"{tip[0]}")
            lines.append(f"{tip[1]}")
            lines.append("")
        
        return lines
    
    def _generate_practice_questions(self) -> List[str]:
        """Generate practice questions for speech preparation."""
        lines = []
        lines.append("## ❓ Practice Questions")
        lines.append("")
        lines.append("Use these questions to test your speech preparation:")
        lines.append("")
        
        questions = [
            "What is the main message I'm trying to convey?",
            "Can I explain my opening statement without notes?",
            "Do I have 3 clear main points in my body?",
            "What's my call to action or final message?",
            "If I had to cut one section, which would it be?"
        ]
        
        for q in questions[:len(self.analysis['sections']) + 2]:
            lines.append(f"- {q}")
        
        lines.append("")
        lines.append("**Self-Test:** Answer these questions from memory before checking notes.")
        lines.append("")
        
        return lines
    
    def generate_flashcards(self) -> List[Dict[str, str]]:
        """
        Generate flashcards from speech content.
        
        Returns:
            List of flashcard dictionaries with front and back
        """
        flashcards = []
        lines = self.content.split('\n')
        current_card = None
        
        for line in lines:
            line = line.strip()
            
            # Skip headers
            if line.startswith(('#', '##', '###')):
                if current_card:
                    flashcards.append({
                        "id": f"sf-{len(flashcards)}",
                        "front": f"Section: {current_card['section']}",
                        "back": " ".join(current_card['points']),
                        "question": f"Recall: {current_card['section']}"
                    })
                current_card = None
            elif current_card:
                current_card['points'].append(line)
            elif line and not line.startswith('#'):
                current_card = {
                    "section": "General Content",
                    "points": [line]
                }
        
        # Don't forget the last section
        if current_card:
            flashcards.append({
                "id": f"sf-{len(flashcards)}",
                "front": f"Section: {current_card['section']}",
                "back": " ".join(current_card['points']),
                "question": f"Recall: {current_card['section']}"
            })
        
        return flashcards[:15]  # Limit to 15 cards
    
    def generate_practice_questions_from_content(self) -> List[Dict[str, Any]]:
        """
        Generate practice questions from speech content.
        
        Returns:
            List of question dictionaries
        """
        import re
        questions = []
        
        # Extract key concepts
        concepts = []
        lines = self.content.split('\n')
        
        for line in lines:
            line = line.strip()
            # Find bold text or important phrases
            match = re.search(r'\*\*([^\*]+?)\*\*', line)
            if match:
                concepts.append(match.group(1).strip())
            
            # Find definitions
            match = re.search(r'(\w+(?:\s+\w+)?)\s*[:=]\s*(.+?)(?=\n\d+\.|\Z)', line)
            if match:
                term = match.group(1).strip()
                if len(term) > 3:
                    concepts.append(term)
        
        # Generate questions from concepts
        for i, concept in enumerate(concepts[:8]):
            questions.append({
                "id": f"spq-{i}",
                "type": "short_answer",
                "question": f"What is {concept}? How does it relate to my speech?",
                "answer": concept,
                "explanation": f"See speech content for explanation of {concept}"
            })
        
        # Add structure questions
        questions.append({
            "id": "structure-1",
            "type": "short_answer",
            "question": "What is the main purpose of my speech?",
            "answer": "See introduction of speech",
            "explanation": "The opening should clearly state the speech purpose"
        })
        
        questions.append({
            "id": "structure-2",
            "type": "short_answer",
            "question": "How many main points does my speech have?",
            "answer": f"{len(self.analysis['sections'])}",
            "explanation": "Each section represents a main point"
        })
        
        return questions
    
    def create_summary(self) -> str:
        """
        Create a summary of the speech content.
        
        Returns:
            Summary text
        """
        lines = []
        lines.append("## 📝 Speech Summary")
        lines.append("")
        
        # Extract main sections
        sections = self.analysis['sections']
        
        for section in sections[:5]:
            section_text = " ".join(section['points'][:3])
            lines.append(f"**{section['title']}:** {section_text}")
        
        return '\n'.join(lines)
    
    def analyze_for_mcp(self) -> Dict[str, Any]:
        """
        Prepare analysis for MCP tool calls.
        
        Returns:
            Dictionary with commands for MCP tools
        """
        return {
            "commands": [
                {
                    "tool": "write_file",
                    "params": {
                        "path": "speech.md",
                        "content": self.guide
                    }
                },
                {
                    "tool": "write_file",
                    "params": {
                        "path": "speech_draft.txt",
                        "content": self.content
                    }
                }
            ]
        }
    
    def save_flashcards(self, filepath: str) -> str:
        """
        Save flashcards to a file in a format suitable for import.
        
        Args:
            filepath: Path to save flashcards
            
        Returns:
            File path
        """
        import os
        
        lines = []
        for card in self.generate_flashcards():
            lines.append(f"### {card['id']}")
            lines.append(f"**Front:** {card['front']}")
            lines.append(f"**Back:** {card['back']}")
            lines.append(f"**Question:** {card['question']}")
            lines.append("")
        
        content = '\n'.join(lines)
        
        with open(filepath, 'w') as f:
            f.write(content)
        
        return filepath


# Export for use
if __name__ == "__main__":
    # Example usage
    sample_speech = """
    ## Introduction
    
    Good morning, ladies and gentlemen. Thank you for being here today.
    I'm honored to speak about the importance of lifelong learning.
    
    ## The Value of Continuous Education
    
    In today's rapidly changing world, the ability to learn continuously is essential.
    Technology advances quickly, and skills become outdated fast.
    Those who keep learning stay competitive in their careers.
    
    ## Practical Steps
    
    There are several ways to embrace lifelong learning:
    - Read books and articles on topics that interest you
    - Take online courses and workshops
    - Seek mentorship from experienced professionals
    - Apply what you learn in real situations
    
    ## Conclusion
    
    Remember, your education doesn't end when you leave school.
    Keep curious, keep learning, and keep growing.
    Thank you for your attention.
    """
    
    speech_guide = SpeechEngine(sample_speech)
    
    print("=== SPEECH MEMORIZATION GUIDE ===\n")
    print(speech_guide.guide)