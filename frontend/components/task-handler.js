// Task Handler Component - Integrated with Flask API
class TaskHandler {
    constructor() {
        this.selectedTask = null;
        this.files = [];
        this.apiBase = window.API_BASE_URL || 'http://localhost:5000';
        this.init();
    }

    async init() {
        this.initUploadTab();
        this.initPlanTab();
        this.initQuizTab();
        this.initSheetTab();
        this.initSpeechTab();
    }

    async initUploadTab() {
        // Initialize on upload tab - ready for file uploads
        this.uploadCallback = null;
    }

    async initPlanTab() {
        this.planCallback = async (files, goals) => {
            this.showLoading('Generating your study plan...', '⏳');
            
            try {
                // Upload files first
                await this.uploadFiles(files);
                
                // Generate plan via API
                const result = await this.generateStudyPlan(files, goals);
                this.closeLoading();
                
                this.showResults('Study Plan', '✅ Study Plan Generated Successfully!\n\n' + result.content);
                window.results = { ...result, type: 'plan' };
                
                // Auto-download
                this.autoDownloadFile('study_plan.md', result.content);
                
            } catch (error) {
                this.closeLoading();
                console.error('Plan generation error:', error);
                this.showResults('Error', '❌ ' + (error.message || 'Failed to generate study plan'));
            }
        };
    }

    async initQuizTab() {
        this.quizCallback = async (files, type) => {
            this.showLoading('Creating practice questions...', '📝');
            
            try {
                // Upload files first
                await this.uploadFiles(files);
                
                // Generate quiz via API
                const result = await this.generateQuiz(files, {
                    question_type: type,
                    num_questions: 5
                });
                this.closeLoading();
                
                this.showResults('Quiz', '✅ Quiz Generated Successfully!\n\n' + this.formatQuizResult(result));
                window.results = { ...result, type: 'quiz' };
                
                // Auto-download
                this.autoDownloadFile('quiz_questions.md', result.content || JSON.stringify(result, null, 2));
                
            } catch (error) {
                this.closeLoading();
                console.error('Quiz generation error:', error);
                this.showResults('Error', '❌ ' + (error.message || 'Failed to generate quiz'));
            }
        };
    }

    async initSheetTab() {
        this.sheetCallback = async (files) => {
            this.showLoading('Creating study sheet...', '📄');
            
            try {
                // Upload files first
                await this.uploadFiles(files);
                
                // Generate study sheet via API
                const result = await this.generateStudySheet(files);
                this.closeLoading();
                
                this.showResults('Study Sheet', '✅ Study Sheet Created Successfully!\n\n' + result.content);
                window.results = { ...result, type: 'sheet' };
                
                // Auto-download
                this.autoDownloadFile('study_sheet.md', result.content);
                
            } catch (error) {
                this.closeLoading();
                console.error('Study sheet error:', error);
                this.showResults('Error', '❌ ' + (error.message || 'Failed to create study sheet'));
            }
        };
    }

    async initSpeechTab() {
        this.speechCallback = async (files) => {
            this.showLoading('Analyzing speech content...', '🎤');
            
            try {
                // Upload files first
                await this.uploadFiles(files);
                
                // Generate speech guide via API
                const result = await this.generateSpeechGuide(files);
                this.closeLoading();
                
                this.showResults('Speech Guide', '✅ Speech Guide Generated Successfully!\n\n' + result.content);
                window.results = { ...result, type: 'speech' };
                
                // Auto-download
                this.autoDownloadFile('speech_guide.md', result.content);
                
            } catch (error) {
                this.closeLoading();
                console.error('Speech analysis error:', error);
                this.showResults('Error', '❌ ' + (error.message || 'Failed to generate speech guide'));
            }
        };
    }

