import os
import re
import base64
import io
from pypdf import PdfReader
from docx import Document

from pathlib import Path
from datetime import datetime
from dataclasses import asdict
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from engines.flashcard import FlashcardEngine
from engines.quiz  import QuizEngine
from engines.study_sheet import StudySheetEngine
from engines.speech import SpeechEngine
from engines.plan import PlanEngine

from ai_client import (ai_configured, ai_flashcards, ai_quiz,
                       ai_study_sheet, ai_speech_guide, ai_study_plan, ai_grade_answer)


BASE_DIR = os.path.dirname(os.path.abspath(__file__))


app = Flask(__name__, static_folder=None)
CORS(app)


import sys
sys.path.append(os.path.dirname(BASE_DIR))
from helpers import (count_lines, count_words, analyze_content,
                     create_task_result, get_workspace_folder, get_file_content)
uploaded_files = []
flashcards = []
quiz_results = []
study_sheet = None
speech_guide = None
study_plan = None


# Page and static files

@app.route('/')
def index():
    return send_from_directory(BASE_DIR, 'index.html')


@app.route('/<path:path>')
def static_files(path):
    return send_from_directory(BASE_DIR, path)


# API Routes

@app.route('/api/upload', methods=['POST'])
def upload():
    """Handle file upload and return file metadata"""
    global uploaded_files

    uploaded_files = []

    data = request.get_json()
    files = data.get('files', [])

    for file_data in files:
        filename = file_data.get('name', '')
        content = file_data.get('content', '')

        ext = file_data.get('ext', 'txt')

        file_info = {
            'name': filename,
            'content': content,
            'type': file_data.get('type', 'text'),
            'ext': ext,
            'id': f"file-{len(uploaded_files)}",
            'lineCount': count_lines(content),
            'wordCount': count_words(content),
            'size': len(content),
            'contentPreview': content[:200] + "..." if len(content) > 200 else content
        }

        uploaded_files.append(file_info)

    return jsonify({
        'success': True,
        'files': uploaded_files,
        'count': len(uploaded_files),
        'totalSize': sum(len(f['content']) for f in uploaded_files)
    })


@app.route('/api/analyze', methods=['POST'])
def analyze():
    """Analyze uploaded files"""
    global uploaded_files

    if not uploaded_files:
        return jsonify({'error': 'No files uploaded'})

    data = request.get_json()
    task_type = data.get('taskType', 'summary')
    options = data.get('options', {})

    all_content = '\n\n---\n\n'.join([f['content'] for f in uploaded_files])

    analysis = analyze_content(all_content, task_type)

    result = create_task_result(analysis, task_type, options)

    return jsonify({
        'success': True,
        'identifiedType': analysis.get('recommended_task', task_type),
        'analysis': analysis,
        'result': result
    })


@app.route('/api/flashcards', methods=['POST'])
def generate_flashcards():
    """Generate interactive flashcards from uploaded files"""
    global uploaded_files


    if not uploaded_files:
        return jsonify({'error': 'No files uploaded'})


    data = request.get_json() or {}
    num_cards = data.get('num_cards', 10)


    all_content = '\n\n---\n\n'.join([f['content'] for f in uploaded_files])


    if ai_configured():
        try:
            cards = ai_flashcards(all_content, num_cards)
            if cards:
                return jsonify({
                    'success': True,
                    'flashcards': cards,
                    'count': len(cards),
                    'source': 'ai'
                })
        except Exception as e:
            print(f"AI flashcards failed, using rules engine: {e}")


    engine = FlashcardEngine(all_content, num_cards=num_cards)
    selected_cards = engine.cards[:num_cards]


    return jsonify({
        'success': True,
        'flashcards': [asdict(card) for card in selected_cards],
        'count': len(selected_cards),
        'source': 'rules'
    })


@app.route('/api/quiz', methods=['POST'])
def generate_quiz():
    """Generate quiz from uploaded files"""
    global uploaded_files

    if not uploaded_files:
        return jsonify({'error': 'No files uploaded'})

    data = request.get_json() or {}
    question_type = data.get('question_type', 'mcq')
    num_questions = data.get('num_questions', 5)

    all_content = '\n\n---\n\n'.join([f['content'] for f in uploaded_files])

    if question_type not in ('mcq', 'short_answer', 'matching'):
        question_type = 'mcq'

    if ai_configured():
        try:
            qs = ai_quiz(all_content, num_questions, question_type)
            if qs:
                return jsonify({
                    'success': True,
                    'quiz': qs,
                    'count': len(qs),
                    'questionType': question_type,
                    'source': 'ai'
                })
        except Exception as e:
            print(f"AI quiz failed, using rules engine: {e}")

    engine = QuizEngine(all_content, num_questions=num_questions, question_type=question_type)
    quiz_results = engine.questions

    return jsonify({
        'success': True,
        'quiz': [asdict(q) for q in quiz_results],
        'count': len(quiz_results),
        'questionType': question_type,
        'source': 'rules'
    })


