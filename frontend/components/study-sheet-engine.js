// Study Sheet Engine - Web Frontend Integration
// Handles study sheet generation from uploaded files

class StudySheetEngine {
    constructor() {
        this.studySheets = [];
        this.apiBase = window.API_BASE_URL || 'http://localhost:5000';
        this.init();
    }

    init() {
        // Initialization complete
    }

    async generateStudySheet(fileIds, options = {}) {
        try {
            const response = await fetch(`${this.apiBase}/api/study-sheet`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    files: Array.isArray(fileIds) ? fileIds : [fileIds],
                    options: options || {}
                })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Failed to generate study sheet');
            }

            const result = await response.json();
            this.processStudySheetResult(result);
            return result;

        } catch (error) {
            console.error('Study sheet generation error:', error);
            throw error;
        }
    }

    processStudySheetResult(result) {
        this.studySheets = [result.study_sheet];
        this.results = result;

        this.displayStudySheet();
    }

    displayStudySheet() {
        const container = document.getElementById('sheet-results');
        if (!container) return;

        const now = new Date();
        const dateStr = now.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        container.innerHTML = `
            <div class="study-sheet-container">
                <div class="sheet-header">
                    <h1 class="sheet-title">📄 Study Sheet</h1>
                    <div class="sheet-meta">
                        <span class="sheet-date">${dateStr}</span>
                        <span class="sheet-stats"></span>
                    </div>
                </div>

                <div class="sheet-content">
                    ${this.renderSheetContent()}
                </div>

                <div class="sheet-footer">
                    <button onclick="studySheetEngine.saveSheet()" class="btn-save">💾 Save</button>
                    <button onclick="studySheetEngine.exportSheet('md')" class="btn-export">📥 Markdown</button>
                    <button onclick="studySheetEngine.exportSheet('pdf')" class="btn-export">📄 PDF</button>
                    <button onclick="studySheetEngine.exportSheet('html')" class="btn-export">🌐 HTML</button>
                </div>
            </div>
        `;
    }

    renderSheetContent() {
        const content = this.results?.study_sheet || '';
        
        return `
            <div class="sheet-sections">
                ${content.split('---').map((section, i) => {
                    const sectionTitle = content.split('---')[i]?.trim();
                    return `
                        <div class="sheet-section" style="margin: 30px 0;">
                            <h2 class="section-title">${sectionTitle || 'Section'}</h2>
                            <div class="section-content">${section.trim()}</div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    async loadStudySheetFromAttachment(attachmentId, targetPath) {
        try {
            const result = await this.studySheetApi.loadFileAttachment(attachmentId, targetPath);
            return targetPath;
        } catch (error) {
            console.error('Load study sheet error:', error);
            throw error;
        }
    }

    async saveSheet() {
        const content = this.results?.study_sheet || '';
        await this.saveToFile('study_sheet.md', content);
    }

    async exportSheet(format = 'md') {
        const content = this.results?.study_sheet || '';

        if (format === 'md') {
            return content;
        } else if (format === 'pdf') {
            return this.convertToPDF(content);
        } else if (format === 'html') {
            return this.convertToHTML(content);
        } else if (format === 'json') {
            return JSON.stringify(this.results, null, 2);
        }
    }

    convertToPDF(content) {
        // Use Paperworks for PDF conversion
        const htmlContent = this.convertToHTML(content);
        
        const doc = new window.paperworks.PDFDocument({
            paperSize: 'LETTER',
            orientation: 'portrait',
            margins: {
                top: 1,
                bottom: 1,
                left: 1,
                right: 1
            }
        });

        const head = new window.paperworks.PDFStyleSheet();
        head.addRule('body', 'font-family', 'Helvetica, Arial, sans-serif');
        head.addRule('body', 'font-size', '11pt');
        head.addRule('h1', 'font-size', '18pt');
        head.addRule('h1', 'font-weight', 'bold');
        head.addRule('h2', 'font-size', '14pt');
        head.addRule('h2', 'font-weight', 'bold');
        head.addRule('.section', 'margin-top', '20pt');
        head.addRule('.section', 'page-break-before', 'avoid');
        head.addRule('.section-title', 'font-weight', 'bold');
        head.addRule('.section-title', 'color', '#1f2937');

        doc.setHeadsheet(head);

        const contentDiv = document.createElement('div');
        contentDiv.innerHTML = htmlContent;
        
        const body = contentDiv.querySelector('body');
        body.style.margin = '0';

        doc.addPage(contentDiv);

        return doc;
    }

    convertToHTML(content) {
        const sections = content.split('---');
        
        let html = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Study Sheet</title>
                <style>
                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        padding: 40px 20px;
                        min-height: 100vh;
                    }
                    .study-sheet {
                        max-width: 800px;
                        margin: 0 auto;
                        background: white;
                        border-radius: 12px;
                        box-shadow: 0 10px 40px rgba(0,0,0,0.2);
                        overflow: hidden;
                    }
                    .sheet-header {
                        padding: 30px;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                    }
                    .sheet-header h1 {
                        font-size: 28px;
                        margin-bottom: 10px;
                        text-transform: uppercase;
                        letter-spacing: 2px;
                    }
                    .sheet-meta {
                        display: flex;
                        gap: 20px;
                        opacity: 0.9;
                    }
                    .sheet-meta span {
                        font-size: 14px;
                    }
                    .sheet-content {
                        padding: 40px 30px;
                    }
                    .section {
                        margin: 30px 0;
                    }
                    .section h2 {
                        font-size: 20px;
                        color: #667eea;
                        margin-bottom: 15px;
                        padding-bottom: 10px;
                        border-bottom: 2px solid #667eea;
                    }
                    .section h3 {
                        font-size: 16px;
                        color: #555;
                        margin: 15px 0 8px 0;
                    }
                    .section p, .section li {
                        color: #333;
                        line-height: 1.8;
                    }
                    .section ul, .section ol {
                        margin-left: 25px;
                    }
                    .section li {
                        margin-bottom: 8px;
                    }
                    .sheet-footer {
                        padding: 20px 30px;
                        background: #f5f5f5;
                        border-top: 2px solid #e5e7eb;
                        display: flex;
                        gap: 10px;
                        justify-content: flex-end;
                    }
                    .sheet-footer button {
                        padding: 10px 20px;
                        border: none;
                        border-radius: 6px;
                        cursor: pointer;
                        font-weight: 500;
                        transition: all 0.2s;
                    }
                    .btn-save {
                        background: #10b981;
                        color: white;
                    }
                    .btn-export {
                        background: #3b82f6;
                        color: white;
                    }
                    .btn-export:hover {
                        transform: translateY(-2px);
                        box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
                    }
                </style>
            </head>
            <body>
                <div class="study-sheet">
                    <div class="sheet-header">
                        <h1>📄 Study Sheet</h1>
                        <div class="sheet-meta">
                            <span id="sheet-date"></span>
                            <span id="sheet-word-count"></span>
                        </div>
                    </div>
                    <div class="sheet-content">
                        ${sections.map((section, i) => `
                            <div class="section" id="section-${i}">
                                <h2>${section.split('\\n')[0]?.replace('## ', '').replace('# ', '') || 'Section ' + (i + 1)}</h2>
                                <div class="section-body">${section.trim().replace(/\\n/g, '<br>')}</div>
                            </div>
                        `).join('')}
                    </div>
                    <div class="sheet-footer">
                        <button onclick="window.print()">🖨️ Print</button>
                        <button onclick="window.close()">✕ Close</button>
                    </div>
                </div>
                <script>
                    document.getElementById('sheet-date').textContent = '${new Date().toLocaleDateString()}';
                    document.getElementById('sheet-word-count').textContent = '${content.split(' ').length} words';
                </script>
            </body>
            </html>
        `;

        return html;
    }

    async renderStudySheet() {
        if (!this.results || !this.results.study_sheet) {
            throw new Error('No study sheet to display');
        }

        const container = document.getElementById('sheet-container');
        if (!container) return;

        container.innerHTML = `
            <div class="sheet-display">
                <div class="sheet-header">
                    <h2>📄 Study Sheet Preview</h2>
                </div>
                <div class="sheet-preview" style="background: white; padding: 30px; border-radius: 8px; border: 1px solid #e5e7eb;">
                    ${this.results.study_sheet}
                </div>
            </div>
        `;
    }

    async analyzeForQuiz() {
        if (!this.results || !this.results.study_sheet) {
            throw new Error('No study sheet to analyze');
        }

        const content = this.results.study_sheet;
        
        // Extract questions
        const questions = [];
        const qRegex = /(\?([^?]*)\?)/g;
        let match;
        
        while ((match = qRegex.exec(content)) !== null) {
            const q = match[2]?.trim().replace(/["']+/g, '') + '?';
            questions.push(q);
        }

        // Extract definitions (term: definition pattern)
        const definitions = [];
        const defRegex = /(\w+(?:\s+\w+)?)\s*[:=]\s*(.+?)(?=\n\d+\.|\n\w+\s*[:=]|\Z)/g;
        let defMatch;
        
        while ((defMatch = defRegex.exec(content)) !== null) {
            definitions.push({
                term: defMatch[1]?.trim(),
                definition: defMatch[2]?.trim().substring(0, 100)
            });
        }

        return {
            questions,
            definitions
        };
    }

    async createQuizFromSheet() {
        const analysis = await this.analyzeForQuiz();

        const quizQuestions = [];

        // MCQ questions from definitions
        for (let i = 0; i < Math.min(5, definitions.length); i++) {
            quizQuestions.push({
                id: `q-${i}`,
                type: 'mcq',
                question: `What is ${definitions[i].term}?`,
                options: [
                    { text: definitions[i].definition, isCorrect: true },
                    { text: 'Incorrect answer 1', isCorrect: false },
                    { text: 'Incorrect answer 2', isCorrect: false },
                    { text: 'Incorrect answer 3', isCorrect: false }
                ],
                correctAnswer: definitions[i].definition,
                explanation: `The correct answer is **${definitions[i].definition}**. This is the definition of ${definitions[i].term}.`
            });
        }

        // Short answer questions
        for (let i = 0; i < Math.min(3, questions.length); i++) {
            quizQuestions.push({
                id: `qa-${i}`,
                type: 'short_answer',
                question: questions[i],
                answer: 'See material for answer',
                explanation: 'This question tests your understanding from the material.'
            });
        }

        return quizQuestions;
    }
}

// Export instance
let studySheetEngine = new StudySheetEngine();