    showTab(tabName) {
        // Hide all tabs
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.add('hidden');
        });

        // Show selected tab
        const selectedTab = document.getElementById(`${tabName}-tab`);
        if (selectedTab) {
            selectedTab.classList.remove('hidden');
        }
    }

    selectTask(taskType) {
        this.selectedTask = taskType;
        
        // Hide all task buttons
        document.querySelectorAll('.task-btn').forEach(btn => {
            btn.classList.remove('ring-2', 'ring-offset-2', 'scale-105');
            btn.classList.add('scale-100');
        });

        // Show selected button with animation
        const selectedBtn = document.querySelector(`.task-btn[onclick="selectTask('${taskType}')"]`);
        if (selectedBtn) {
            selectedBtn.classList.add('ring-2', 'ring-offset-2', 'scale-105');
            selectedBtn.classList.remove('scale-100');
        }
    }

    async triggerFileUpload() {
        const input = document.getElementById('file-input');
        this.handleFiles(input.files);
    }

    handleFiles(fileList) {
        const files = Array.from(fileList);
        const uploadedFiles = [];
        const errors = [];

        for (const file of files) {
            // Check file type
            const ext = file.name.split('.').pop().toLowerCase();
            const supportedTypes = ['txt', 'md', 'py', 'js', 'json', 'txt'];
            
            if (!supportedTypes.includes(ext)) {
                errors.push(`Unsupported file type: ${ext}`);
                continue;
            }

            // Read file content
            const reader = new FileReader();
            reader.onload = (e) => {
                const fileInfo = {
                    name: file.name,
                    content: e.target.result,
                    type: 'text',
                    ext: ext,
                    lineCount: this.countLines(e.target.result),
                    wordCount: this.countWords(e.target.result),
                    size: e.target.result.length
                };

                uploadedFiles.push(fileInfo);
                this.updateUploadedFilesList(uploadedFiles);

                // If all files loaded
                if (uploadedFiles.length === files.length) {
                    this.files = uploadedFiles;
                    this.uploaded = true;
                    this.showUploadComplete();
                }
            };
            reader.onerror = () => {
                errors.push(`Failed to read: ${file.name}`);
                if (uploadedFiles.length === files.length) {
                    this.files = uploadedFiles;
                    this.uploaded = true;
                    this.showUploadComplete();
                }
            };
            reader.readAsText(file);
        }

        if (errors.length > 0) {
            console.error('Upload errors:', errors);
        }
    }

    countLines(content) {
        if (!content) return 0;
        return content.split('\n').filter(line => line.trim()).length;
    }

    countWords(content) {
        if (!content) return 0;
        return content.trim().split(/\s+/).filter(word => word.length > 0).length;
    }

    updateUploadedFilesList(files) {
        const container = document.getElementById('uploaded-files');
        if (!container) return;

        container.innerHTML = '';

        files.forEach((file, index) => {
            const fileItem = document.createElement('div');
            fileItem.className = 'bg-white/10 border border-white/20 rounded-lg p-4 flex items-center justify-between';
            
            const info = document.createElement('div');
            info.className = 'flex-1';
            info.innerHTML = `
                <div class="flex items-center space-x-3">
                    <div class="w-10 h-10 bg-purple-600/50 rounded-full flex items-center justify-center">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H9a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l2.414 2.414a1 1 0 00.707.293h.008a2 2 0 012 2v8a2 2 0 01-2 2H3"></path>
                        </svg>
                    </div>
                    <div>
                        <div class="font-medium text-white">${file.name}</div>
                        <div class="text-sm text-white/50">
                            ${file.wordCount} words • ${file.lineCount} lines • ${Math.round(file.size / 1024)} KB
                        </div>
                    </div>
                </div>
            `;

            const removeBtn = document.createElement('button');
            removeBtn.className = 'px-3 py-1 bg-red-500/20 hover:bg-red-500/40 text-red-300 rounded-lg transition-all';
            removeBtn.innerHTML = '🗑️ Remove';
            removeBtn.onclick = () => this.removeFile(index);

            fileItem.appendChild(info);
            fileItem.appendChild(removeBtn);
            container.appendChild(fileItem);
        });
    }

    removeFile(index) {
        this.files.splice(index, 1);
        this.updateUploadedFilesList(this.files);
        
        if (this.files.length === 0) {
            this.uploaded = false;
            this.hideDropZone();
        }

        // Update file dropdowns
        this.updateFileDropdowns();

        // If a task was selected with removed file, reset selection
        if (this.selectedTask && this.selectedTask !== 'summary') {
            this.selectedTask = null;
            document.querySelectorAll('.task-btn').forEach(btn => {
                btn.classList.remove('ring-2', 'ring-offset-2', 'scale-105');
                btn.classList.add('scale-100');
            });
        }
    }

    async uploadFiles(fileObjects = null) {
        if (!fileObjects && this.files.length === 0) {
            this.showResults('Info', 'Please upload files first!');
            return;
        }

        const filesToSend = fileObjects || this.files;

        try {
            const response = await fetch(`${this.apiBase}/api/upload`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    files: filesToSend.map(f => ({
                        name: f.name,
                        content: f.content,
                        type: f.type,
                        ext: f.ext
                    }))
                })
            });

            if (!response.ok) {
                throw new Error(`Upload failed with status ${response.status}`);
            }

            const result = await response.json();
            
            // Update local state
            this.files = result.files;
            this.uploaded = true;

            // Reset file dropdowns
            this.updateFileDropdowns();

            return result;

        } catch (error) {
            console.error('Upload error:', error);
            throw error;
        }
    }

    updateFileDropdowns() {
        ['flashcard-file-select', 'quiz-file-select', 'sheet-file-select', 'speech-file-select'].forEach(id => {
            const select = document.getElementById(id);
            if (select) {
                const currentValue = select.value;
                select.innerHTML = '<option value="">Select a file...</option>';
                this.files.forEach(file => {
                    const option = document.createElement('option');
                    option.value = file.id;
                    option.textContent = file.name;
                    select.appendChild(option);
                });
                select.value = currentValue;
            }
        });
    }

    async generateQuiz(files, options) {
        const data = {
            files: files.map(f => f.id),
            options: {
                numQuestions: options.num_questions || 5,
                questionType: options.question_type || 'mcq'
            }
        };

        const response = await fetch(`${this.apiBase}/api/quiz`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to generate quiz');
        }

        return await response.json();
    }

    async generateStudySheet(files) {
        const data = {
            files: files.map(f => f.id)
        };

        const response = await fetch(`${this.apiBase}/api/study-sheet`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to create study sheet');
        }

        return await response.json();
    }

    async generateSpeechGuide(files) {
        const data = {
            files: files.map(f => f.id)
        };

        const response = await fetch(`${this.apiBase}/api/speech`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to generate speech guide');
        }

        return await response.json();
    }

    async generateStudyPlan(files, options) {
        const data = {
            files: files.map(f => f.id),
            options: {
                goal: options.goal || 'exam',
                days: options.days || 7,
                focus: options.focus || ''
            }
        };

        const response = await fetch(`${this.apiBase}/api/plan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to generate study plan');
        }

        return await response.json();
    }

    async analyzeContent(files, taskType, options) {
        if (taskType === 'plan') {
            return await this.generateStudyPlan(files, options);
        } else if (taskType === 'quiz') {
            return await this.generateQuiz(files, options);
        } else if (taskType === 'sheet') {
            return await this.generateStudySheet(files);
        } else if (taskType === 'speech') {
            return await this.generateSpeechGuide(files);
        }

        // Upload and analyze in one call
        await this.uploadFiles(files);

        const data = {
            files: files.map(f => f.id),
            taskType: taskType,
            options: options || {}
        };

        const response = await fetch(`${this.apiBase}/api/analyze`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to analyze content');
        }

        return await response.json();
    }

    formatQuizResult(result) {
        if (result.quiz && Array.isArray(result.quiz)) {
            return result.quiz.map(q => {
                let optionsStr = q.options.map(o => `  - ${o}`).join('\n');
                return `${q.question}\n\n${optionsStr}\n\n**Answer:** ${q.correct_answer}\n\n${q.explanation}`;
            }).join('\n\n---\n\n');
        } else if (result.quiz) {
            return result.quiz;
        }
        return 'Quiz not generated';
    }

    showLoading(message, icon) {
        this.loadingMessage = message;
        this.loadingIcon = icon;
        this.showResultsLoading(message, icon);
    }

    closeLoading() {
        this.loadingMessage = null;
        this.loadingIcon = null;
    }

    showResults(title, content) {
        // Update title display
        const titleEl = document.getElementById('results-title');
        if (titleEl) {
            titleEl.textContent = title;
        }

        // Update content display
        const contentEl = document.getElementById('results-content');
        if (contentEl) {
            contentEl.innerHTML = content;
        }

        window.results = { title, content };
    }

    showResultsLoading(message, icon) {
        const resultsPanel = document.getElementById('results-panel-desktop');
        const toolbar = document.getElementById('bottom-toolbar-desktop');
        
        if (resultsPanel) {
            resultsPanel.classList.remove('hidden');
        }
        
        if (toolbar) {
            toolbar.classList.add('hidden');
        }

        const contentDiv = document.createElement('div');
        contentDiv.id = 'loading-indicator';
        contentDiv.className = 'text-center py-8';
        contentDiv.innerHTML = `
            <div class="text-6xl mb-4 flex justify-center">${icon}</div>
            <p class="text-xl text-purple-300 font-medium">${message}</p>
        `;

        const contentEl = document.getElementById('results-content');
        if (contentEl) {
            contentEl.innerHTML = '';
            contentEl.appendChild(contentDiv);
        }
    }

    autoDownloadFile(filename, content) {
        const blob = new Blob([content], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    async saveToFile(filename, content) {
        this.autoDownloadFile(filename, content);
    }

    async generateSummary(options) {
        if (!this.files || this.files.length === 0) {
            this.showResults('Error', 'Please upload files first!');
            return;
        }

        try {
            const result = await this.analyzeContent(this.files, 'summary', options);
            return result;
        } catch (error) {
            throw error;
        }
    }

    async generateFlashcards(options) {
        if (!this.files || this.files.length === 0) {
            this.showResults('Error', 'Please upload files first!');
            return;
        }

        try {
            const result = await this.analyzeContent(this.files, 'flashcards', options);
            return result;
        } catch (error) {
            throw error;
        }
    }

    async deleteFlashcards() {
        // In a real app, this would call an API to delete
        // For now, we clear the local state
        flashcards = [];
        window.results = null;
        this.selectedTask = null;
        document.querySelectorAll('.task-btn').forEach(btn => {
            btn.classList.remove('ring-2', 'ring-offset-2', 'scale-105');
            btn.classList.add('scale-100');
        });
    }

    async generateStudySheet(options) {
        if (!this.files || this.files.length === 0) {
            this.showResults('Error', 'Please upload files first!');
            return;
        }

        try {
            const result = await this.analyzeContent(this.files, 'study-sheet', options);
            return result;
        } catch (error) {
            throw error;
        }
    }

    async analyzeSpeech(options) {
        if (!this.files || this.files.length === 0) {
            this.showResults('Error', 'Please upload files first!');
            return;
        }

        try {
            const result = await this.analyzeContent(this.files, 'speech', options);
            return result;
        } catch (error) {
            throw error;
        }
    }

    updateStudyLevel(level) {
        study_level = parseInt(level);
        this.showResults('Settings', `Study level updated to: ${level}`);
    }

    updateDepth(level) {
        depth = parseInt(level);
        this.showResults('Settings', `Depth updated to: ${level}`);
    }
}

// Export instance
const taskHandler = new TaskHandler();
// ============================================================
// Global helpers used by index.html (paste BELOW the line:
//     const taskHandler = new TaskHandler();
// ============================================================
function mdToHtml(md) {
  const inline = s => s
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
  const out = [];
  let list = null;
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
 
  for (const raw of esc(md).split('\n')) {
    const line = raw.trim();
    if (!line) { close(); continue; }
 
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    const ul = line.match(/^[-*\u2022]\s+(.*)$/);
    const ol = line.match(/^\d+[.)]\s+(.*)$/);
 
    if (h) {
      close();
      const [, hashes, text] = h;
      const n = Math.min(hashes.length + 1, 5);
      out.push(`<h${n} class="md-h">${inline(text)}</h${n}>`);
    } else if (ul) {
      const [, text] = ul;
      if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; }
      out.push(`<li>${inline(text)}</li>`);
    } else if (ol) {
      const [, text] = ol;
      if (list !== 'ol') { close(); out.push('<ol>'); list = 'ol'; }
      out.push(`<li>${inline(text)}</li>`);
    } else if (/^-{3,}$/.test(line)) {
      close();
      out.push('<hr>');
    } else {
      close();
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  close();
  return out.join('\n');
}

function showMarkdownPanel(title, md) {
  document.getElementById('results-panel-desktop').classList.remove('hidden');
  document.getElementById('results-title').textContent = title;
  document.getElementById('results-content').innerHTML = `<div class="md">${mdToHtml(md)}</div>`;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function toText(v) {
  return typeof v === 'string' ? v : JSON.stringify(v, null, 2);
}

function showPanel(title, text) {
  document.getElementById('results-panel-desktop').classList.remove('hidden');
  document.getElementById('results-title').textContent = title;
  document.getElementById('results-content').innerHTML =
    `<pre class="whitespace-pre-wrap text-white/90 text-sm">${esc(text)}</pre>`;
}

const GEN_ACCENTS = {
  flashcards: '#5eead4',
  quiz: '#fdba74',
  sheet: '#fde047',
  speech: '#f9a8c0',
  plan: '#93c5fd'
};


let genTimer = null;
let genController = null;


async function post(path, body, signal) {
  const r = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
    signal
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data.error) throw new Error(data.error || `Request failed (${r.status})`);
  return data;
}


function showGenerating(title, message, tool) {
  const overlay = document.getElementById('loading-overlay');
  overlay.style.setProperty('--gen-accent', GEN_ACCENTS[tool] || '#aac79b');
  document.getElementById('gen-title').textContent = title;
  document.getElementById('gen-message').textContent = message || 'The AI is working on your material.';
  document.getElementById('gen-elapsed').textContent = '0:00';
  document.getElementById('gen-slow').style.display = 'none';
  overlay.style.display = 'flex';


  const start = Date.now();
  clearInterval(genTimer);
  genTimer = setInterval(() => {
    const s = Math.floor((Date.now() - start) / 1000);
    document.getElementById('gen-elapsed').textContent =
      `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (s >= 20) document.getElementById('gen-slow').style.display = 'block';
  }, 1000);
}