@app.route('/api/study-sheet', methods=['POST'])
def generate_study_sheet():
    """Generate study sheet from uploaded files"""
    global uploaded_files


    if not uploaded_files:
        return jsonify({'error': 'No files uploaded'})


    all_content = '\n\n---\n\n'.join([f['content'] for f in uploaded_files])


    if ai_configured():
        if ai_configured():
            try:
                sheet = ai_study_sheet(all_content)
                if sheet and sheet.strip():
                    return jsonify({
                        'success': True,
                        'study_sheet': sheet,
                        'metadata': {'title': 'Study Sheet'},
                        'source': 'ai'
                    })
            except Exception as e:
                print(f"AI study sheet failed, using rules engine: {e}")


    engine = StudySheetEngine(all_content)
    study_sheet = engine.study_sheet


    return jsonify({
        'success': True,
        'study_sheet': study_sheet,
        'metadata': {
            'title': engine.analysis.get('title', 'Study Material'),
            'word_count': engine.analysis.get('word_count', 0),
            'key_concepts': engine.analysis.get('key_concepts', [])
        },
        'source': 'rules'
    })


@app.route('/api/speech', methods=['POST'])
def generate_speech():
    """Generate speech memorization guide from uploaded files"""
    global uploaded_files


    if not uploaded_files:
        return jsonify({'error': 'No files uploaded'})


    all_content = '\n\n---\n\n'.join([f['content'] for f in uploaded_files])


    if ai_configured():
        try:
            return jsonify({
                'success': True,
                'speech_guide': ai_speech_guide(all_content),
                'metadata': {'title': 'Speech'},
                'source': 'ai'
            })
        except Exception as e:
            print(f"AI speech guide failed, using rules engine: {e}")


    engine = SpeechEngine(all_content)
    speech_guide = engine.guide


    return jsonify({
        'success': True,
        'speech_guide': speech_guide,
        'metadata': {
            'title': engine.analysis.get('title', 'Speech'),
            'sections': engine.analysis.get('sections', [])
        },
        'source': 'rules'
    })


@app.route('/api/plan', methods=['POST'])
def generate_plan():
    """Generate study plan from uploaded files"""
    global uploaded_files


    if not uploaded_files:
        return jsonify({'error': 'No files uploaded'})


    data = request.get_json() or {}
    goal = data.get('goal', 'exam')
    try:
        num_days = max(1, min(int(data.get('days', 7)), 30))
    except (TypeError, ValueError):
        num_days = 7
    focus = data.get('focus', '')


    all_content = '\n\n---\n\n'.join([f['content'] for f in uploaded_files])


    if ai_configured():
        try:
            plan_text = ai_study_plan(all_content, goal, num_days, focus)
            if plan_text and plan_text.strip():
                return jsonify({
                    'success': True,
                    'study_plan': plan_text,
                    'planDays': num_days,
                    'goal': goal,
                    'source': 'ai'
                })
        except Exception as e:
            print(f"AI plan failed, using rules engine: {e}")


    analysis = analyze_content(all_content, "study")
    task_types = [analysis.get('recommended_task', 'study')]


    materials = [f['name'] for f in uploaded_files]
    engine = PlanEngine(task_types=task_types, materials=materials,
                        num_days=num_days, goal=goal, focus=focus)
    study_plan = engine.plan


    return jsonify({
        'success': True,
        'study_plan': study_plan,
        'planDays': num_days,
        'goal': goal,
        'task_types': task_types,
        'source': 'rules'
    })

