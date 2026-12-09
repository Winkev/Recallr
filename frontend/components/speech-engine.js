// Speech Engine - Web Frontend Integration
// Handles speech analysis and memorization guide generation

class SpeechEngine {
    constructor() {
        this.speechGuides = [];
        this.apiBase = window.API_BASE_URL || 'http://localhost:5000';
        this.init();
    }

    init() {
        // Initialization complete
    }

    async generateSpeechGuide(fileIds, options = {}) {
        try {
            const response = await fetch(`${this.apiBase}/api/speech`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    files: Array.isArray(fileIds) ? fileIds : [fileIds],
                    options: options || {}
                })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Failed to generate speech guide');
            }

            const result = await response.json();
            this.processSpeechGuideResult(result);
            return result;

        } catch (error) {
            console.error('Speech guide generation error:', error);
            throw error;
        }
    }

    processSpeechGuideResult(result) {
        this.speechGuides = [result.speech_guide];
        this.results = result;

        this.displaySpeechGuide();
    }

    displaySpeechGuide() {
        const container = document.getElementById('speech-container');
        if (!container) return;

        const now = new Date();
        const dateStr = now.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });

        container.innerHTML = `
            <div class="speech-guide-container">
                <div class="guide-header">
                    <h1>🎤 Speech Memorization Guide</h1>
                    <p class="guide-date">Generated: ${dateStr}</p>
                </div>

                <div class="guide-content" style="padding: 30px;">
                    ${this.renderGuideSections()}
                </div>

                <div class="guide-actions" style="margin-top: 30px; display: flex; gap: 15px; flex-wrap: wrap;">
                    <button onclick="speechEngine.generatePracticeQuestions()" class="btn-practice">🎯 Generate Practice Questions</button>
                    <button onclick="speechEngine.createFlashcards()" class="btn-flashcards">📝 Create Flashcards</button>
                    <button onclick="speechEngine.exportSpeech()" class="btn-export">💾 Export Guide</button>
                </div>
            </div>
        `;
    }

    renderGuideSections() {
        const content = this.results?.speech_guide || '';
        
        const sections = [
            { title: '📖 Content Overview', prefix: '### 📖 Content:', contentPrefix: '### 📖 Content:' },
            { title: '📊 Suggested Structure', prefix: '## 📊 Suggested Structure', contentPrefix: '## 📊' },
            { title: '🧩 Chunking Plan', prefix: '## 🧩 Chunking Plan', contentPrefix: '## 🧩' },
            { title: '💡 Memorization Tips', prefix: '## 💡 Memorization Tips', contentPrefix: '## 💡' }
        ];

        let html = '';
        let currentSection = null;

        const lines = content.split('\n');
        
        for (const line of lines) {
            const trimmed = line.trim();
            let found = false;

            for (const section of sections) {
                if (trimmed === section.prefix || trimmed.includes(section.contentPrefix)) {
                    if (currentSection) {
                        html += this.renderSection(currentSection);
                    }
                    currentSection = {
                        title: section.title,
                        content: [trimmed]
                    };
                    found = true;
                    break;
                }
            }

            if (!found && currentSection && trimmed) {
                currentSection.content.push(trimmed);
            }

            if (trimmed === '---' && currentSection) {
                html += this.renderSection(currentSection);
                currentSection = null;
            }
        }

        if (currentSection) {
            html += this.renderSection(currentSection);
        }

        return html;
    }

    renderSection(section) {
        return `
            <div class="guide-section" style="margin: 25px 0;">
                <h2 class="section-title" style="font-size: 20px; color: #4c1d95; margin-bottom: 15px;">${section.title}</h2>
                <div class="section-content" style="color: #333; line-height: 1.8;">
                    ${section.content.map((line, i) => {
                        if (line.startsWith('# ') || line.startsWith('## ') || line.startsWith('### ')) {
                            return `<strong style="font-size: 16px; color: #4c1d95;">${line}</strong>`;
                        } else if (line.startsWith('- ')) {
                            return `<li style="margin: 8px 0;">${line.substring(2)}</li>`;
                        } else if (line.startsWith('### ')) {
                            return `<p style="font-weight: 500; margin: 15px 0;">${line}</p>`;
                        }
                        return `<p>${line}</p>`;
                    }).join('')}
                </div>
            </div>
        `;
    }

    async loadSpeechGuideFromAttachment(attachmentId, targetPath) {
        try {
            const result = await this.speechEngineApi.loadFileAttachment(attachmentId, targetPath);
            return targetPath;
        } catch (error) {
            console.error('Load speech guide error:', error);
            throw error;
        }
    }

    async exportSpeech() {
        const content = this.results?.speech_guide || '';
        
        // Save to file
        const blob = new Blob([content], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `speech_guide_${Date.now()}.md`;
        a.click();
        URL.revokeObjectURL(url);

        return content;
    }

    async exportSpeechAsPDF() {
        const content = this.results?.speech_guide || '';
        
        const htmlContent = this.convertToHTML(content);
        
        const doc = new window.paperworks.PDFDocument({
            paperSize: 'LETTER',
            orientation: 'portrait',
            margins: { top: 0.8, bottom: 0.8, left: 0.8, right: 0.8 }
        });

        const head = new window.paperworks.PDFStyleSheet();
        head.addRule('body', 'font-family', 'Georgia, serif');
        head.addRule('body', 'font-size', '12pt');
        head.addRule('h1', 'font-size', '24pt');
        head.addRule('h1', 'font-weight', 'bold');
        head.addRule('h2', 'font-size', '18pt');
        head.addRule('h2', 'font-weight', 'bold');
        head.addRule('.section', 'margin-top', '24pt');
        head.addRule('li', 'margin-bottom', '10px');

        doc.setHeadsheet(head);

        const contentDiv = document.createElement('div');
        contentDiv.innerHTML = htmlContent;
        const body = contentDiv.querySelector('body');
        body.style.margin = '0';

        doc.addPage(contentDiv);

        return doc;
    }

    convertToHTML(content) {
        const sections = this.parseSections(content);

        let html = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Speech Memorization Guide</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body {
                        background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4c1d95 100%);
                        min-height: 100vh;
                        padding: 40px 20px;
                    }
                    .speech-guide {
                        max-width: 900px;
                        margin: 0 auto;
                        background: rgba(255, 255, 255, 0.95);
                        border-radius: 20px;
                        padding: 50px;
                        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
                    }
                    .guide-header {
                        text-align: center;
                        margin-bottom: 40px;
                        padding-bottom: 30px;
                        border-bottom: 3px solid #7c3aed;
                    }
                    .guide-header h1 {
                        font-size: 36px;
                        color: #6d28d9;
                        text-transform: uppercase;
                        letter-spacing: 4px;
                        margin-bottom: 10px;
                        text-shadow: 2px 2px 4px rgba(126, 34, 206, 0.3);
                    }
                    .guide-header .guide-date {
                        font-size: 14px;
                        color: #6b7280;
                        font-style: italic;
                    }
                    .guide-section {
                        margin: 35px 0;
                        padding: 25px;
                        background: linear-gradient(135deg, rgba(124, 58, 237, 0.05) 0%, rgba(139, 92, 246, 0.08) 100%);
                        border-radius: 15px;
                        border: 2px solid rgba(124, 58, 237, 0.2);
                    }
                    .section-title {
                        font-size: 22px;
                        color: #7c3aed;
                        margin-bottom: 20px;
                        padding-bottom: 10px;
                        border-bottom: 2px solid #a78bfa;
                        font-weight: 700;
                    }
                    .section-content p, .section-content li {
                        color: #374151;
                        line-height: 1.9;
                    }
                    .section-content p {
                        font-size: 15px;
                        margin: 12px 0;
                    }
                    .section-content ul, .section-content ol {
                        margin-left: 30px;
                    }
                    .section-content li {
                        font-size: 15px;
                        margin: 10px 0;
                        padding-left: 20px;
                        position: relative;
                    }
                    .section-content li::before {
                        content: "•";
                        color: #7c3aed;
                        font-weight: bold;
                        position: absolute;
                        left: 0;
                    }
                    .section-content strong {
                        color: #6d28d9;
                        font-weight: 700;
                    }
                    .section-content .important {
                        background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
                        padding: 15px 20px;
                        border-radius: 10px;
                        border-left: 4px solid #f59e0b;
                        margin: 15px 0;
                    }
                    .section-content .note {
                        background: linear-gradient(135deg, rgba(167, 139, 248, 0.1) 0%, rgba(139, 92, 246, 0.15) 100%);
                        padding: 15px 20px;
                        border-radius: 10px;
                        border-left: 4px solid #a78bfa;
                        margin: 15px 0;
                    }
                    .section-content .highlight {
                        background: rgba(124, 58, 237, 0.08);
                        padding: 12px 18px;
                        border-radius: 8px;
                        border: 2px dashed rgba(124, 58, 237, 0.3);
                    }
                </style>
            </head>
            <body>
                <div class="speech-guide">
                    <div class="guide-header">
                        <h1>🎤 Speech Memorization Guide</h1>
                        <p class="guide-date" id="guide-date"></p>
                    </div>
                    <div class="guide-content">
                        ${sections.map((section, i) => `
                            <div class="guide-section" id="section-${i}">
                                <h2 class="section-title">${section.title}</h2>
                                <div class="section-content">
                                    ${section.content.map(line => {
                                        if (line.startsWith('# ') || line.startsWith('## ') || line.startsWith('### ')) {
                                            return `<h3 style="color: #6d28d9; font-size: 18px; margin: 20px 0 10px 0;">${line.replace(/^#+\s?/, '')}</h3>`;
                                        } else if (line.startsWith('- ')) {
                                            return `<li>${line.substring(2)}</li>`;
                                        } else if (line.startsWith('1. ') || line.startsWith('2. ') || line.startsWith('3. ')) {
                                            return `<li style="font-weight: 600;">${line}</li>`;
                                        }
                                        return `<p>${line.replace(/(\d+\.)?/g, '<strong>$&</strong>')}</p>`;
                                    }).join('')}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <script>
                    document.getElementById('guide-date').textContent = '${new Date().toLocaleString()}';
                </script>
            </body>
            </html>
        `;

        return html;
    }

    parseSections(content) {
        const sections = [];
        const lines = content.split('\n');
        let currentSection = null;

        const sectionPatterns = {
            'Content Overview': /### 📖 Content:|### 📖 Content Overview/,
            'Suggested Structure': /## 📊 Suggested Structure|## 📊 Structure/,
            'Chunking Plan': /## 🧩 Chunking Plan|## 🧩 Breakdown/,
            'Memorization Tips': /## 💡 Memorization Tips|## 💡 Tips/
        };

        const sectionTitlePatterns = {
            'Content Overview': /### 📖/,
            'Suggested Structure': /## 📊/,
            'Chunking Plan': /## 🧩/,
            'Memorization Tips': /## 💡/
        };

        for (const line of lines) {
            const trimmed = line.trim();

            const foundSection = Object.keys(sectionTitlePatterns).find(title => 
                sectionTitlePatterns[title].test(trimmed)
            );

            if (foundSection) {
                if (currentSection) {
                    sections.push(currentSection);
                }
                currentSection = {
                    title: foundSection,
                    content: [trimmed]
                };
            } else if (currentSection && trimmed) {
                currentSection.content.push(trimmed);
            }

            if (trimmed === '---' && currentSection) {
                sections.push(currentSection);
                currentSection = null;
            }
        }

        if (currentSection) {
            sections.push(currentSection);
        }

        return sections;
    }

    async generatePracticeQuestions() {
        const content = this.results?.speech_guide || '';
        
        const questions = [];
        
        // Extract tips and points as questions
        const lines = content.split('\n');
        let currentSection = null;

        for (const line of lines) {
            line = line.trim();
            
            if (line.startsWith('# ') || line.startsWith('## ') || line.startsWith('### ')) {
                if (currentSection) {
                    questions.push({
                        id: `speech-${questions.length}`,
                        section: currentSection?.title,
                        question: currentSection.content.join('. '),
                        answer: currentSection.content.join(' '),
                        type: 'short_answer'
                    });
                }
                currentSection = { title: line, content: [] };
            } else if (currentSection && line) {
                currentSection.content.push(line);
            }
        }

        if (currentSection) {
            questions.push({
                id: `speech-${questions.length}`,
                section: currentSection?.title,
                question: currentSection.content.join('. '),
                answer: currentSection.content.join(' '),
                type: 'short_answer'
            });
        }

        // Add memory checkpoint questions
        questions.push({
            id: 'checkpoint-1',
            section: 'Introduction',
            question: 'What is the main topic of the speech?',
            answer: 'See first section of speech guide',
            type: 'short_answer'
        });

        questions.push({
            id: 'checkpoint-2',
            section: 'Body Points',
            question: 'How many main points should I cover in the speech?',
            answer: 'Identify 3-5 key points from your material',
            type: 'short_answer'
        });

        return questions;
    }

    async createFlashcards() {
        const content = this.results?.speech_guide || '';
        
        const cards = [];
        const lines = content.split('\n');
        const currentCard = null;

        for (const line of lines) {
            const trimmed = line.trim();

            if (trimmed.startsWith('# ') || trimmed.startsWith('## ') || trimmed.startsWith('### ')) {
                if (currentCard) {
                    cards.push({
                        id: `card-${cards.length}`,
                        front: currentCard.title,
                        back: currentCard.content.join('. ')
                    });
                }
                currentCard = {
                    title: trimmed,
                    content: []
                };
            } else if (currentCard && trimmed) {
                currentCard.content.push(trimmed);
            }
        }

        if (currentCard) {
            cards.push({
                id: `card-${cards.length}`,
                front: currentCard.title,
                back: currentCard.content.join('. ')
            });
        }

        return cards;
    }

    async createSummary() {
        const content = this.results?.speech_guide || '';
        
        const lines = content.split('\n');
        const summaryLines = [];

        for (const line of lines) {
            const trimmed = line.trim();

            // Skip headers and section dividers
            if (trimmed.startsWith('# ') || trimmed.startsWith('## ') || trimmed.startsWith('### ')) {
                if (summaryLines.length > 0) {
                    summaryLines.push(trimmed);
                }
            } else if (trimmed.startsWith('- ')) {
                summaryLines.push(trimmed.substring(2));
            } else if (trimmed && trimmed.length > 30) {
                summaryLines.push(trimmed.substring(0, 150) + '...');
            }
        }

        return summaryLines.join('\n\n');
    }

    async analyzeStructure() {
        const content = this.results?.speech_guide || '';
        
        const lines = content.split('\n');
        const structure = {
            introduction: [],
            mainPoints: [],
            conclusion: []
        };

        let currentSection = 'introduction';

        for (const line of lines) {
            const trimmed = line.trim();

            if (trimmed.startsWith('# ') || trimmed.startsWith('## ')) {
                currentSection = 'introduction';
            } else if (trimmed.startsWith('## Conclusion') || trimmed.startsWith('## Thanks')) {
                currentSection = 'conclusion';
            } else if (trimmed.length > 3 && trimmed.length < 15) {
                currentSection = 'mainPoints';
            }

            if (trimmed.length > 5) {
                structure[currentSection].push(trimmed);
            }
        }

        return {
            ...structure,
            totalPoints: structure.mainPoints.reduce((sum, item) => sum + item.length, 0)
        };
    }
}

// Export instance
let speechEngine = new SpeechEngine();