function hideGenerating() {
  clearInterval(genTimer);
  genTimer = null;
  document.getElementById('loading-overlay').style.display = 'none';
}


function cancelGeneration() {
  if (genController) genController.abort();
  hideGenerating();
}


async function withGenerating(title, message, tool, fn) {
  genController = new AbortController();
  showGenerating(title, message, tool);
  try {
    return await fn(genController.signal);
  } finally {
    hideGenerating();
    genController = null;
  }
}


function handleError(e) {
  if (e.name === 'AbortError') return;
  showPanel('Error', e.message);
}


async function run(title, path, body, field, tool) {
  try {
    const d = await withGenerating(
      `Generating ${title}`,
      'The AI is reading your notes and writing the result.',
      tool,
      signal => post(path, body, signal)
    );
    showPanel(title, toText(d[field]));
  } catch (e) {
    handleError(e);
  }
}


function switchTab(name) {
  taskHandler.showTab(name);
  document.querySelectorAll('.nav-link').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === name);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function selectTask(t) {
  taskHandler.selectTask(t);
  if (['plan', 'flashcards', 'quiz', 'sheet'].includes(t)) switchTab(t);
}

function triggerFileUpload() { document.getElementById('file-input').click(); }

const BINARY_EXTS = ['pdf', 'docx'];

function readAsBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function readAsPlainText(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsText(file);
  });
}

async function handleFiles(fileList) {
  const errors = [];

  const items = await Promise.all(Array.from(fileList).map(async f => {
    const ext = f.name.split('.').pop().toLowerCase();
    try {
      if (BINARY_EXTS.includes(ext)) {
        const d = await post('/api/extract', { name: f.name, data: await readAsBase64(f) });
        return { name: f.name, content: d.content, type: 'text', ext };
      }
      return { name: f.name, content: await readAsPlainText(f), type: 'text', ext };
    } catch (e) {
      errors.push(`${f.name}: ${e.message}`);
      return null;
    }
  }));

  const files = items.filter(Boolean);

  if (files.length) {
    const existing = (taskHandler.files || [])
      .filter(e => !files.some(n => n.name === e.name))
      .map(f => ({ name: f.name, content: f.content, type: f.type, ext: f.ext }));

    try {
      const res = await post('/api/upload', { files: [...existing, ...files] });
      taskHandler.files = res.files;
      taskHandler.updateUploadedFilesList(res.files);
      taskHandler.updateFileDropdowns();
      const count = document.getElementById('files-count');
      if (count) count.textContent = `${res.count} files uploaded`;
      refreshUploadStatus();
    } catch (e) {
      errors.push(e.message);
    }
  }

  if (errors.length) showPanel('Upload problem', errors.join('\n'));
  document.getElementById('file-input').value = '';
}


