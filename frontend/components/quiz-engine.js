// Quiz Engine - Web Frontend Integration
// Handles quiz generation and interactive quiz taking

class QuizEngine {
    constructor() {
        this.quizQuestions = [];
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.totalQuestions = 0;
        this.answers = {};
        this.timeLimit = 60; // seconds per question
        this.apiBase = window.API_BASE_URL || 'http://localhost:5000';
        this.init();
    }

    init() {
        this.currentMode = 'start'; // 'start', 'taking', 'review', 'finished'
        this.results = null;
    }

    async generateQuiz(fileIds, options = {}) {
        try {
            const response = await fetch(`${this.apiBase}/api/quiz`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    files: Array.isArray(fileIds) ? fileIds : [fileIds],
                    options: {
                        questionType: options.questionType || options.question_type || 'mcq',
                        numQuestions: options.numQuestions || options.num_questions || 5,
                        ...options
                    }
                })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Failed to generate quiz');
            }

            const result = await response.json();
            this.processQuizResult(result);
            return result;

        } catch (error) {
            console.error('Quiz generation error:', error);
            throw error;
        }
    }

    processQuizResult(result) {
        this.quizQuestions = this.parseQuizQuestions(result.quiz || result.content);
        this.totalQuestions = this.quizQuestions.length;
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.answers = {};
        this.currentMode = 'start';
        this.results = result;

        this.displayQuizStart();
        this.updateQuizHeader();
    }

    parseQuizQuestions(content) {
        const questions = [];

        if (content) {
            if (Array.isArray(content)) {
                // Already in array format
                questions.push(...content);
            } else if (typeof content === 'string') {
                // Parse from text/string format
                questions.push(...this.parseFromString(content));
            }
        }

        // Normalize questions to a common format
        return questions.map(q => ({
            id: q.id || `q-${Math.random().toString(36).substr(2, 9)}`,
            question: q.question || q,
            options: (q.options || []).map(o => typeof o === 'string'
    ? { text: o, isCorrect: o === (q.correctAnswer || q.answer) }
    : o),
            correctAnswer: q.correct_answer || q.answer || null,
            explanation: q.explanation || q.explanation,
            type: q.type || q.type || 'mcq'
        }));
    }

    parseFromString(text) {
        const questions = [];
        const lines = text.split('\n');
        let currentQuestion = null;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();

            // Question
            if (line.startsWith('1. ') || line.startsWith('2. ') || line.startsWith('3. ')) {
                const qText = line.substring(3);
                currentQuestion = {
                    id: `q-${questions.length}`,
                    question: qText,
                    options: [],
                    correctAnswer: '',
                    explanation: '',
                    type: 'mcq'
                };
                questions.push(currentQuestion);
            } else if (currentQuestion && line.startsWith('- ')) {
                const optText = line.substring(2);
                currentQuestion.options.push({
                    text: optText,
                    isCorrect: false
                });
            } else if (currentQuestion && line.startsWith('**Answer:**')) {
                currentQuestion.correctAnswer = currentQuestion.options[0]?.text || line.split(':')[1]?.trim();
            } else if (currentQuestion && line.includes('Explanation')) {
                currentQuestion.explanation = currentQuestion.explanation || line;
            }
        }

        return questions.filter(q => q.question && q.options && q.options.length > 0);
    }

    async loadQuizFromAttachment(attachmentId, targetPath) {
        try {
            const result = await this.quizApi.loadFileAttachment(attachmentId, targetPath);
            const content = result.content;
            
            this.quizQuestions = this.parseFromString(content);
            this.totalQuestions = this.quizQuestions.length;
            this.currentQuestionIndex = 0;
            this.currentMode = 'start';
            this.results = null;
            
            this.displayQuizStart();
            return content;
        } catch (error) {
            console.error('Load quiz error:', error);
            throw error;
        }
    }

    startQuiz() {
        this.currentMode = 'taking';
        this.renderQuizQuestion();
        this.updateQuizHeader();
    }

    async renderQuizQuestion() {
        const container = document.getElementById('quiz-container');
        if (!container) return;

        // Clear container
        container.innerHTML = '';

        if (this.currentQuestionIndex >= this.quizQuestions.length) {
            this.showQuizFinished();
            return;
        }

        const question = this.quizQuestions[this.currentQuestionIndex];

        const quizCard = document.createElement('div');
        quizCard.className = 'quiz-card';
        quizCard.innerHTML = this.renderQuestionCard(question);

        container.appendChild(quizCard);

        this.quizCardElement = quizCard;
    }

    renderQuestionCard(question) {
        const optionsHtml = question.options.map((opt, i) => {
            return `
                <div class="option" data-option="${opt.text}" ${opt.isCorrect ? 'data-correct="true"' : ''}>
                    <label class="radio-label">
                        <span class="option-text">${opt.text}</span>
                        <span class="option-feedback"></span>
                    </label>
                </div>
            `;
        }).join('');

        return `
            <div class="question-header">
                <span class="question-counter">${this.currentQuestionIndex + 1}/${this.totalQuestions}</span>
                <span class="question-type-badge">${question.type.toUpperCase()}</span>
            </div>
            <div class="question-text">${question.question}</div>
            <div class="timer-display" data-remaining="${this.timeLimit}">
                <svg class="timer-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="24" height="24">
                    <circle cx="12" cy="12" r="10" stroke-opacity="0.3"></circle>
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6l4 2"></path>
                </svg>
                <span class="time-remaining">0${this.timeLimit}s</span>
            </div>
            <div class="options-container">
                ${optionsHtml}
            </div>
            <div class="question-actions">
                <button onclick="quizEngine.submitAnswer()" class="btn-submit">Submit Answer</button>
                <button onclick="quizEngine.skipQuestion()" class="btn-skip">Skip</button>
            </div>
            <div class="explanation-section" style="display:none;">
                <div class="explanation-icon">💡</div>
                <p class="explanation-text">${question.explanation || 'No explanation available.'}</p>
            </div>
            <div class="correct-section" style="display:none;">
                <strong>Correct Answer:</strong>
                <span class="correct-answer-text">${question.correctAnswer}</span>
            </div>
        `;
    }

    updateQuizHeader() {
        const scoreEl = document.getElementById('quiz-score');
        const progressEl = document.getElementById('quiz-progress');
        const questionEl = document.getElementById('quiz-question-display');

        if (scoreEl) {
            scoreEl.textContent = `Score: ${this.score}/${this.totalQuestions}`;
        }

        if (progressEl) {
            const progress = ((this.currentQuestionIndex) / this.totalQuestions) * 100;
            progressEl.style.width = `${progress}%`;
        }

        if (questionEl && this.currentQuestionIndex < this.quizQuestions.length) {
            questionEl.textContent = this.quizQuestions[this.currentQuestionIndex].question;
        }
    }

    submitAnswer() {
        const selectedOptions = this.quizCardElement.querySelectorAll('.option.selected');
        const question = this.quizQuestions[this.currentQuestionIndex];

        const selectedAnswers = Array.from(selectedOptions).map(opt => 
            opt.getAttribute('data-option')
        );

        // Check if correct
        const isCorrect = selectedAnswers.includes(question.correctAnswer);
        if (isCorrect) {
            this.score++;
            // Visual feedback
            selectedOptions.forEach(opt => {
                opt.classList.add('correct');
            });
        } else {
            // Visual feedback
            selectedOptions.forEach(opt => {
                opt.classList.add('incorrect');
            });
        }

        // Save answer
        this.answers[question.id] = {
            selected: selectedAnswers,
            correct: question.correctAnswer,
            isCorrect: isCorrect
        };

        this.showAnswerExplanation(question);
    }

    async skipQuestion() {
        // If timer-based, stop the timer
        this.quizCardElement.classList.add('answered');
        await this.nextQuestion();
    }

    async showAnswerExplanation(question) {
        // Show correct answer if wrong
        const questionCard = this.quizCardElement.querySelector('.question-header');
        const answerSection = this.quizCardElement.querySelector('.correct-section');
        const explanationSection = this.quizCardElement.querySelector('.explanation-section');

        if (!question.correctAnswer) {
            // Short answer - show "key concepts"
            answerSection.innerHTML = `<strong>Key Concepts:</strong> ${question.explanation || 'See material'}`;
        } else {
            answerSection.style.display = 'block';
            explanationSection.style.display = 'none';
            answerSection.querySelector('.correct-answer-text').textContent = question.correctAnswer;
        }

        questionCard.style.display = 'none';
        answerSection.style.display = 'block';

        // Wait and then next question
        await new Promise(resolve => setTimeout(resolve, 2000));

        await this.nextQuestion();
    }

    async nextQuestion() {
        this.currentQuestionIndex++;
        
        if (this.currentQuestionIndex >= this.quizQuestions.length) {
            this.showQuizFinished();
        } else {
            await this.renderQuizQuestion();
        }
    }

    async showQuizFinished() {
        this.currentMode = 'review';
        this.renderReview();
    }

    renderReview() {
        const container = document.getElementById('quiz-container');
        if (!container) return;

        container.innerHTML = '';

        let html = `
            <div class="result-header">
                <h2>🎯 Quiz Results</h2>
                <div class="score-circle">
                    <span class="score-value">${this.score}</span>
                    <span class="score-total">/${this.totalQuestions}</span>
                </div>
                <p class="score-text">You scored ${this.calculatePercentage()}%</p>
            </div>
            <hr class="divider">
        `;

        this.quizQuestions.forEach((question, i) => {
            const answer = this.answers[question.id];
            html += `
                <div class="review-question" data-question-id="${question.id}">
                    <div class="question-header">
                        <span class="question-number">${i + 1}</span>
                        <span class="question-type">${question.type}</span>
                        <span class="question-result ${answer.isCorrect ? 'correct' : 'incorrect'}">
                            ${answer.isCorrect ? '✓ Correct' : '✗ Incorrect'}
                        </span>
                    </div>
                    <p class="question">${question.question}</p>
                    <div class="answer-comparison">
                        ${answer.isCorrect ? '' : `
                            <p><strong>❌ Your Answer:</strong> ${answer.selected.join(', ')}</p>
                            <p><strong>✅ Correct Answer:</strong> ${answer.correct}</p>
                        `}
                    </div>
                    ${question.explanation ? `
                        <div class="explanation">
                            <strong>💡 Explanation:</strong> ${question.explanation}
                        </div>
                    ` : ''}
                </div>
            `;
        });

        html += `
            <div class="summary-section">
                <h3>📊 Summary</h3>
                <p>You answered ${this.score} out of ${this.totalQuestions} correctly.</p>
                <p>Keep practicing on the questions you got wrong!</p>
            </div>
        `;

        container.innerHTML = html;
    }

    calculatePercentage() {
        return Math.round((this.score / this.totalQuestions) * 100) || 0;
    }

    async startReviewFromResults() {
        const results = this.results;
        
        if (!results) {
            this.showResults('Error', 'No quiz results to review. Please generate a quiz first.');
            return;
        }

        this.totalQuestions = results.quiz ? results.quiz.length : results.content ? 5 : 5;
        this.score = results.metadata?.correctAnswers || 0;
        this.quizQuestions = this.parseQuizQuestions(results.quiz || results.content);
        this.answers = results.metadata?.answers || {};
        this.currentMode = 'review';

        this.renderQuizReview();
    }

    async renderQuizReview() {
        const container = document.getElementById('quiz-container');
        if (!container) return;

        container.innerHTML = '';

        // Show summary
        let html = `
            <div class="review-header">
                <h2>📋 Quiz Review</h2>
                <div class="summary-cards">
                    <div class="card">
                        <span class="card-icon">✓</span>
                        <span class="card-value">${this.score}</span>
                        <span class="card-label">Correct</span>
                    </div>
                    <div class="card">
                        <span class="card-icon">✗</span>
                        <span class="card-value">${this.totalQuestions - this.score}</span>
                        <span class="card-label">Incorrect</span>
                    </div>
                </div>
                <p class="percentage">${this.calculatePercentage()}%</p>
            </div>
        `;

        // Show all questions
        this.quizQuestions.forEach((question, i) => {
            const answer = this.answers[question.id];
            html += `
                <div class="review-item" data-question-id="${question.id}">
                    <div class="review-header">
                        <span class="review-number">${i + 1}</span>
                        <span class="review-status ${answer.isCorrect ? 'correct' : 'incorrect'}">
                            ${answer.isCorrect ? '✓ Correct' : '✗ Incorrect'}
                        </span>
                    </div>
                    <p class="review-question">${question.question}</p>
                    <div class="review-details">
                        ${answer.isCorrect ? '' : `
                            <div class="wrong-answer">
                                <strong>Your Answer:</strong> ${answer.selected.join(', ')}
                            </div>
                            <div class="correct-answer">
                                <strong>Correct Answer:</strong> ${answer.correct}
                            </div>
                        `}
                        ${question.explanation ? `
                            <div class="explanation">
                                <strong>💡 Tip:</strong> ${question.explanation}
                            </div>
                        ` : ''}
                    </div>
                    <div class="review-actions">
                        <button onclick="quizEngine.practiceQuestion('${question.id}')" class="btn-practice">🎯 Practice Again</button>
                        <button onclick="quizEngine.generateQuestion('${question.id}')" class="btn-generate">🔄 Generate New</button>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    async practiceQuestion(questionId) {
        const question = this.quizQuestions.find(q => q.id === questionId);
        if (!question) return;

        this.currentMode = 'practice';
        this.timeLimit = 30; // Shorter time for practice
        this.renderPracticeQuestion(question);
    }

    async renderPracticeQuestion(question) {
        const container = document.getElementById('quiz-container');
        if (!container) return;

        container.innerHTML = '';

        const practiceCard = document.createElement('div');
        practiceCard.className = 'quiz-card practice-mode';
        practiceCard.innerHTML = this.renderPracticeCard(question);

        container.appendChild(practiceCard);

        this.quizCardElement = practiceCard;
    }

    renderPracticeCard(question) {
        const optionsHtml = question.options.map((opt, i) => {
            return `
                <div class="option" data-option="${opt.text}">
                    <label class="radio-label">
                        <span class="option-text">${opt.text}</span>
                        <span class="option-feedback"></span>
                    </label>
                </div>
            `;
        }).join('');

        return `
            <div class="question-header">
                <span class="practice-badge">Practice</span>
            </div>
            <div class="question-text">${question.question}</div>
            <div class="options-container">
                ${optionsHtml}
            </div>
            <div class="question-actions">
                <button onclick="quizEngine.submitPracticeAnswer()" class="btn-submit">Submit Answer</button>
            </div>
        `;
    }

    submitPracticeAnswer() {
        const selectedOptions = this.quizCardElement.querySelectorAll('.option.selected');
        const question = this.quizQuestions.find(q => q.id === this.currentPracticeQuestionId);
        
        // Validate
        const selectedAnswers = Array.from(selectedOptions).map(opt => 
            opt.getAttribute('data-option')
        );

        const isCorrect = selectedAnswers.includes(question.correctAnswer);

        if (isCorrect) {
            selectedOptions.forEach(opt => opt.classList.add('correct'));
            this.handlePracticeSuccess(question);
        } else {
            selectedOptions.forEach(opt => opt.classList.add('incorrect'));
            this.handlePracticeFailure(question);
        }
    }

    handlePracticeSuccess(question) {
        const correctSection = this.quizCardElement.querySelector('.correct-answer');
        if (correctSection) correctSection.style.display = 'none';

        this.showSuccessMessage();
        
        setTimeout(() => {
            this.showSuccessSummary(question);
        }, 1000);
    }

    handlePracticeFailure(question) {
        const correctSection = this.quizCardElement.querySelector('.correct-answer');
        if (correctSection) {
            correctSection.style.display = 'block';
            correctSection.innerHTML = `<strong>Correct Answer:</strong> ${question.correctAnswer}`;
        }

        this.showRetryMessage();
    }

    showSuccessSummary(question) {
        const container = document.getElementById('quiz-container');
        if (!container) return;

        container.innerHTML = `
            <div class="success-message">
                <div class="success-icon">🎉</div>
                <h3>Great Job!</h3>
                <p>You got this right. Keep up the good work!</p>
                <div class="next-btn" onclick="quizEngine.nextQuestion()">Next Question</div>
            </div>
        `;
    }

    showRetryMessage() {
        const container = document.getElementById('quiz-container');
        if (!container) return;

        container.innerHTML = `
            <div class="retry-message">
                <div class="retry-icon">📚</div>
                <h3>No Problem!</h3>
                <p>Don't worry, take another look at the material.</p>
                <div class="correct-answer" style="display:block;">
                    <strong>Correct Answer:</strong> ${this.quizQuestions[this.currentPracticeQuestionId]?.correctAnswer}
                </div>
                <div class="next-btn" onclick="quizEngine.nextQuestion()">Next Question</div>
            </div>
        `;
    }

    async nextQuestion() {
        if (this.currentQuestionIndex + 1 < this.quizQuestions.length) {
            this.currentQuestionIndex++;
            await this.renderQuizQuestion();
        } else {
            this.currentMode = 'finished';
            this.showQuizFinished();
        }
    }

    generateQuestion(questionId) {
        // Generate a new variation of the question
        const original = this.quizQuestions.find(q => q.id === questionId);
        
        const newQuestion = {
            id: `q-${Date.now()}`,
            question: this.generateNewQuestion(original),
            options: this.generateNewOptions(original),
            correctAnswer: this.correctAnswer,
            explanation: original.explanation,
            type: original.type
        };

        return newQuestion;
    }

    generateNewQuestion(original) {
        const variations = [
            `What is ${original.correctAnswer}?`,
            `Explain ${original.correctAnswer}`,
            `Describe ${original.correctAnswer}`,
            `How does ${original.correctAnswer} work?`
        ];

        return variations[Math.floor(Math.random() * variations.length)];
    }

    generateNewOptions(original) {
        // Keep original correct answer, shuffle distractors
        return this.generateMCQOptions(original);
    }

    generateMCQOptions(question) {
        const correct = { text: question.correctAnswer, isCorrect: true };
        const distractors = question.options
            .filter(o => !o.isCorrect)
            .map(o => o.text)
            .slice(0, 3);

        const options = [...distractors, correct].sort(() => Math.random() - 0.5);

        return options.map((opt, i) => ({
            text: opt.text,
            isCorrect: opt.isCorrect
        }));
    }

    generateStudyCard(question) {
        return {
            id: question.id,
            front: question.question,
            back: question.correctAnswer,
            explanation: question.explanation
        };
    }

    async generateStudyCard(questionId) {
        const question = this.quizQuestions.find(q => q.id === questionId);
        if (!question) return null;

        const studyCard = this.generateStudyCard(question);
        return studyCard;
    }

    async exportQuiz(format = 'text') {
        let content = '';

        if (format === 'text') {
            content = this.quizQuestions.map((q, i) => {
                let optionsStr = q.options
                    .filter(o => o)
                    .map(o => `  - ${o.text}`)
                    .join('\n');
                return `${i + 1}. ${q.question}\n\n${optionsStr}\n\n**Answer:** ${q.correctAnswer}`;
            }).join('\n\n---\n\n');
        } else if (format === 'json') {
            content = JSON.stringify(this.quizQuestions, null, 2);
        } else if (format === 'html') {
            content = this.generateHTMLQuiz();
        }

        return content;
    }

    generateHTMLQuiz() {
        let html = '<!DOCTYPE html><html><head><title>Quiz</title></head><body>\n';
        
        this.quizQuestions.forEach((q, i) => {
            html += `
    <div class="quiz-question" style="margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 5px;">
        <h3>${i + 1}. ${q.question}</h3>
        <ul>
        ${q.options.filter(o => o).map(o => `<li>${o.text}</li>`).join('')}
        </ul>
        <p><strong>Answer:</strong> ${q.correctAnswer}</p>
        ${q.explanation ? `<p><em>${q.explanation}</em></p>` : ''}
    </div>
            `;
        });

        html += '</body></html>';
        return html;
    }

    async takeQuiz() {
        if (this.quizQuestions.length === 0) {
            throw new Error('No quiz questions available');
        }

        this.currentMode = 'taking';
        this.score = 0;
        this.answers = {};

        for (let i = 0; i < this.quizQuestions.length; i++) {
            await this.renderQuizQuestion();
            
            const answerBtn = this.quizCardElement.querySelector('.btn-submit');
            if (answerBtn) {
                answerBtn.disabled = false;
                answerBtn.onclick = () => this.submitAnswer();
            }

            // Auto-advance after submission
            await new Promise(resolve => {
                this.submitAnswerFn = () => {
                    this.submitAnswer();
                    this.submitAnswerFn = null;
                    resolve();
                };
                document.body.addEventListener('click', this.submitAnswerFn, { once: true });
            });
        }

        this.currentMode = 'finished';
        this.showQuizFinished();
    }

    async submitAnswerFn() {
        this.submitAnswer();
        this.submitAnswerFn = null;
    }

    async nextQuestion() {
        this.currentQuestionIndex++;
        await this.renderQuizQuestion();
    }

    showQuizFinished() {
        this.currentMode = 'finished';
        this.renderQuizFinished();
    }

    renderQuizFinished() {
        const percentage = this.calculatePercentage();
        
        let emoji = '🎉';
        if (percentage < 50) emoji = '📚';
        else if (percentage < 70) emoji = '🙂';
        else if (percentage < 90) emoji = '😊';

        const container = document.getElementById('quiz-container');
        if (!container) return;

        container.innerHTML = `
            <div class="finished-card" style="text-align:center; padding: 40px;">
                <div class="emoji">${emoji}</div>
                <h2 style="margin-bottom: 20px;">Quiz Complete!</h2>
                <div class="score-display" style="font-size: 48px; margin: 20px 0;">
                    ${this.score} / ${this.totalQuestions}
                </div>
                <p class="percentage">${percentage}%</p>
                
                <div style="margin-top: 30px;">
                    <button onclick="quizEngine.restartQuiz()" class="btn-restart">🔄 Restart Quiz</button>
                    <button onclick="quizEngine.reviewAnswers()" class="btn-review">📋 Review Answers</button>
                    <button onclick="quizEngine.exportQuiz()" class="btn-export">💾 Export Results</button>
                </div>
            </div>
        `;
    }

    restartQuiz() {
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.answers = {};
        this.renderQuizQuestion();
    }

    async reviewAnswers() {
        this.currentMode = 'review';
        this.renderReview();
    }

    async exportQuiz(format = 'text') {
        return this.exportQuiz(format);
    }

    async saveQuizResults(filename) {
        const content = JSON.stringify({
            questions: this.quizQuestions.map(q => ({
                ...q,
                userAnswer: this.answers[q.id]?.selected
            })),
            score: this.score,
            totalQuestions: this.totalQuestions,
            percentage: this.calculatePercentage(),
            date: new Date().toISOString()
        });

        // Save to file
        const blob = new Blob([content], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${filename || 'quiz-results'}.json`;
        a.click();
    }
}

// Export instance
let quizEngine = new QuizEngine();