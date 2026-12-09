#!/usr/bin/env python3
"""
Study Tool - A helpful guiding aide for students to study for quizzes, tests,
and memorize speeches/scripts.

This tool analyzes study materials and creates helpful study aids including:
- Content explanations and summaries
- Practice questions (multiple choice, short answer, matching)
- Flashcards
- Study sheets/notes

The goal is to GUIDE the user, not do the work FOR them.
"""

import os
import json
import re
from datetime import datetime
from typing import List, Dict, Any, Optional
from pathlib import Path

# Available tools for the study tool
AVAILABLE_TOOLS = {
    "read_file": {
        "name": "read_file",
        "description": "Read lines from text files to review content."
    },
    "read_file_chars": {
        "name": "read_file_chars",
        "description": "Read text by character offset for precise content access."
    },
    "search_file_line": {
        "name": "search_file_line",
        "description": "Search files for specific terms or patterns."
    },
    "find_files": {
        "name": "find_files",
        "description": "Find files matching specific patterns."
    },
    "list_dir": {
        "name": "list_dir",
        "description": "List directory contents."
    },
    "run_python": {
        "name": "run_python",
        "description": "Run Python code for analysis, calculations, or content generation."
    },
    "create_folder": {
        "name": "create_folder",
        "description": "Create folders for organizing study materials."
    },
    "write_file": {
        "name": "write_file",
        "description": "Write or create files with study materials."
    },
    "edit_file": {
        "name": "edit_file",
        "description": "Edit existing files with specific changes."
    }
}