function refreshUploadStatus() {
  const n = (taskHandler.files || []).length;
  const text = n
    ? `${n} file${n === 1 ? '' : 's'}: ${taskHandler.files.map(f => f.name).join(', ')}`
    : 'No files added';
  document.querySelectorAll('.upload-status').forEach(el => { el.textContent = text; });
  const navCount = document.getElementById('nav-file-count');
  if (navCount) navCount.textContent = `${n} file${n === 1 ? '' : 's'}`;
}

let quizType = 'mcq';
function selectQuizType(t) {
  const key = String(t).toLowerCase().replace(/[\s-]+/g, '_');
  quizType = { multiple_choice: 'mcq', multiple: 'mcq', mcq: 'mcq',
               short_answer: 'short_answer', short: 'short_answer',
               matching: 'matching', match: 'matching' }[key] || 'mcq';
}

async function generateFlashcards() {
  if (!taskHandler.files.length) {
    showPanel('Flashcards', 'Add a file first with the "Add files" button.');
    return;
  }
  try {
    const d = await withGenerating(
      'Generating flashcards',
      'Reading your notes and writing cards.',
      'flashcards',
      signal => post('/api/flashcards', { num_cards: 10 }, signal)
    );
    renderFlashcards(d.flashcards);
  } catch (e) {
    handleError(e);
  }
}