@app.route('/api/grade', methods=['POST'])
def grade_answer():
    """Grade a short-answer response"""
    data = request.get_json() or {}
    question = data.get('question', '')
    correct = data.get('correct_answer', '')
    user = (data.get('user_answer') or '').strip()

    if not user:
        return jsonify({'verdict': 'incorrect', 'feedback': 'No answer was entered.', 'source': 'none'})

    if ai_configured():
        try:
            result = ai_grade_answer(question, correct, user, data.get('explanation', ''))
            result['source'] = 'ai'
            return jsonify(result)
        except Exception as e:
            print(f"AI grading failed, using keyword check: {e}")

    terms = list(dict.fromkeys(t for t in re.findall(r"[a-z]+", correct.lower()) if len(t) > 3))
    if not terms:
        return jsonify({'error': 'Could not grade this answer automatically'})
    hits = sum(1 for t in terms if t in user.lower())
    ratio = hits / len(terms)
    verdict = 'correct' if ratio >= 0.6 else 'partial' if ratio >= 0.3 else 'incorrect'
    return jsonify({
        'verdict': verdict,
        'feedback': f'Matched {hits} of {len(terms)} key terms from the reference answer.',
        'source': 'rules'
    })

@app.route('/api/extract', methods=['POST'])
def extract_text():
    """Extract plain text from a PDF or Word file sent as base64"""
    data = request.get_json() or {}
    name = data.get('name', '')
    ext = name.rsplit('.', 1)[-1].lower() if '.' in name else ''

    try:
        raw = base64.b64decode(data.get('data', ''))
    except Exception:
        return jsonify({'error': f'Could not read {name}'}), 400

    try:
        if ext == 'pdf':
            reader = PdfReader(io.BytesIO(raw))
            text = '\n\n'.join((page.extract_text() or '') for page in reader.pages)
        elif ext == 'docx':
            doc = Document(io.BytesIO(raw))
            parts = [p.text for p in doc.paragraphs if p.text.strip()]
            for table in doc.tables:
                for row in table.rows:
                    parts.append(' | '.join(c.text.strip() for c in row.cells))
            text = '\n'.join(parts)
        else:
            return jsonify({'error': f'Unsupported file type: .{ext}'}), 400
    except Exception as e:
        return jsonify({'error': f'Could not extract text from {name}: {e}'}), 400

    text = text.strip()
    if not text:
        return jsonify({'error': f'No text found in {name}. Scanned PDFs need OCR.'}), 400

    return jsonify({'success': True, 'content': text})


@app.route('/api/files', methods=['GET'])
def list_files():
    """List available files in workspace"""
    workspace_dir = get_workspace_folder()

    files = []
    for item in workspace_dir.iterdir():
        if item.is_file():
            files.append({
                'name': item.name,
                'size': item.stat().st_size,
                'modified': datetime.fromtimestamp(item.stat().st_mtime).strftime('%Y-%m-%d %H:%M'),
                'path': str(item.relative_to(workspace_dir))
            })

    return jsonify({
        'files': sorted(files, key=lambda x: x.get('modified', '0'), reverse=True),
        'count': len(files)
    })


@app.route('/api/file/<filename>', methods=['GET'])
def get_file(filename):
    """Get file content"""
    content = get_file_content(filename)

    if content is None:
        return jsonify({'error': 'File not found'}), 404

    return jsonify({
        'content': content,
        'exists': True
    })


@app.route('/api/clear', methods=['POST'])
def clear_files():
    """Clear all uploaded files and reset state"""
    global uploaded_files, flashcards, quiz_results, study_sheet, speech_guide, study_plan

    uploaded_files = []
    flashcards = []
    quiz_results = []
    study_sheet = None
    speech_guide = None
    study_plan = None

    return jsonify({
        'success': True,
        'message': 'All files cleared'
    })


@app.route('/api/upload-from-workspace/<filename>', methods=['POST'])
def upload_from_workspace(filename):
    """Upload a file from the workspace"""
    global uploaded_files

    workspace_dir = get_workspace_folder()
    filepath = workspace_dir / filename

    if not filepath.exists():
        return jsonify({'error': f'File not found: {filename}'}), 404

    content = filepath.read_text()
    ext = Path(filename).suffix.lstrip('.')

    file_info = {
        'name': filename,
        'content': content,
        'type': 'text/plain',
        'ext': ext,
        'id': f"file-{len(uploaded_files)}",
        'lineCount': count_lines(content),
        'wordCount': count_words(content),
        'size': len(content)
    }

    uploaded_files.append(file_info)

    return jsonify({
        'success': True,
        'files': uploaded_files,
        'count': len(uploaded_files)
    })


if __name__ == '__main__':
    print("\n" + "=" * 50)
    print("   🎓 Recallr Web Server")
    print("=" * 50)
    print("\nStarting server on http://localhost:5001")
    print("\nOpen your browser and start studying!")
    print("\nPress Ctrl+C to stop\n")

    app.run(debug=True, host='0.0.0.0', port=5001)
