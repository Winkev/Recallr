# Recallr

Recallr is a local study tool. Upload your notes and it generates flashcards, quizzes, study sheets, speech-memorization guides and study plans. It uses a local AI model (Qwen3.5-9B) when one is available, and falls back to a built-in rules engine when it isn't.

## Features

- **Flashcards:** generated from your notes, with duplicate fronts removed.
- **Quizzes:** multiple choice, short answer and matching.
- **Study sheets:** organized notes with key concepts.
- **Speech mode:** a guide for structuring and memorizing a presentation.
- **Study plans:** a day-by-day plan for a goal such as exam prep or project work.
- **AI with fallback:** if the AI call fails, the rules engine generates the content instead.

## Tech Stack

- Backend: Python, Flask
- Frontend: HTML, CSS, vanilla JavaScript
- AI: Qwen3.5-9B through an OpenAI-compatible `/chat/completions` endpoint (Bionic)
- Fallback: rule-based engines in `engines/`

## Project Structure

```
Recallr/
├── server.py            # Flask app and API routes
├── ai_client.py         # AI calls: chat, ai_flashcards, ai_quiz, ...
├── engines/
│   ├── flashcard.py     # FlashcardEngine (rules-based)
│   ├── quiz.py          # QuizEngine (rules-based)
│   └── ...              # Study sheet, speech and plan engines
├── index.html           # Main page
├── main.css             # Styles
├── task-handler.js      # UI logic, QuizPlayer, quiz type selection
├── flashcard-engine.js  # Flashcard UI
└── quiz-engine.js       # Quiz UI
```

## Getting Started

### Requirements

- Python 3.9 or newer
- A local or hosted model with an OpenAI-compatible API (optional)

### Install

```bash
git clone <your-repo-url>
cd Recallr
python -m venv venv
source venv/bin/activate
pip install flask requests
```

### Configure the AI (optional)

Open `ai_client.py` and set `BASE_URL`, `API_KEY` and `MODEL` to match your server. If the AI isn't configured or a call fails, Recallr uses the rules engine instead.

### Run

```bash
python server.py
```

Open http://localhost:5000 in your browser.

## Usage

1. Upload `.txt`, `.md`, `.py`, `.js` or `.json` files, or drag and drop them.
2. Choose a task: Flashcards, Quiz, Study Sheet, Speech or Study Plan.
3. Pick a file and generate.
4. For quizzes, choose Multiple Choice, Short Answer or Matching first.

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| POST | `/api/upload` | Upload files |
| POST | `/api/analyze` | Analyze uploaded content |
| POST | `/api/flashcards` | Generate flashcards (`num_cards`) |
| POST | `/api/quiz` | Generate a quiz (`question_type`, `num_questions`) |
| POST | `/api/study-sheet` | Generate a study sheet |
| POST | `/api/speech` | Generate a speech guide |
| POST | `/api/plan` | Generate a study plan (`goal`, `days`, `focus`) |
| GET | `/api/files` | List workspace files |
| GET | `/api/file/<filename>` | Get file content |
| POST | `/api/clear` | Clear all uploads and state |
| POST | `/api/upload-from-workspace/<filename>` | Load a workspace file |

## Troubleshooting

- **"AI flashcards failed, using rules engine":** the terminal line names the cause. A common one is an outdated `chat()` function in `ai_client.py`.
- **Model returns no text:** thinking may have used all the tokens. Turn thinking off in Bionic or raise `max_tokens`.
- **Changes don't appear:** restart Flask and hard-refresh the browser with Cmd+Shift+R.

## Credits

Built with Qwen3.5-9B by the Qwen Team and Perplexity AI.