function renderFlashcards(cards) {
  document.getElementById('flashcard-workspace').classList.remove('hidden');
  const box = document.getElementById('flashcards-container');
  box.className = 'fc-grid';

  if (!cards.length) {
    box.innerHTML = '<p class="fc-empty">No cards found. Try notes written as "Term: definition" or "X is Y".</p>';
    return;
  }

  box.innerHTML = cards.map((c, i) => `
    <div class="fc-card fc-c${i % 6}" onclick="toggleCard(this)">
      <div class="fc-label">Card ${i + 1} · Question</div>
      <div class="fc-question">${esc(c.front)}</div>
      <div class="fc-answer">
        <div class="fc-answer-label">Answer</div>
        ${esc(c.back)}
      </div>
      <div class="fc-hint">Click to reveal answer</div>
    </div>`).join('');
}

function toggleCard(el) {
  const open = el.classList.toggle('is-open');
  el.querySelector('.fc-hint').textContent = open ? 'Click to hide answer' : 'Click to reveal answer';
}

function deleteAllFlashcards() {
  document.getElementById('flashcards-container').innerHTML = '';
  document.getElementById('flashcard-workspace').classList.add('hidden');
}

async function generateStudySheet() {
  if (!taskHandler.files.length) {
    showPanel('Study Sheet', 'Add a file first with the "Add files" button.');
    return;
  }
  try {
    const d = await withGenerating(
      'Generating study sheet',
      'Organising key concepts and terms.',
      'sheet',
      signal => post('/api/study-sheet', {}, signal)
    );
    showMarkdownPanel('Study Sheet', toText(d.study_sheet));
  } catch (e) {
    handleError(e);
  }
}

function generateSpeechGuide() { return run('Speech Guide', '/api/speech', {}, 'speech_guide'); }
async function generateStudyPlan() {
  if (!taskHandler.files.length) {
    showPanel('Study Plan', 'Add a file first with the "Add files" button.');
    return;
  }
  const days = Math.max(1, Math.min(Number(document.getElementById('plan-days').value) || 7, 30));
  const body = {
    goal: document.getElementById('plan-goal').value,
    days,
    focus: document.getElementById('plan-focus').value
  };
  try {
    const d = await withGenerating(
      `Generating ${days}-day plan`,
      'Building a day-by-day schedule from your notes.',
      'plan',
      signal => post('/api/plan', body, signal)
    );
    showMarkdownPanel('Study Plan', toText(d.study_plan));
  } catch (e) {
    handleError(e);
  }
}

function closeResults() {
  document.getElementById('results-panel-desktop').classList.add('hidden');
  const tb = document.getElementById('bottom-toolbar-desktop');
  if (tb) tb.classList.remove('hidden');
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeResults();
});
function toggleToolbar() {}