class StudyTool:
    """A comprehensive study tool that guides students through learning materials."""
    
    def __init__(self, working_dir: str = "."):
        self.working_dir = Path(working_dir)
        self.current_materials = []
        self.analyzed_content = {}
        self.study_type = None
        self.topic = None
        
    def analyze_user_request(self, user_query: str) -> Dict[str, Any]:
        """
        Analyze what the user needs and determine which tools to use.
        
        Returns a dictionary with:
        - task_type: 'study', 'quiz', 'flashcards', 'practice_questions', 'summary'
        - content_type: files to analyze
        - priority_actions: list of actions to take in order
        """
        # Simple keyword-based analysis (can be enhanced with NLP)
        query_lower = user_query.lower()
        
        task_type = "study"
        
        if any(word in query_lower for word in ["flashcard", "flash card", "cards"]):
            task_type = "flashcards"
        elif any(word in query_lower for word in ["question", "quiz", "test", "practice", "exercise"]):
            task_type = "practice_questions"
        elif any(word in query_lower for word in ["speech", "script", "presentation"]):
            task_type = "speech"
        elif any(word in query_lower for word in ["summar", "brief", "overview", "main point"]):
            task_type = "summary"
        
        # Identify content type
        content_type = "text"
        if any(ext in query_lower for ext in ["pdf", "doc", "docx", "csv", "xlsx"]):
            content_type = content_type.upper() if content_type != "code" else content_type
            
        return {
            "task_type": task_type,
            "content_type": content_type,
            "priority_actions": self._determine_actions(task_type)
        }
    
    def _determine_actions(self, task_type: str) -> List[str]:
        """Determine the sequence of actions based on task type."""
        actions = []
        
        if task_type in ["study", "flashcards", "practice_questions", "summary"]:
            actions.append("identify_materials")
            actions.append("analyze_content")
            
            if task_type == "summary":
                actions.append("create_summary")
            elif task_type == "flashcards":
                actions.append("create_flashcards")
            elif task_type == "practice_questions":
                actions.append("create_practice_questions")
            else:  # study
                actions.extend(["create_summary", "create_flashcards", "create_practice_questions"])
        elif task_type == "speech":
            actions.append("identify_materials")
            actions.append("analyze_content")
            actions.append("summarize_content")
            actions.append("suggest_structure")
            
        return actions
    
    def identify_materials(self, file_pattern: str = "*") -> List[str]:
        """Find and list available study materials."""
        print(f"\n🔍 Scanning for materials: {file_pattern}")
        
        materials = []
        if os.path.isdir(self.working_dir):
            for item in self.working_dir.iterdir():
                if item.is_file() and item.suffix in ['.txt', '.md', '.py', '.js', '.json']:
                    materials.append(str(item))
                    
        return materials
    
    def analyze_content(self, file_path: str) -> Dict[str, Any]:
        """Analyze study material and extract key information."""
        print(f"\n📖 Analyzing: {file_path}")
        
        analysis = {
            "title": self._extract_title(file_path),
            "word_count": 0,
            "structure": {},
            "key_concepts": [],
            "important_terms": [],
            "questions": []
        }
        
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()
                analysis["word_count"] = len(content.split())
                analysis["raw_content"] = content
                
                # Extract key concepts (headings, bold text, etc.)
                concepts = self._extract_concepts(content)
                analysis["key_concepts"].extend(concepts)
                
                # Extract important terms
                terms = self._extract_terms(content)
                analysis["important_terms"].extend(terms)
                
                # Extract potential quiz questions
                questions = self._extract_questions(content)
                analysis["questions"].extend(questions)
                
        except FileNotFoundError:
            print(f"⚠️ File not found: {file_path}")
            raise
            
        return analysis
    
    def _extract_title(self, file_path: str) -> str:
        """Extract title from file (first line, heading, or filename)."""
        try:
            with open(file_path, 'r') as f:
                first_line = f.readline().strip()
                if first_line:
                    return first_line
        except:
            pass
        return Path(file_path).stem
    
    def _extract_concepts(self, content: str) -> List[str]:
        """Extract key concepts from content."""
        concepts = []
        
        # Look for numbered lists
        numbered = re.findall(r'\d+\.\s+(.+?)(?=\n\d+\.|\n\w|\Z)', content)
        for item in numbered[:10]:
            concepts.append(item.strip())
            
        # Look for bold text
        bold = re.findall(r'\*\*(.+?)\*\*', content)
        for item in bold[:10]:
            if len(item.strip()) > 5:
                concepts.append(item.strip())
                
        return concepts
    
    def _extract_terms(self, content: str) -> List[str]:
        """Extract important terms/definitions."""
        terms = []
        
        # Look for term: definition patterns
        term_matches = re.findall(r'(\w+(?:\s+\w+)?)\s*[:=\-]\s*(.+?)(?=\n\d+\.|\n\w+\s*[:=\-]|\Z)', content)
        for match in term_matches[:20]:
            if len(match[0]) < 15 and len(match[1]) > 5:
                terms.append({
                    "term": match[0],
                    "definition": match[1].splitlines()[-1] if len(match[1].splitlines()) == 1 else match[1][:100]
                })
        return terms
    
    def _extract_questions(self, content: str) -> List[str]:
        """Extract question-like sentences from content."""
        questions = []
        
        # Common question patterns
        question_patterns = [
            r'\?(.+?)\n',
            r'Q:[^\n]+\nA:',
            r'question:\s*(.+)',
        ]
        
        for pattern in question_patterns:
            matches = re.findall(pattern, content, re.IGNORECASE)
            for match in matches[:5]:
                questions.append(match.strip())
        return questions
    
    def create_summary(self, content: str, max_length: int = 500) -> str:
        """Create a concise summary of the content."""
        print(f"\n📝 Creating summary...")
        
        # Simple paragraph-based summary
        paragraphs = content.split('\n\n')
        summary_parts = []
        
        for para in paragraphs[:5]:  # First 5 paragraphs
            # Keep first 2-3 sentences of each paragraph
            sentences = re.split(r'[.!?]+', para)
            summary_parts.extend(sentences[:3])
        
        summary = ' '.join(sentence.strip() + '.' for sentence in summary_parts if sentence.strip())
        
        if len(summary) > max_length:
            # Truncate to max_length words
            words = summary.split()
            summary = ' '.join(words[:max_length])
        
        return f"# Study Summary\n\n{summary}"
    
    def create_flashcards(self, content: str, num_cards: int = 10) -> str:
        """Create flashcards from content."""
        print(f"\n🎴 Creating {num_cards} flashcards...")
        
        flashcards = []
        card_count = 0
        
        # Pattern 1: Direct Q&A pairs
        qa_pattern = r'([\w\s\-]+)\??:\s*([\s\S]*?)\n((?=\w+\??:)|(?=\n\d+\.|\n$))'
        
        # Pattern 2: Definition pairs
        def_pattern = r'(\w+(?:\s+\w+)?)\s*[:=]\s*([\s\S]*?)(?=\n(?![:\-\–]\s*\w)|(?=\n\d+\.))'
        
        current_card = []
        
        for line in content.split('\n'):
            line = line.strip()
            
            # Skip if it's a heading or empty
            if not line or re.match(r'^#+\s', line):
                if current_card:
                    current_card.append(line)
                continue
            
            # Check for Q&A pattern
            if line.endswith('?'):
                if current_card and '?' not in current_card[-1]:
                    current_card.append(line)
                else:
                    if current_card:
                        flashcards.append({
                            "front": current_card[0] if '?' in current_card[0] else current_card[-1],
                            "back": ' '.join(current_card[1:]) if len(current_card) > 1 else current_card[0]
                        })
                        card_count += 1
                    current_card = []
            
            elif ':' in line or ':' in line:
                if not current_card:
                    current_card = [line]
            
            if len(flashcards) >= num_cards:
                break
        
        # Create output in a simple format
        output = "## Flashcards\n\n"
        for i, card in enumerate(flashcards[:num_cards]):
            output += f"\n### Card {i+1}\n\n**Front**:\n{card['front']}\n\n**Back**:\n{card['back']}"
        
        return output
    
    def create_practice_questions(self, content: str, question_type: str = "multiple_choice", num_questions: int = 5) -> str:
        """Create practice questions from content."""
        print(f"\n✏️ Creating {num_questions} {question_type.replace('_', ' ')} questions...")
        
        questions = []
        content_lower = content.lower()
        
        # Extract key terms for questions
        key_terms = re.findall(r'\b([A-Z][a-z]+\s+[A-Z][a-z]+)\b', content)
        key_terms = [t for t in key_terms if len(t) <= 15 and len(t) >= 3]
        
        # Generate multiple choice questions
        if question_type in ["multiple_choice", "mixed"]:
            for i, term in enumerate(key_terms[:num_questions]):
                # Create answer from content
                matches = re.findall(rf'\b{term}\b', content_lower)
                answer = matches[0] if matches else term + " definition"
                
                # Create distractors
                distractors = [t for t in key_terms if t != term and t != answer][:3]
                options = [answer] + distractors
                import random
                random.shuffle(options)
                
                questions.append({
                    "type": "multiple_choice",
                    "question": f"What is {term}? [Content-based]",
                    "options": options,
                    "answer": answer,
                    "explanation": f"The correct answer is {answer}. {term} refers to this concept in the material."
                })
        
        # Generate short answer questions
        elif question_type == "short_answer":
            concepts = self._extract_concepts(content)
            for i, concept in enumerate(concepts[:num_questions]):
                questions.append({
                    "type": "short_answer",
                    "question": f"Explain {concept}",
                    "answer": "See material for full explanation",
                    "explanation": f"This relates to key concepts in the study material."
                })
        
        return json.dumps(questions, indent=2)
    
    def create_study_sheet(self, content: str, analysis: Dict) -> str:
        """Create a comprehensive study sheet from content and analysis."""
        print(f"\n📋 Creating study sheet...")
        
        sheet = []
        
        # Title
        sheet.append(f"# Study Sheet: {analysis.get('title', 'Study Material')}\n")
        
        # Date
        sheet.append(f"**Created:** {datetime.now().strftime('%B %d, %Y')}\n")
        
        # Key Concepts
        sheet.append("## Key Concepts\n")
        for i, concept in enumerate(analysis.get('key_concepts', []), 1):
            sheet.append(f"{i}. **{concept}** - See material for details")
        sheet.append("\n")
        
        # Important Terms
        sheet.append("## Important Terms\n")
        for i, term in enumerate(analysis.get('important_terms', [])[:10], 1):
            sheet.append(f"{i}. **{term}**")
        sheet.append("\n")
        
        # Summary
        sheet.append("## Quick Summary\n")
        summary = analysis.get('raw_content', '')[:300]
        sheet.append(summary)
        sheet.append("\n")
        
        # Study Tips
        sheet.append("## Study Tips\n")
        sheet.append("• Review key concepts daily")
        sheet.append("• Practice with flashcards")
        sheet.append("• Test yourself on practice questions")
        sheet.append("• Create your own examples")
        sheet.append("\n")
        
        return '\n'.join(sheet)
    
    def generate_study_plan(self, task_type: str, materials: List[str], study_days: int = 5) -> str:
        """Generate a study plan for the user."""
        print(f"\n📅 Generating study plan...")
        
        plan_lines = ["## Study Plan\n"]
        
        if task_type in ["quiz", "test"]:
            # Quiz/Test study plan
            plan_lines.append(f"# Study for Quiz/Test\n")
            
            for material in materials[:3]:
                plan_lines.append(f"### 📖 {material}")
                plan_lines.append("- Read content")
                plan_lines.append("- Note key points")
                plan_lines.append("- Answer practice questions")
                plan_lines.append("")
            
        elif task_type == "flashcards":
            plan_lines.append("# Flashcard Study Plan\n")
            plan_lines.append("- Create flashcards from key concepts")
            plan_lines.append("- Study 5 cards per day")
            plan_lines.append("- Review incorrect cards twice daily")
            plan_lines.append("")
            
        elif task_type == "practice_questions":
            plan_lines.append("# Practice Questions Plan\n")
            plan_lines.append("- Generate practice questions")
            plan_lines.append("- Attempt all questions")
            plan_lines.append("- Review answers and explanations")
            plan_lines.append("- Repeat until comfortable")
            plan_lines.append("")
            
        elif task_type == "speech":
            plan_lines.append("# Speech Memorization Plan\n")
            plan_lines.append("### Day 1-2: Foundation")
            plan_lines.append("- Read material carefully")
            plan_lines.append("- Take detailed notes")
            plan_lines.append("- Understand main points")
            plan_lines.append("")
            plan_lines.append("### Day 3-4: Structure")
            plan_lines.append("- Outline speech structure")
            plan_lines.append("- Memorize key sections")
            plan_lines.append("- Practice with notes")
            plan_lines.append("")
            plan_lines.append("### Day 5: Polish")
            plan_lines.append("- Memorize entire speech")
            plan_lines.append("- Practice without notes")
            plan_lines.append("- Refine delivery")
        
        return '\n'.join(plan_lines)
    
    def execute(self, user_query: str) -> str:
        """
        Main execution method - analyze request and execute appropriate tools.
        """
        print("=" * 60)
        print("🎓 Study Tool - Starting Session")
        print("=" * 60)
        
        # Step 1: Analyze the user's request
        analysis = self.analyze_user_request(user_query)
        task_type = analysis['task_type']
        
        print(f"\n🎯 Identified Task Type: {task_type}")
        print(f"📁 Recommended Actions: {', '.join(analysis['priority_actions'])}")
        
        # Step 2: Identify materials to use
        if "identify_materials" in analysis['priority_actions']:
            materials = self.identify_materials()
            self.current_materials = materials
            print(f"\n📚 Found {len(materials)} material(s)")
        
        # Step 3: Process based on task type
        response = f"# Study Tool Response\n\n"
        response += f"**Your Request:** {user_query}\n\n"
        
        if task_type in ["study", "flashcards", "practice_questions"]:
            # For content-based tasks, need materials
            if not self.current_materials:
                response += "⚠️ Please provide study materials (upload files or specify file paths)\n"
                response += "Supported formats: .txt, .md, .py, .js, .json\n\n"
                return response
            
            for material in self.current_materials[:2]:  # Use up to 2 materials
                response += f"\n### 📄 Processing: {material}\n"
                analysis = self.analyze_content(material)
                
                response += f"**Title:** {analysis['title']}\n"
                response += f"**Word Count:** {analysis['word_count']}\n"
                response += f"**Key Concepts:** {len(analysis['key_concepts'])} identified\n"
                
                if analysis['key_concepts']:
                    response += "\n**Top 5 Key Concepts:**\n"
                    for i, concept in enumerate(analysis['key_concepts'][:5], 1):
                        response += f"{i}. {concept}\n"
                
                if analysis['important_terms']:
                    response += f"\n**Important Terms:** {len(analysis['important_terms'])}\n"
                    for i, term in enumerate(analysis['important_terms'][:5], 1):
                        response += f"{i}. **{term}**\n"
            
            # Generate outputs based on task type
            if task_type == "summary":
                for material in self.current_materials[:1]:
                    content = ""
                    try:
                        with open(material, 'r') as f:
                            content = f.read()
                    except:
                        pass
                    response += f"\n\n{self.create_summary(content)}"
            
            elif task_type == "flashcards":
                flashcard_content = ""
                for material in self.current_materials[:2]:
                    try:
                        with open(material, 'r') as f:
                            content = f.read()
                            flashcard_content += content + "\n"
                    except:
                        pass
                response += f"\n\n{self.create_flashcards(flashcard_content)}"
            
            elif task_type == "practice_questions":
                practice_content = ""
                for material in self.current_materials[:2]:
                    try:
                        with open(material, 'r') as f:
                            content = f.read()
                            practice_content += content + "\n"
                    except:
                        pass
                response += f"\n\n{self.create_practice_questions(practice_content, num_questions=5)}"
        
        elif task_type == "speech":
            # Speech memorization guide
            if not self.current_materials:
                response += "🎤 Speech Memorization Guide\n\n"
                response += "### Step 1: Understanding Your Content\n\n"
                response += "1. Read your speech material carefully\n"
                response += "2. Identify the key message/theme\n"
                response += "3. Note the structure (intro, body, conclusion)\n"
                response += "4. Highlight memorable quotes or phrases\n\n"
                response += "### Step 2: Organizing Your Speech\n\n"
                response += "**Recommended Structure:**\n"
                response += "```\nI. Introduction\n   - Hook/Opening statement\n   - State your main purpose\n   - Outline what you'll cover\n\nII. Body\n   - Point 1 with supporting evidence\n   - Point 2 with supporting evidence  \n   - Point 3 with supporting evidence\n   - Transition between points\n\nIII. Conclusion\n   - Restate main points\n   - Call to action / final thought\n   - Closing statement\n```\n\n### Step 3: Memorization Techniques\n\n**1. Chunking:** Break speech into 3-5 minute sections\n**2. Storytelling:** Turn points into a narrative\n**3. Emotional Connection:** Connect to personal experiences\n**4. Visualization:** Picture each section\n**5. Practice aloud:** Say it out loud multiple times\n\n### Step 4: Practice Schedule\n\n| Day | Activity |\n|-----|----------|\n| 1-2 | Read and understand, note structure |\n| 3-4 | Memorize sections with notes |\n| 5-7 | Memorize entire speech, practice delivery |\n| 8+  | Refine, add emphasis, record yourself |\n\n### Quick Tips for Delivery:\n- Breathe before speaking\n- Make eye contact\n- Use gestures naturally\n- Speak clearly and pause for emphasis\n- Practice in front of a mirror\n        \n        "
            else:
                for material in self.current_materials[:2]:
                    response += f"### 🎤 Analyzing: {material}\n"
                    response += "Would you like me to create flashcards or practice questions?\n"
            
            response += "\n### Would you like me to help with:\n- **Flashcards** for key points?\n- **Practice questions** to test your memory?\n- **Detailed summary** of the content?\n- **Structure suggestions** for organization?\n        \n        "
        
        return response
    
    def run_interactive_session(self, prompt: str = "Welcome! I'm your study assistant. Tell me what you'd like to study or what task you need help with.", 
                               initial_files: Optional[List[str]] = None):
        """Run an interactive study session with the user."""
        
        print(prompt)
        
        # If files provided, set them as initial materials
        if initial_files:
            for file in initial_files:
                if os.path.exists(file):
                    self.current_materials.append(str(Path(file).resolve()))
        
        print("\n📂 Available materials:", self.current_materials)
        print("\n" + "="*60)
        
        # For now, we'll just provide the analysis response
        # In a full implementation, this would loop for user input
        return self.execute(prompt)


def main():
    """Main entry point."""
    print("\n" + "🎓" * 20)
    print("       STUDY TOOL".center(40))
    print("🎓" * 20 + "\n")
    
    study_tool = StudyTool()
    
    print("Choose what you'd like to do:")
    print("1. Create flashcards from study materials")
    print("2. Generate practice questions")
    print("3. Create a summary of content")
    print("4. Get help with speech memorization")
    print("5. Create a study plan")
    print("6. Upload/analyze specific files")
    print("7. General study assistance")
    print()
    
    choice = input("Enter your choice (1-7): ")
    
    if choice == "1":
        user_query = "Create flashcards"
        materials = input("Enter file path or pattern: ").strip() or "study_materials"
        study_tool.current_materials = [os.path.join(study_tool.working_dir, materials)] if os.path.exists(os.path.join(study_tool.working_dir, materials)) else []
    elif choice == "2":
        user_query = "Generate practice questions"
    elif choice == "3":
        user_query = "Create summary"
    elif choice == "4":
        user_query = "Help with speech memorization"
    elif choice == "5":
        user_query = "Create study plan"
    else:
        user_query = "I need help studying"
    
    result = study_tool.execute(user_query)
    print("\n" + result)


if __name__ == "__main__":
    main()