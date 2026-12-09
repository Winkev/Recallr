#!/usr/bin/env python3
"""
Study Plan Engine - Generates personalized study plans.
Wraps study_tool.py generate_study_plan() function.
"""

import re
from datetime import datetime
from typing import List, Dict, Any, Optional


class PlanEngine:
    """
    Engine for generating personalized study plans.
    
    Features:
    - Goal-based plan generation (exam, quiz, presentation, etc.)
    - Flexible duration planning (number of days)
    - Focus area customization
    - Task suggestions based on content type
    - Study tips and best practices
    
    Plan types:
    - Exam/Quiz preparation schedule
    - Speech/presentation practice plan
    - General study schedule
    - Skill development plan
    """
    
    def __init__(self, task_types: List[str], materials: List[str], 
                 num_days: int = 7, goal: str = "exam", 
                 focus: str = "") -> "PlanEngine":
        """
        Initialize study plan engine.
        
        Args:
            task_types: List of task types to include (flashcards, quiz, speech, etc.)
            materials: List of material names (file names)
            num_days: Number of days for the plan
            goal: Study goal (exam, quiz, presentation, etc.)
            focus: Specific focus areas (optional)
        """
        self.task_types = task_types
        self.materials = materials
        self.num_days = num_days
        self.goal = goal
        self.focus = focus
        
        self.plan = self._generate_plan()
    
    def _generate_plan(self) -> str:
        """
        Generate the complete study plan based on parameters.
        
        Returns:
            Formatted study plan as string
        """
        lines = []
        lines.append("# 📅 Study Plan")
        lines.append("")
        lines.append(f"**Goal:** {self.goal.title()}")
        lines.append(f"**Duration:** {self.num_days} days")
        lines.append(f"**Focus Areas:** {', '.join(self.focus.split(',')[:5]) if self.focus else 'All topics'}")
        lines.append(f"**Created:** {datetime.now().strftime('%B %d, %Y')}")
        lines.append("---")
        lines.append("")
        
        if not self.task_types or len(self.task_types) == 0:
            lines.extend(self._generate_general_schedule())
        else:
            goal_lower = self.goal.lower()
            
            if goal_lower in ["exam", "quiz", "test", "assessment"]:
                lines.extend(self._generate_exam_plan())
            elif goal_lower in ["presentation", "speech"]:
                lines.extend(self._generate_presentation_plan())
            elif goal_lower in ["skill", "project", "creative"]:
                lines.extend(self._generate_skill_plan())
            else:
                lines.extend(self._generate_general_schedule())
        
        lines.append("")
        lines.append("---")
        lines.append("")
        lines.extend(self._add_study_tips())
        
        return '\n'.join(lines)
    
    def _generate_general_schedule(self) -> List[str]:
        """Generate a general daily study schedule."""
        lines = []
        lines.append("## 📚 Daily Study Schedule")
        lines.append("")
        
        tasks = ["Study content", "Take notes", "Practice with quiz", "Review"]
        
        for i in range(1, self.num_days + 1):
            lines.append(f"### Day {i}")
            lines.append("")
            
            # Rotate tasks based on day
            if i <= 3:
                lines.append("- **Read** new content")
                lines.append("- **Take** detailed notes")
                lines.append("- **Review** previous material")
            elif i <= 5:
                lines.append("- **Complete** practice questions")
                lines.append("- **Review** incorrect answers")
                lines.append("- **Create** flashcards from key concepts")
            elif i <= 7:
                lines.append("- **Self-test** with quiz")
                lines.append("- **Review** weak areas")
                lines.append("- **Simulate** exam conditions")
            else:
                lines.append("- **Review** entire material")
                lines.append("- **Final practice** quiz")
                lines.append("- **Rest and prepare**")
            
            lines.append("")
        
        return lines
    
    def _generate_exam_plan(self) -> List[str]:
        """Generate exam preparation plan."""
        lines = []
        lines.append("## 🎯 Exam Preparation Schedule")
        lines.append("")
        
        if self.materials:
            lines.append("### 📖 Study Material Review")
            lines.append("")
            
            for i, material in enumerate(self.materials[:4], 1):
                lines.append(f"#### Day {i}: {material}")
                lines.append("")
                lines.append("- **Morning (25 min):** Read {material} section 1-2")
                lines.append("- **Mid-day (25 min):** Take notes on key points")
                lines.append("- **Afternoon (25 min):** Practice questions from material")
                lines.append("- **Evening (25 min):** Review incorrect answers")
                lines.append("")
        else:
            lines.append("### 📖 Study Material Review")
            lines.append("")
            lines.append("- **Days 1-3:** Read and understand all content")
            lines.append("  - Focus on understanding, not memorizing")
            lines.append("  - Create detailed notes")
            lines.append("  - Highlight key concepts")
            lines.append("")
            lines.append("- **Days 4-6:** Active practice")
            lines.append("  - Generate flashcards from material")
            lines.append("  - Complete practice quizzes")
            lines.append("  - Review and refine understanding")
            lines.append("")
        
        lines.append("### 📋 Exam Preparation (Final Day)")
        lines.append("")
        lines.append(f"**Day {self.num_days}:** Final Review")
        lines.append("")
        lines.append("- **Morning:** Review all notes and flashcards")
        lines.append("- **Afternoon:** Take full practice exam")
        lines.append("- **Evening:** Review mistakes and weak areas")
        lines.append("")
        lines.append("**Final Tips:**")
        lines.append("- Get a good night's sleep before the exam")
        lines.append("- Arrive early on exam day")
        lines.append("- Read all questions carefully before answering")
        lines.append("- Manage your time wisely during the exam")
        lines.append("")
        
        return lines
    
    def _generate_presentation_plan(self) -> List[str]:
        """Generate presentation/speech practice plan."""
        lines = []
        lines.append("## 🎤 Presentation Practice Schedule")
        lines.append("")
        
        num_days = self.num_days
        
        if num_days <= 3:
            lines.append("### Days 1-2: Foundation Building")
            lines.append("")
            lines.append("- **Day 1: Deep Understanding**")
            lines.append("  - Read material thoroughly (2-3 times)")
            lines.append("  - Take detailed notes on key points")
            lines.append("  - Identify main arguments and evidence")
            lines.append("  - Understand the 'why' behind each point")
            lines.append("")
            lines.append("- **Day 2: Structure Development**")
            lines.append("  - Create outline with clear sections")
            lines.append("  - Develop introduction (hook, purpose, preview)")
            lines.append("  - Develop body points with supporting evidence")
            lines.append("  - Create conclusion (summary, call to action)")
            lines.append("")
        elif num_days <= 5:
            lines.append("### Days 1-3: Foundation & Structure")
            lines.append("- **Day 1: Deep Understanding**")
            lines.append("  - Read material thoroughly")
            lines.append("  - Create detailed concept map")
            lines.append("")
            lines.append("### Days 2-3: Outline Development")
            lines.append("  - Develop speech outline with clear sections")
            lines.append("  - Draft full content for each section")
            lines.append("  - Create introduction and conclusion")
            lines.append("")
            
            lines.append("### Days 4-5: Memorization & Practice")
            lines.append("  - **Day 4: Learn with Notes**")
            lines.append("    - Practice with your outline and notes")
            lines.append("    - Focus on smooth transitions between points")
            lines.append("    - Record and review your practice")
            lines.append("")
            lines.append("  - **Day 5: Memorize Structure**")
            lines.append("    - Memorize your outline (not full text)")
            lines.append("    - Practice delivering from outline")
            lines.append("    - Record and critique your delivery")
            lines.append("")
        elif num_days <= 7:
            lines.append("### Days 1-2: Foundation")
            lines.append("- Read and understand material deeply")
            lines.append("- Create detailed notes")
            lines.append("")
            lines.append("### Days 3-4: Structure")
            lines.append("- Develop comprehensive outline")
            lines.append("- Draft full content")
            lines.append("- Practice with notes")
            lines.append("")
            lines.append("### Days 5-7: Memorization & Polish")
            lines.append("- **Days 5-6: Memorize**")
            lines.append("  - Practice from memory daily")
            lines.append("  - Record and review daily")
            lines.append("  - Focus on smooth delivery")
            lines.append("")
            lines.append("- **Day 7: Final Polish**")
            lines.append("  - Full rehearsal with timing")
            lines.append("  - Practice with audience if possible")
            lines.append("  - Refine based on feedback")
            lines.append("")
        else:
            lines.append("### Days 1-3: Foundation")
            lines.append("- Read material 3 times with increasing detail")
            lines.append("- Create detailed concept notes")
            lines.append("- Draft comprehensive outline")
            lines.append("")
            lines.append("### Days 4-6: Drafting & Initial Practice")
            lines.append("- Develop full speech content")
            lines.append("- Practice multiple times with notes")
            lines.append("- Get initial feedback")
            lines.append("- Revise based on feedback")
            lines.append("")
            lines.append("### Days 7-9: Memorization")
            lines.append("- Memorize speech with notes")
            lines.append("- Practice daily")
            lines.append("- Record and review")
            lines.append("- Eliminate filler words and notes dependency")
            lines.append("")
            lines.append("### Days 10+: Polish & Rehearse")
            lines.append("- Full dress rehearsal multiple times")
            lines.append("- Practice delivery, pacing, and gestures")
            lines.append("- Get final feedback")
            lines.append("- Prepare for Q&A (if applicable)")
            lines.append("")
        
        lines.append("### 🎯 Daily Practice Routine")
        lines.append("")
        lines.append("For each practice day:")
        lines.append("- Practice aloud (speaking helps memory)")
        lines.append("- Record yourself (review your delivery)")
        lines.append("- Time yourself (watch for pacing issues)")
        lines.append("- Focus on one section per session (don't try to memorize all at once)")
        lines.append("- Use the 'teaching method' - explain concepts to an imaginary audience")
        lines.append("")
        
        lines.append("### 💡 Memorization Techniques")
        lines.append("")
        lines.append("- **Chunking:** Break speech into 3-5 minute sections")
        lines.append("- **Story Method:** Create a story connecting key points")
        lines.append("- **Visual Cues:** Associate images with key concepts")
        lines.append("- **Location Method:** Associate points with locations in a familiar space")
        lines.append("- **Mnemonics:** Create memorable phrases or acronyms")
        lines.append("")
        
        lines.append("### 📝 Practice Checklist")
        lines.append("")
        lines.append("- [ ] Introduction clearly states purpose")
        lines.append("- [ ] All key points supported with evidence")
        lines.append("- [ ] Smooth transitions between sections")
        lines.append("- [ ] Clear conclusion with call to action")
        lines.append("- [ ] Timing is within limit (aim for 10% buffer)")
        lines.append("- [ ] No filler words (um, ah, like)")
        lines.append("- [ ] Body language practiced")
        lines.append("- [ ] Practice in front of mirror or audience")
        lines.append("")
        
        return lines
    
    def _generate_skill_plan(self) -> List[str]:
        """Generate skill/project development plan."""
        lines = []
        lines.append("## 🛠️ Skill Development Plan")
        lines.append("")
        
        lines.append("### Understanding the Learning Goals")
        lines.append("")
        lines.append(f"**Primary Goal:** {self.goal.title()}")
        lines.append(f"**Focus Areas:** {self.focus or 'All relevant topics'}")
        lines.append("")
        
        lines.append("### 📅 Learning Schedule")
        lines.append("")
        
        for i in range(1, self.num_days + 1):
            lines.append(f"### Day {i}")
            lines.append("")
            
            # Progressive learning
            if i <= 2:
                lines.append("#### Phase 1: Foundation")
                lines.append("- Read through all material")
                lines.append("- Take comprehensive notes")
                lines.append("- Identify key concepts")
                lines.append("")
                lines.append("  Your focus today: Understanding, not memorization")
            elif i <= 4:
                lines.append("#### Phase 2: Active Learning")
                lines.append("- Study concepts in detail")
                lines.append("- Create practice examples")
                lines.append("- Attempt problems/questions")
                lines.append("")
                lines.append("  Your focus today: Application and practice")
            elif i <= 6:
                lines.append("#### Phase 3: Mastery")
                lines.append("- Review weak areas")
                lines.append("- Practice under timed conditions")
                lines.append("- Teach concepts to yourself (Feynman technique)")
                lines.append("")
                lines.append("  Your focus today: Refined understanding")
            else:
                lines.append("#### Phase 4: Final Preparation")
                lines.append("- Full practice session")
                lines.append("- Review all material")
                lines.append("- Prepare questions you might have")
                lines.append("")
                lines.append("  Your focus today: Confidence building")
            
            lines.append("")
        
        lines.append("### 🎯 Progression Tips")
        lines.append("")
        lines.append("- **Day 1-2:** Don't rush. Make sure you understand every detail.")
        lines.append("- **Day 3-4:** This is where the real work happens. Practice deliberately.")
        lines.append("- **Day 5-6:** Focus on what you got wrong. That's where the learning is.")
        lines.append("- **Day 7+:** Build confidence. You've got this!")
        lines.append("")
        
        lines.append("### 📊 Self-Check Questions")
        lines.append("")
        lines.append("At the end of each day, ask yourself:")
        lines.append("- Did I actually understand this, or just recognize it?")
        lines.append("- Can I explain this to someone else?")
        lines.append("- What part still feels unclear?")
        lines.append("- What did I get right that I'm most proud of?")
        lines.append("")
        
        lines.append("### 🚨 If You Fall Behind")
        lines.append("")
        lines.append("- Don't panic! Focus on understanding over memorization.")
        lines.append("- Skip details you can easily re-read later.")
        lines.append("- Ask for help - there's no shame in needing assistance.")
        lines.append("- Extend your timeline if needed. Better to know less and understand well.")
        lines.append("")
        
        return lines
    
    def _add_study_tips(self) -> List[str]:
        """Add general study tips to the plan."""
        tips = [
            ("**📖 Active Reading:**", "Don't just passively read. Engage with the material. Ask questions, make connections."),
            ("**📝 Note-Taking:**", "Create your own notes in your own words. Don't copy-paste. Use diagrams and mind maps when possible."),
            ("**🎯 Active Recall:**", "Test yourself instead of re-reading. Close your book and try to remember. This is more effective!"),
            ("**⏰ Spaced Repetition:**", "Review material at increasing intervals (1 day, 3 days, 1 week, 1 month). This moves info to long-term memory."),
            ("**⏱️ Pomodoro Technique:**", "Study in 25-minute focused bursts with 5-minute breaks. 4 cycles = 1 long break. Prevents burnout!"),
            ("**🗣️ Teach It:**", "The Feynman technique. Explain concepts as if teaching a beginner. Reveals gaps in understanding."),
            ("**💡 Make Connections:**", "Link new concepts to things you already know. The brain loves patterns and associations."),
            ("**🧠 Sleep On It:**", "Sleep consolidates memory. Review before bed and you'll retain more when you wake up."),
            ("**🚶 Move Your Brain:**", "Take breaks that actually rest your brain. Walk, stretch, don't scroll through phone."),
            ("**🎭 Practice Delivery:**", "If preparing a presentation, practice speaking. Out loud. Multiple times. Record yourself."),
            ("**🤔 Focus on Understanding:**", "Don't memorize without understanding. Understanding makes memorization easier and more effective."),
        ]
        
        lines = []
        lines.append("## 💡 Pro Study Tips")
        lines.append("")
        
        for tip in tips:
            lines.append(f"{tip[0]}")
            lines.append(f"{tip[1]}")
            lines.append("")
        
        return lines
    
    def adjust_for_materials(self, materials: List[str]) -> "PlanEngine":
        """
        Adjust plan based on available materials.
        
        Args:
            materials: List of material names to include
            
        Returns:
            Self (updates plan with materials)
        """
        self.materials = materials
        self.plan = self._generate_plan()
        return self
    
    def set_duration(self, days: int) -> "PlanEngine":
        """
        Set the study plan duration.
        
        Args:
            days: Number of days for the plan
            
        Returns:
            Self (updates plan with new duration)
        """
        self.num_days = days
        self.plan = self._generate_plan()
        return self
    
    def set_goal(self, goal: str) -> "PlanEngine":
        """
        Set the study goal.
        
        Args:
            goal: Goal type (exam, quiz, presentation, etc.)
            
        Returns:
            Self (updates plan with new goal)
        """
        self.goal = goal
        self.plan = self._generate_plan()
        return self
    
    def to_markdown(self) -> str:
        """
        Get plan in markdown format.
        
        Returns:
            Markdown formatted plan string
        """
        return self.plan
    
    def to_html(self) -> str:
        """
        Convert plan to HTML for web display.
        
        Returns:
            HTML formatted plan string
        """
        from datetime import datetime
        
        # Convert to calendar format
        start_date = datetime.now()
        
        html = """
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Study Plan</title>
            <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body {
                    background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4c1d95 100%);
                    min-height: 100vh;
                    padding: 40px 20px;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                }
                .study-plan {
                    max-width: 1000px;
                    margin: 0 auto;
                    background: rgba(255, 255, 255, 0.95);
                    border-radius: 20px;
                    padding: 50px;
                    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
                }
                .plan-header {
                    text-align: center;
                    margin-bottom: 40px;
                    padding: 30px;
                    background: linear-gradient(135deg, #7c3aed 0%, #a78bfa 100%);
                    border-radius: 15px;
                    color: white;
                }
                .plan-header h1 {
                    font-size: 32px;
                    margin-bottom: 15px;
                    text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
                }
                .plan-header .meta {
                    display: flex;
                    gap: 30px;
                    justify-content: center;
                    margin-top: 15px;
                    font-size: 16px;
                    opacity: 0.95;
                }
                .plan-grid {
                    display: grid;
                    gap: 20px;
                    margin-top: 30px;
                }
                .day-card {
                    background: linear-gradient(135deg, rgba(124, 58, 237, 0.1) 0%, rgba(167, 139, 246, 0.15) 100%);
                    border: 2px solid rgba(124, 58, 237, 0.3);
                    border-radius: 12px;
                    padding: 25px;
                    transition: all 0.3s ease;
                }
                .day-card:hover {
                    transform: translateY(-5px);
                    box-shadow: 0 10px 30px rgba(124, 58, 237, 0.2);
                    border-color: #8b5cf6;
                }
                .day-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 15px;
                    padding-bottom: 15px;
                    border-bottom: 2px solid rgba(124, 58, 237, 0.4);
                }
                .day-title {
                    font-size: 20px;
                    font-weight: 700;
                    color: #7c3aed;
                }
                .day-phase {
                    font-size: 12px;
                    padding: 5px 12px;
                    background: rgba(124, 58, 237, 0.2);
                    border-radius: 20px;
                    color: #7c3aed;
                    font-weight: 600;
                }
                .day-tasks {
                    list-style: none;
                    padding: 0;
                }
                .day-tasks li {
                    padding: 8px 0;
                    padding-left: 25px;
                    position: relative;
                    color: #374151;
                    font-size: 15px;
                }
                .day-tasks li::before {
                    content: "✓";
                    position: absolute;
                    left: 0;
                    color: #10b981;
                    font-weight: bold;
                    font-size: 18px;
                }
                .tips-section {
                    margin-top: 40px;
                    padding: 30px;
                    background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
                    border-radius: 15px;
                    border: 2px solid #6ee7b7;
                }
                .tips-section h2 {
                    color: #059669;
                    margin-bottom: 20px;
                }
                .tips-list {
                    list-style: none;
                    padding: 0;
                }
                .tips-list li {
                    padding: 12px 15px;
                    margin: 8px 0;
                    background: rgba(5, 150, 105, 0.05);
                    border-radius: 8px;
                    color: #166534;
                    font-size: 15px;
                }
            </style>
        </head>
        <body>
            <div class="study-plan">
                <div class="plan-header">
                    <h1>📅 {title}</h1>
                    <div class="meta">
                        <span><strong>Duration:</strong> {days} days</span>
                        <span><strong>Goal:</strong> {goal}</span>
                        <span><strong>Created:</strong> {date}</span>
                    </div>
                </div>
                <div class="plan-grid">
                    {days_content}
                </div>
                <div class="tips-section">
                    <h2>💡 Pro Study Tips</h2>
                    <ul class="tips-list">
                        {tips_content}
                    </ul>
                </div>
            </div>
        </body>
        </html>
        """
        
        # Generate days content
        days_content = ""
        for i, task in enumerate(self.task_types[:self.num_days * 2] if self.task_types else ["Daily review"]):
            days_content += f"""
            <div class="day-card">
                <div class="day-header">
                    <div class="day-title">Day {i + 1}</div>
                    <div class="day-phase">{task}</div>
                </div>
                <ul class="day-tasks">
                    <li>Review materials</li>
                    <li>Practice concepts</li>
                    <li>Take notes</li>
                </ul>
            </div>
            """
        
        # Generate tips content
        tips_content = ""
        for tip in [
            "Active Recall: Test yourself instead of re-reading",
            "Spaced Repetition: Review at 1, 3, 7 day intervals",
            "Pomodoro Technique: 25 min study, 5 min break",
            "Sleep: Review material before sleeping for better retention"
        ]:
            tips_content += f"<li>{tip}</li>\n"
        
        return html.format(
            title=f"Study Plan: {self.goal.title()}",
            days=self.num_days,
            goal=self.goal.title(),
            date=datetime.now().strftime("%B %d, %Y %I:%M %p"),
            days_content=days_content,
            tips_content=tips_content
        )


# Export for use
if __name__ == "__main__":
    # Example usage
    plan = PlanEngine(
        task_types=["flashcards", "quiz"],
        materials=["study_materials"],
        num_days=7,
        goal="exam"
    )
    
    print("=== STUDY PLAN ===\n")
    print(plan.plan)