// ===== Interactive quiz player =====
class QuizPlayer {
  constructor() {
    this.questions = [];
    this.index = 0;
    this.score = 0;
    this.missed = [];
    this.answered = false;
  }

  static normalize(q, i) {
    const options = (q.options || []).map(o => (typeof o === 'string' ? o : (o.text || String(o))));
    let answer = q.answer ?? q.correct_answer ?? q.correctAnswer ?? '';
    if (!answer && Array.isArray(q.options)) {
      const hit = q.options.find(o => o && o.isCorrect);
      if (hit) answer = hit.text;
    }
    answer = String(answer);
    if (options.length && /^[A-Da-d]$/.test(answer.trim())) {
      answer = options['ABCD'.indexOf(answer.trim().toUpperCase())] || answer;
    }
    return {
      question: q.question || String(q),
      options,
      answer,
      explanation: q.explanation || '',
      type: q.type || (options.length ? 'mcq' : 'short_answer')
    };
  }

  start(rawQuestions) {
    this.questions = rawQuestions.map(QuizPlayer.normalize);
    this.restart();
  }

  restart() {
    this.index = 0;
    this.score = 0;
    this.missed = [];
    this.render();
  }

  retryMissed() {
    if (!this.missed.length) return;
    this.questions = this.missed.slice();
    this.restart();
  }

  mount(html) {
    document.getElementById('results-panel-desktop').classList.remove('hidden');
    document.getElementById('results-title').textContent = 'Quiz';
    document.getElementById('results-content').innerHTML = html;
  }

  render() {
    this.answered = false;
    if (this.index >= this.questions.length) return this.finish();
    const q = this.questions[this.index];
    const n = this.index + 1, total = this.questions.length;
    const pct = Math.round((this.index / total) * 100);

    let body;
    if (q.options.length) {
      body = '<div class="qz-options">' + q.options.map((o, i) =>
        `<button class="qz-option" onclick="quizPlayer.pick(${i})">${esc(o)}</button>`
      ).join('') + '</div>';
    } else {
      body = `
        <textarea id="qz-input" class="qz-input" rows="3" placeholder="Type your answer..."></textarea>
        <button class="qz-btn" id="qz-submit" onclick="quizPlayer.submitShort()">Submit answer</button>`;
    }

    this.mount(`
      <div class="qz">
        <div class="qz-top"><span>Question ${n} of ${total}</span><span>Score: ${this.score}</span></div>
        <div class="qz-bar"><div class="qz-bar-fill" style="width:${pct}%"></div></div>
        <div class="qz-question">${esc(q.question)}</div>
        ${body}
        <div id="qz-feedback"></div>
      </div>`);
  }

  pick(i) {
    if (this.answered) return;
    this.answered = true;
    const q = this.questions[this.index];
    const norm = s => String(s).trim().toLowerCase();
    const buttons = document.querySelectorAll('.qz-option');
    let correct = false;

    buttons.forEach((btn, j) => {
      btn.disabled = true;
      if (norm(q.options[j]) === norm(q.answer)) btn.classList.add('qz-correct');
    });
    if (norm(q.options[i]) === norm(q.answer)) {
      correct = true;
    } else {
      buttons[i].classList.add('qz-wrong');
    }
    this.record(correct, q);
  }

async submitShort() {
    if (this.answered) return;
    const q = this.questions[this.index];
    const input = document.getElementById('qz-input');
    const userAnswer = input.value.trim();
    if (!userAnswer) { input.focus(); return; }

    this.answered = true;
    input.disabled = true;
    document.getElementById('qz-submit').style.display = 'none';
    const fb = document.getElementById('qz-feedback');
    fb.innerHTML = '<div class="qz-grading"><span class="qz-spin"></span> Grading your answer...</div>';

    let d;
    try {
      d = await post('/api/grade', {
        question: q.question,
        correct_answer: q.answer,
        user_answer: userAnswer,
        explanation: q.explanation
      });
    } catch (e) {
      this.answered = false;
      this.reveal();
      return;
    }

    const verdict = ['correct', 'partial', 'incorrect'].includes(d.verdict) ? d.verdict : 'incorrect';
    const points = verdict === 'correct' ? 1 : verdict === 'partial' ? 0.5 : 0;
    this.score += points;
    if (points < 1) this.missed.push(q);

    const label = { correct: 'Correct!', partial: 'Partly correct', incorrect: 'Not quite.' }[verdict];
    const cls = { correct: 'qz-good-text', partial: 'qz-part-text', incorrect: 'qz-bad-text' }[verdict];
    const last = this.index + 1 >= this.questions.length;
    document.querySelector('.qz-top span:last-child').textContent = `Score: ${this.score}`;

    fb.innerHTML = `
      <div class="qz-result ${cls}">${label}</div>
      ${d.feedback ? `<div class="qz-explain">${esc(d.feedback)}</div>` : ''}
      <div class="qz-answer"><strong>Reference answer:</strong> ${esc(q.answer)}</div>
      ${q.explanation ? `<div class="qz-explain">${esc(q.explanation)}</div>` : ''}
      <button class="qz-btn" onclick="quizPlayer.next()">${last ? 'See results' : 'Next question'}</button>`;
  }

