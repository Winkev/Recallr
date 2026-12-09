// Flashcard Engine - Web Frontend Integration
// Handles flashcard state, display, export/import. Generation is triggered from
// the helper functions at the bottom of task-handler.js.

class FlashcardEngine {
    constructor() {
        this.flashcards = [];
        this.currentQuestionIndex = 0;
        this.currentFlashcard = null;
        this.cardEl = null;
        this.backEl = null;
        this.flashcardsApi = null;
        this.apiBase = window.API_BASE_URL || '';
        this.init();
    }

    init() {
        // Initialization
    }

    escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    async generateFlashcards(fileIds, options = {}) {
        const response = await fetch(`${this.apiBase}/api/flashcards`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ num_cards: options.numCards || 10 })
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.error || 'Failed to generate flashcards');
        }

        const result = await response.json();
        this.processFlashcardsResult(result);
        return result;
    }

    processFlashcardsResult(result) {
        if (Array.isArray(result.flashcards)) {
            this.flashcards = result.flashcards;
        } else if (typeof result.content === 'string') {
            this.flashcards = result.content.split('## Flashcard').map((section, i) => {
                const cards = this.parseFlashcardText(section.trim());
                return cards.map((card, j) => ({
                    ...card,
                    id: `card-${i}-${j}`,
                    questions: [],
                    answer: '',
                    exampleUsage: '',
                    tips: []
                }));
            }).flat();
        } else {
            this.flashcards = [];
        }

        this.currentQuestionIndex = 0;
        this.currentFlashcard = this.flashcards[0] || null;

        this.updateFlashcardDisplay();
        this.updateFlashcardCount();
    }

    parseFlashcardText(text) {
        const cards = [];
        let currentCard = null;

        const newCard = () => ({
            id: `card-${cards.length}`,
            front: '',
            back: '',
            questions: [],
            answer: '',
            exampleUsage: '',
            tips: []
        });

        const lines = text.split('\n');
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();

            if (line.startsWith('## Flashcard')) {
                if (currentCard) {
                    cards.push(currentCard);
                }
                currentCard = newCard();
            } else if (line.startsWith('**Front:**')) {
                if (!currentCard) currentCard = newCard();
                currentCard.front = this.extractContentAfter(line, '**Front:**'.length);
            } else if (line.startsWith('**Back:**')) {
                if (!currentCard) currentCard = newCard();
                currentCard.back = this.extractContentAfter(line, '**Back:**'.length);
            }
        }

        if (currentCard) {
            cards.push(currentCard);
        }

        return cards;
    }

    extractContentAfter(line, prefixLength) {
        const afterPrefix = line.substring(prefixLength);
        return afterPrefix.replace(/^:\s*/gm, '').trim();
    }

    async loadFlashcardFromAttachment(attachmentId, targetPath) {
        if (!this.flashcardsApi) {
            throw new Error('Attachment API is not available');
        }
        try {
            await this.flashcardsApi.loadFileAttachment(attachmentId, targetPath);
            return targetPath;
        } catch (error) {
            throw new Error('Failed to load flashcard attachment');
        }
    }

    async flipFlashcard() {
        if (this.cardEl) {
            this.cardEl.classList.toggle('flipped');
        }
        if (this.currentFlashcard) {
            this.currentFlashcard.flipped = !this.currentFlashcard.flipped;
        }
    }

    async nextFlashcard() {
        if (this.currentQuestionIndex < this.flashcards.length - 1) {
            this.currentQuestionIndex++;
            this.currentFlashcard = this.flashcards[this.currentQuestionIndex];
            this.currentFlashcard.flipped = false;
            this.updateFlashcardDisplay();
            this.updateFlashcardCount();
        }
    }

    async previousFlashcard() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.currentFlashcard = this.flashcards[this.currentQuestionIndex];
            this.currentFlashcard.flipped = false;
            this.updateFlashcardDisplay();
            this.updateFlashcardCount();
        }
    }

    async generatePracticeQuestions(card) {
        const questions = [
            {
                id: `q-${card.id}-1`,
                type: 'mcq',
                question: `What is the meaning of "${card.front}"?`,
                options: this.generateMCQOptions(card),
                correctAnswer: this.extractAnswer(card.back),
                explanation: card.back + ' - This is the definition of ' + card.front
            }
        ];

        card.questions = questions;
        return questions;
    }

    shuffleArray(items) {
        const copy = items.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    generateMCQOptions(card) {
        const options = [];

        const keyTerms = this.extractKeyTerms(card.back);
        options.push({ text: card.back, isCorrect: true });

        // Distractors: other cards' answers first, then key terms
        const others = this.flashcards
            .filter(c => c !== card && c.back && c.back !== card.back)
            .map(c => c.back);
        for (const text of this.shuffleArray(others).slice(0, 3)) {
            options.push({ text, isCorrect: false });
        }
        for (let i = 0; options.length < 4 && i < keyTerms.length; i++) {
            options.push({ text: keyTerms[i], isCorrect: false });
        }
        while (options.length < 4) {
            options.push({ text: 'See study material', isCorrect: false });
        }

        return this.shuffleArray(options.slice(0, 4));
    }

    extractAnswer(cardBack) {
        const firstLine = String(cardBack || '').split('\n')[0];
        const parts = firstLine.split(':');
        const candidate = parts.length > 1 ? parts.slice(1).join(':').trim() : '';
        return candidate || String(cardBack || '').trim();
    }

    extractKeyTerms(text) {
        const terms = [];
        const matches = String(text || '').match(/\*\*(.*?)\*\*/g) || [];
        matches.forEach(match => {
            const term = match.replace(/\*\*/g, '');
            if (term.length > 3 && term.length < 20) {
                terms.push(term);
            }
        });
        return terms;
    }

    generateExample(card) {
        const examples = [
            `Example: When studying ${card.front}, you can use this flashcard to reinforce the concept.`,
            `Application: Try to remember ${card.front} before looking at the answer.`,
            `Tip: ${String(card.back || '').substring(0, 50)}...`,
            `Related: Think about how ${card.front} connects to other topics you've learned.`
        ];

        return examples[0];
    }

    generateStudyTips() {
        return [
            'Cover the front and try to recall the answer',
            'Reveal the answer and compare with your recall',
            'Say the answer out loud to reinforce memory',
            'Create your own example using this concept',
            'Connect this to other topics you know',
            'Try to explain this concept to someone else'
        ];
    }

    updateFlashcardDisplay() {
        if (!this.currentFlashcard) return;

        // Optional single-card viewer; the grid on the Flashcards tab does not need it.
        const container = document.getElementById('flashcard-container');
        if (!container) return;

        const card = this.currentFlashcard;
        const now = new Date();

        const flashcard = document.createElement('div');
        flashcard.className = 'flashcard-3d';
        flashcard.innerHTML = `
            <div class="flashcard-inner">
                <div class="flashcard-face front">
                    <div class="flashcard-content">
                        <div class="flashcard-front-inner">
                            <div class="icon">📝</div>
                            <h3>Question</h3>
                            <p class="question-text">${this.escapeHtml(card.front || 'Your question goes here...')}</p>
                            <div class="progress-info">
                                <span class="card-count">Card ${this.currentQuestionIndex + 1} of ${this.flashcards.length}</span>
                                <span class="timer" data-time="${now.getTime()}">00:00</span>
                            </div>
                        </div>
                    </div>
                    <div class="flashcard-actions">
                        <button class="btn-flip" onclick="flashcardEngine.flipFlashcard()">👁️ Show Answer</button>
                    </div>
                </div>
                <div class="flashcard-face back">
                    <div class="flashcard-content">
                        <div class="flashcard-back-inner">
                            <div class="answer-section">
                                <div class="answer-icon">📖</div>
                                <h3>Answer</h3>
                                <p class="answer-text">${this.escapeHtml(card.back || 'Answer goes here...')}</p>
                            </div>
                            <div class="quiz-section" style="display: ${card.questions && card.questions.length > 0 ? 'block' : 'none'}">
                                <h3>Practice Questions</h3>
                                ${this.renderQuizSection(card.questions)}
                            </div>
                            <div class="example-section">
                                <div class="example-icon">💡</div>
                                <h3>Example Usage</h3>
                                <p class="example-text">${this.escapeHtml(this.generateExample(card))}</p>
                            </div>
                            <div class="tips-section">
                                <h3>💡 Study Tips</h3>
                                <ul class="tips-list">
                                    ${this.generateStudyTips().map(tip => `<li>${tip}</li>`).join('')}
                                </ul>
                            </div>
                            <div class="next-section" style="display: ${this.currentQuestionIndex >= this.flashcards.length - 1 ? 'none' : 'block'}">
                                <button onclick="flashcardEngine.nextFlashcard()" class="btn-next">👉 Next Card</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        container.innerHTML = '';
        container.appendChild(flashcard);

        this.cardEl = flashcard.querySelector('.flashcard-inner');
        this.backEl = flashcard.querySelector('.flashcard-back-inner');

        this.updateQuizSection();
    }

    updateFlashcardCount() {
        const countEl = document.getElementById('flashcard-count');
        if (countEl) {
            countEl.textContent = `Card ${this.currentQuestionIndex + 1} of ${this.flashcards.length}`;
        }
    }

    renderQuizSection(questions) {
        if (!questions || questions.length === 0) return '';

        let html = '<div class="question-block">';

        questions.forEach((q, i) => {
            const answer = q.correctAnswer || q.correct_answer || q.answer || '';
            const options = (q.options || []).map(opt =>
                typeof opt === 'string' ? { text: opt, isCorrect: opt === answer } : opt
            );

            html += `
                <div class="question-item" data-question-id="${this.escapeHtml(q.id)}">
                    <p class="question-text">${i + 1}. ${this.escapeHtml(q.question)}</p>
                    <div class="options-block">
                        ${options.map(opt => `
                            <label class="option-checkbox">
                                <input type="radio" name="${this.escapeHtml(q.id)}" value="${this.escapeHtml(opt.text)}">
                                <span class="option-text">${this.escapeHtml(opt.text)}</span>
                            </label>
                        `).join('')}
                    </div>
                    <p class="answer-key">${this.escapeHtml(answer)}</p>
                    <p class="explanation">${this.escapeHtml(q.explanation || '')}</p>
                </div>
            `;
        });

        html += '</div>';
        return html;
    }

    updateQuizSection() {
        if (!this.backEl || !this.currentFlashcard) return;
        const quizSection = this.backEl.querySelector('.quiz-section');
        if (quizSection) {
            quizSection.innerHTML = this.renderQuizSection(this.currentFlashcard.questions || []);
        }
    }

    async checkAnswer(isCorrect) {
        if (!this.currentFlashcard) return;

        const flashcard = this.cardEl;
        if (flashcard) {
            flashcard.classList.add(isCorrect ? 'correct' : 'incorrect');

            setTimeout(() => {
                flashcard.classList.remove('correct', 'incorrect');
                this.nextFlashcard();
            }, 1500);
        }

        this.updateProgress();
    }

    async reviewCard() {
        if (!this.currentFlashcard) return;

        this.currentFlashcard.flipped = false;
        this.updateFlashcardDisplay();
    }

    updateProgress() {
        const total = this.flashcards.length;
        const current = this.currentQuestionIndex;

        const progressBar = document.getElementById('progress-bar');
        if (progressBar && total > 0) {
            progressBar.style.width = `${((current + 1) / total) * 100}%`;
        }

        const progressText = document.getElementById('progress-text');
        if (progressText) {
            progressText.textContent = `Progress: ${current + 1}/${total}`;
        }
    }

    async deleteFlashcard(cardIndex) {
        if (this.flashcards[cardIndex]) {
            this.flashcards.splice(cardIndex, 1);

            if (cardIndex <= this.currentQuestionIndex) {
                this.currentQuestionIndex = Math.max(0, this.currentQuestionIndex - 1);
            }
            this.currentQuestionIndex = Math.max(0, Math.min(this.currentQuestionIndex, this.flashcards.length - 1));
            this.currentFlashcard = this.flashcards[this.currentQuestionIndex] || null;

            this.updateFlashcardCount();
            this.updateFlashcardDisplay();
        }
    }

    async deleteAllFlashcards() {
        this.flashcards = [];
        this.currentQuestionIndex = 0;
        this.currentFlashcard = null;
        this.updateFlashcardCount();
    }

    async exportFlashcards(format = 'text') {
        let content = '';

        if (format === 'text') {
            content = this.flashcards.map(card => {
                return `## ${card.id}\n\n**Front:**\n${card.front}\n\n**Back:**\n${card.back}\n\n`;
            }).join('\n---\n\n');
        } else if (format === 'json') {
            content = JSON.stringify(this.flashcards, null, 2);
        } else if (format === 'csv') {
            content = 'Front,Back\n';
            this.flashcards.forEach(card => {
                content += `"${String(card.front).replace(/"/g, '""')}","${String(card.back).replace(/"/g, '""')}"\n`;
            });
        } else if (format === 'anki') {
            this.flashcards.forEach(card => {
                content += `${String(card.front).replace(/\t|\n/g, ' ')}\t${String(card.back).replace(/\t|\n/g, ' ')}\n`;
            });
        }

        return content;
    }

    importFlashcardsFromText(text) {
        const cards = [];
        const cardRegex = /\*\*Front:\*\*\s*\n([\s\S]*?)\n\s*\*\*Back:\*\*\s*\n([\s\S]*?)(?=\n\s*---|\n## |$)/g;
        let match;

        while ((match = cardRegex.exec(text)) !== null) {
            cards.push({
                id: `card-${cards.length}`,
                front: match[1].trim(),
                back: match[2].trim(),
                questions: [],
                answer: ''
            });
        }

        return cards;
    }

    saveToLocalStorage() {
        localStorage.setItem('flashcards', JSON.stringify(this.flashcards));
    }

    loadFromLocalStorage() {
        const data = localStorage.getItem('flashcards');
        if (data) {
            this.flashcards = JSON.parse(data);
            this.currentQuestionIndex = 0;
            this.currentFlashcard = this.flashcards[0] || null;
            this.updateFlashcardCount();
            this.updateFlashcardDisplay();
            return true;
        }
        return false;
    }

    async importFromAttachment(attachmentId, targetPath) {
        if (!this.flashcardsApi) {
            throw new Error('Attachment API is not available');
        }
        try {
            const result = await this.flashcardsApi.loadFileAttachment(attachmentId, targetPath);
            const cards = this.importFlashcardsFromText(result.content);
            this.flashcards = cards;
            this.currentQuestionIndex = 0;
            this.currentFlashcard = cards[0] || null;

            this.updateFlashcardCount();
            this.updateFlashcardDisplay();

            return cards;
        } catch (error) {
            console.error('Import error:', error);
            throw error;
        }
    }

    async saveToFile(filename, content) {
        if (this.flashcardsApi && this.flashcardsApi.saveToFile) {
            await this.flashcardsApi.saveToFile(filename, content);
        }
    }
}

// Export instance
let flashcardEngine = new FlashcardEngine();
