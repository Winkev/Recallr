# 🎓 Study Tool - Your AI Study Assistant

A helpful study tool designed to help students learn more effectively by providing guided assistance rather than completing tasks for them.

## 📖 What It Does

The study tool analyzes your study materials and helps you with:

### 1. **Summarize Content**
   - Creates concise summaries of your study materials
   - Extracts key points and main concepts
   - Helps you focus on what's important

### 2. **Create Flashcards**
   - Automatically generates flashcards from your materials
   - Extracts key terms and definitions
   - Creates front/back card format for effective memorization

### 3. **Generate Practice Questions**
   - Multiple choice questions with explanations
   - Short answer questions
   - Matching exercises
   - Helps you test your understanding

### 4. **Study Sheets/Notes**
   - Creates organized study guides
   - Extracts and structures important information
   - Includes study tips and techniques

### 5. **Speech Memorization Help**
   - Analyzes speech/presentation content
   - Suggests structure and organization
   - Provides memorization strategies
   - Creates practice tips

## 🚀 How to Use

### Running the Study Tool

```bash
cd "DH201 - Final Project"
python study_tool.py
```

### Usage Scenarios

#### For Quizzes/Tests:
```
Input: "Help me study for biology quiz on photosynthesis"
```

#### For Memorization:
```
Input: "Create flashcards from my economics notes"
```

#### For Speech Preparation:
```
Input: "Help me memorize my presentation speech"
```

#### For Quick Review:
```
Input: "Summarize this article about climate change"
```

## 📊 Features

### Automatic Content Analysis
- **Identifies key concepts** from headings and bold text
- **Extracts important terms** with definitions
- **Finds potential quiz questions** embedded in content

### Flexible Output Formats
- **Study Mode**: Summary → Flashcards → Practice Questions
- **Quiz/Test Mode**: Direct question generation with answers
- **Flashcard Mode**: Card creation from content
- **Speech Mode**: Structure suggestions + memorization tips

### File Support
- `.txt` - Plain text files
- `.md` - Markdown files
- `.py` - Python files
- `.js` - JavaScript files
- `.json` - JSON files
- CSV and Excel files (for data analysis)

## 🛠️ Technical Features

### Available Tools
| Tool | Description |
|------|-------------|
| `read_file` | Read lines from text files |
| `read_file_chars` | Read text by character offset |
| `search_file_line` | Search files for terms/patterns |
| `find_files` | Find files by pattern |
| `list_dir` | List directory contents |
| `run_python` | Run Python code for analysis |
| `create_folder` | Create folders for organization |
| `write_file` | Save study materials |
| `edit_file` | Edit existing files |

### Analysis Capabilities
```python
analyze_user_request(user_query: str) -> Dict[str, Any]
```
Analyzes your request to determine:
- Task type (study, flashcards, quiz, speech, summary)
- Required content
- Priority actions to take

### Content Generation Functions
```python
create_summary(content: str) → str
create_flashcards(content: str, num_cards: int) → str
create_practice_questions(content: str, type: str, num_questions: int) → str
create_study_sheet(content: str, analysis: Dict) → str
generate_study_plan(task_type: str, materials: List[str], days: int) → str
```

## 💡 Study Tips Integrated

The tool includes built-in study advice:

### For Flashcards
- Review 5 cards per day
- Focus on cards you get wrong
- Space out reviews

### For Practice Questions
- Attempt all questions
- Review explanations thoroughly
- Repeat difficult topics

### For Speech Memorization
- Chunk content into sections
- Practice with notes first
- Gradually remove notes
- Record yourself for review

### General Study Techniques
- **Active Recall**: Test yourself constantly
- **Spaced Repetition**: Review at increasing intervals
- **Interleaving**: Mix different topics
- **Elaboration**: Connect to what you already know

## 📁 Project Structure

```
DH201 - Final Project/
├── study_tool.py          # Main study tool
├── README.md              # This file
└── study_materials/       # Optional: Example study materials
    └── sample_text.txt    # Example file
```

## 🎯 Example Session

```
============================================================
🎓 STUDY TOOL
============================================================

Choose what you'd like to do:
1. Create flashcards from study materials
2. Generate practice questions
3. Create a summary of content
4. Get help with speech memorization
5. Create a study plan
6. Upload/analyze specific files
7. General study assistance

Enter your choice (1-7): 3

🎯 Identified Task Type: summary
📁 Recommended Actions: identify_materials, analyze_content, create_summary

🔍 Scanning for materials: *
📚 Found 2 material(s)

### 📄 Processing: path/to/file1.txt

### 📄 Processing: path/to/file2.txt

📝 Creating summary...

# Study Summary

[Your summary appears here with key points...]

Would you like me to:
- Refine the summary?
- Create flashcards from this material?
- Generate practice questions?
- Create a detailed study plan?
```

## 🎓 Philosophy

**We're here to GUIDE, not do for you.**

The study tool is designed to:
1. ✅ Show you what's important
2. ✅ Help you identify key concepts
3. ✅ Create tools for self-testing
4. ✅ Provide organization and structure
5. ✅ Give you strategies for effective learning

**You do the actual learning!** The tool helps you learn more efficiently by:
- Focusing on what matters most
- Creating varied practice methods
- Organizing information logically
- Providing feedback mechanisms

## 🔄 Workflow

1. **Upload/Select Files**: Provide your study materials
2. **State Your Goal**: Tell us what you need (quiz, flashcards, etc.)
3. **Review Analysis**: Look at key concepts and structure
4. **Generate Outputs**: Get summaries, flashcards, or questions
5. **Iterate**: Refine based on your needs
6. **Create Study Plan**: Organize your learning over time

## 📝 Quick Start

1. Copy your notes/textbooks into the project folder
2. Run `python study_tool.py`
3. Tell the tool what you need help with
4. Review the generated materials
5. Use them to study effectively!

## 🎓 Study Effectively

Remember:
- **Active Learning**: Do the work yourself
- **Metacognition**: Think about how you're learning
- **Consistency**: Study regularly, even if just a little
- **Understanding**: Don't just memorize - understand concepts
- **Practice**: Apply what you learn

## 📞 Need Help?

The study tool can help you with:
- **Understanding complex topics** - Break them down
- **Preparing for exams** - Create targeted practice
- **Memorizing information** - Flashcards and quizzes
- **Delivering presentations** - Structure and delivery tips
- **Creating revision materials** - Organize and condense

---

**Happy studying! 📚✨**

Let the study tool be your guide, not your answer key. The goal is to help you learn, not just pass.