  reveal() {
    if (this.answered) return;
    this.answered = true;
    const q = this.questions[this.index];
    document.getElementById('qz-input').disabled = true;
    document.getElementById('qz-feedback').innerHTML = `
      <div class="qz-answer"><strong>Answer:</strong> ${esc(q.answer)}</div>
      ${q.explanation ? `<div class="qz-explain">${esc(q.explanation)}</div>` : ''}
      <div class="qz-row">
        <button class="qz-btn qz-good" onclick="quizPlayer.selfGrade(true)">I got it</button>
        <button class="qz-btn qz-bad" onclick="quizPlayer.selfGrade(false)">Missed it</button>
      </div>`;
  }

  selfGrade(correct) {
    const q = this.questions[this.index];
    if (correct) this.score++; else this.missed.push(q);
    this.index++;
    this.render();
  }

  record(correct, q) {
    if (correct) this.score++; else this.missed.push(q);
    const last = this.index + 1 >= this.questions.length;
    document.querySelector('.qz-top span:last-child').textContent = `Score: ${this.score}`;
    document.getElementById('qz-feedback').innerHTML = `
      <div class="qz-result ${correct ? 'qz-good-text' : 'qz-bad-text'}">${correct ? 'Correct!' : 'Not quite.'}</div>
      ${correct ? '' : `<div class="qz-answer"><strong>Answer:</strong> ${esc(q.answer)}</div>`}
      ${q.explanation ? `<div class="qz-explain">${esc(q.explanation)}</div>` : ''}
      <button class="qz-btn" onclick="quizPlayer.next()">${last ? 'See results' : 'Next question'}</button>`;
  }

  next() {
    this.index++;
    this.render();
  }

  finish() {
    const total = this.questions.length;
    const pct = total ? Math.round((this.score / total) * 100) : 0;
    const missedHtml = this.missed.length
      ? '<h4 class="qz-sub">Review these</h4>' + this.missed.map(q => `
          <div class="qz-missed">
            <div>${esc(q.question)}</div>
            <div class="qz-answer"><strong>Answer:</strong> ${esc(q.answer)}</div>
          </div>`).join('')
      : '<p>Perfect score. Nothing to review.</p>';

    this.mount(`
      <div class="qz">
        <div class="qz-final">${this.score} / ${total}</div>
        <div class="qz-pct">${pct}%</div>
        <div class="qz-row">
          <button class="qz-btn" onclick="quizPlayer.restart()">Restart</button>
          ${this.missed.length ? '<button class="qz-btn" onclick="quizPlayer.retryMissed()">Retry missed</button>' : ''}
        </div>
        ${missedHtml}
      </div>`);
  }
}

const quizPlayer = new QuizPlayer();

async function generateQuiz() {
  if (!taskHandler.files.length) {
    showPanel('Quiz', 'Add a file first with the "Add files" button.');
    return;
  }
  try {
    const d = await withGenerating(
      'Generating quiz',
      'Writing questions from your notes.',
      'quiz',
      signal => post('/api/quiz', { question_type: quizType, num_questions: 5 }, signal)
    );
    if (!d.quiz || !d.quiz.length) {
      showPanel('Quiz', 'No questions could be generated from this material.');
      return;
    }
    quizPlayer.start(d.quiz);
  } catch (e) {
    handleError(e);
  }
}
