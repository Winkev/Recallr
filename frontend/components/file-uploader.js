// File Uploader Component
class FileUploader {
    constructor() {
        this.files = [];
        this.uploaded = false;
        this.init();
    }

    init() {
        this.dropZone = document.getElementById('drop-zone');
        this.fileInput = document.getElementById('file-input');
        this.uploadsContainer = document.getElementById('uploaded-files');
        
        // Drag and drop events
        this.dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.dropZone.classList.add('border-purple-500');
            this.dropZone.classList.add('bg-purple-500/10');
        });

        this.dropZone.addEventListener('dragleave', (e) => {
            e.preventDefault();
            this.dropZone.classList.remove('border-purple-500');
            this.dropZone.classList.remove('bg-purple-500/10');
        });

        this.dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            this.dropZone.classList.remove('border-purple-500');
            this.dropZone.classList.remove('bg-purple-500/10');
            this.handleFiles(e.dataTransfer.files);
        });

        // Click to upload
        this.dropZone.addEventListener('click', () => {
            this.fileInput.click();
        });

        // File input change
        this.fileInput.addEventListener('change', (e) => {
            this.handleFiles(this.fileInput.files);
        });

        // Tab visibility listener
        document.addEventListener('tabSwitch', () => {
            this.updateUI();
        });
    }

    async handleFiles(fileList) {
        const newFiles = [];
        
        // Add new files to the list
        Array.from(fileList).forEach(file => {
            // Check file size (max 5MB per file)
            if (file.size > 5 * 1024 * 1024) {
                alert('File too large! Maximum file size is 5MB.');
                return;
            }

            const reader = new FileReader();
            
            reader.onload = (e) => {
                const content = e.target.result;
                
                // Get file extension
                const ext = file.name.split('.').pop().toLowerCase();
                
                const fileData = {
                    name: file.name,
                    content: content,
                    type: this.getSupportedType(ext),
                    ext: ext,
                    text: content,
                    id: `file-${Date.now()}-${Math.random().toString(36).substring(7)}`,
                    uploadedAt: new Date().toISOString(),
                    lineCount: this.countLines(content),
                    wordCount: this.countWords(content),
                    size: file.size
                };

                this.files.push(fileData);
                this.saveToFileManager(fileData);
                this.renderFileCard(fileData);
                this.uploaded = true;

                // Auto-switch to appropriate tab if only one file
                if (this.files.length === 1 && !this.uploaded) {
                    this.autoSelectTask(fileData.type);
                }

                this.updateUI();
            };

            reader.readAsText(file);
        });
    }

    getSupportedType(ext) {
        const supported = ['txt', 'md', 'py', 'js', 'json', 'csv', 'xlsx', 'docx'];
        return supported.includes(ext) ? 'text' : 'unknown';
    }

    countLines(text) {
        if (!text) return 0;
        const lines = text.split('\n');
        return lines.filter(l => l.trim().length > 0).length;
    }

    countWords(text) {
        if (!text) return 0;
        return text.trim().split(/\s+/).filter(w => w.length > 0).length;
    }

    saveToFileManager(fileData) {
        // Save to localStorage for persistence
        const key = `file-${Date.now()}`;
        localStorage.setItem(key, JSON.stringify({
            id: fileData.id,
            name: fileData.name,
            type: fileData.type,
            ext: fileData.ext,
            lineCount: fileData.lineCount,
            wordCount: fileData.wordCount,
            size: fileData.size,
            timestamp: new Date().toISOString()
        }));
    }

    renderFileCard(fileData) {
        const card = document.createElement('div');
        card.className = 'file-card bg-white/5 backdrop-blur-lg rounded-xl p-4 border border-white/10 hover:border-purple-500/40 transition-all cursor-pointer group';
        card.dataset.fileId = fileData.id;
        
        const extColors = {
            'txt': 'text-gray-300 bg-gray-500/20',
            'md': 'text-purple-300 bg-purple-500/20',
            'py': 'text-yellow-300 bg-yellow-500/20',
            'js': 'text-blue-300 bg-blue-500/20',
            'json': 'text-orange-300 bg-orange-500/20',
            'csv': 'text-green-300 bg-green-500/20',
            'xlsx': 'text-green-300 bg-green-500/20'
        };

        const icons = {
            'txt': '📄',
            'md': '📝',
            'py': '🐍',
            'js': '🔷',
            'json': '📋',
            'csv': '📊',
            'xlsx': '📈',
            'unknown': '📁'
        };

        card.innerHTML = `
            <div class="flex items-start justify-between">
                <div class="flex items-center space-x-3 flex-1">
                    <div class="text-2xl">${icons[fileData.ext] || '📄'}</div>
                    <div>
                        <div class="text-sm font-medium text-white/80 truncate max-w-xs">${fileData.name}</div>
                        <div class="text-xs text-white/40 flex items-center mt-1">
                            ${fileData.type === 'text' ? '✓ Text' : '⚠️ ' + fileData.type}
                            <span class="ml-2 px-2 py-0.5 rounded-full bg-white/10 text-xs">
                                ${fileData.lineCount} lines, ${fileData.wordCount} words
                            </span>
                        </div>
                    </div>
                </div>
                <div class="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onclick="fileUploader.markAsRead('${fileData.id}')" class="p-2 hover:bg-green-500/20 text-green-400 rounded-lg transition-all tooltip" title="Mark as read">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                        </svg>
                    </button>
                    <button onclick="fileUploader.readFileContent('${fileData.id}')" class="p-2 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-all" title="Quick preview">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12H3a1 1 0 010 2h.535m1.474 0a4 4 0 003.996 5.535.99.99 0 011.45-1.652l-.01.007"></path>
                        </svg>
                    </button>
                    <button onclick="fileUploader.deleteFile('${fileData.id}')" class="p-2 hover:bg-red-500/20 text-red-400 rounded-lg transition-all" title="Delete file">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.142 21H8.858a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>
            </div>
            <!-- File Preview -->
            <div class="mt-3 p-3 bg-black/20 rounded-lg text-xs text-white/50 max-h-20 overflow-y-auto">
                ${this.truncateText(fileData.text, 200)}
            </div>
            <div class="mt-2 text-right">
                <button onclick="fileUploader.showPreview('${fileData.id}')" class="px-3 py-1.5 text-xs bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 rounded-lg transition-all">
                    Preview More
                </button>
            </div>
        `;

        // Preview functionality
        const showPreviewBtn = card.querySelector('button[onclick*="showPreview"]');
        const previewContent = card.querySelector('.max-h-20');
        
        if (previewContent) {
            previewContent.style.maxHeight = 'none';
            previewContent.style.display = 'block';
            previewContent.classList.remove('max-h-20');
            previewContent.classList.add('overflow-y-auto', 'max-h-32');
            
            if (showPreviewBtn) {
                showPreviewBtn.remove();
            }
        }

        // Click to read more
        card.addEventListener('click', (e) => {
            if (!e.target.classList.contains('btn')) {
                this.readFileContent(fileData.id);
            }
        });

        this.uploadsContainer.appendChild(card);
    }

    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '\n...';
    }

    markAsRead(fileId) {
        const file = this.files.find(f => f.id === fileId);
        if (file) {
            file.readAt = new Date().toISOString();
            this.renderFileCard(file);
        }
    }

    readFileContent(fileId) {
        const file = this.files.find(f => f.id === fileId);
        if (file) {
            alert(`---\n${this.truncateText(file.text, 500)}\n---`);
        }
    }

    deleteFile(fileId) {
        const index = this.files.findIndex(f => f.id === fileId);
        if (index !== -1) {
            this.files.splice(index, 1);
            this.renderFileCard(this.files[index]); // Re-render to update
            this.updateFilesCount();
        }
    }

    updateFilesCount() {
        const countBadge = document.getElementById('files-count');
        if (countBadge) {
            if (this.files.length === 0) {
                countBadge.textContent = 'No files uploaded';
                countBadge.classList.remove('text-yellow-300');
            } else {
                countBadge.textContent = `${this.files.length} file${this.files.length > 1 ? 's' : ''} loaded`;
                countBadge.classList.add('text-yellow-300');
            }
        }
    }

    autoSelectTask(type) {
        // Auto-select based on file type
        if (['txt', 'md'].includes(type)) {
            showTab('summary');
        } else if (type === 'py') {
            showTab('plan');
        } else if (type === 'json' || type === 'csv') {
            showTab('summary');
        } else {
            showTab('summary');
        }
    }

    getSelectedFiles() {
        const selected = this.files;
        return selected.map(f => ({
            name: f.name,
            text: f.text,
            type: f.type
        }));
    }

    clearAll() {
        this.files = [];
        this.uploadsContainer.innerHTML = '';
        this.uploaded = false;
        this.updateFilesCount();
        document.getElementById('flashcard-file-select').innerHTML = '<option value="">Select a file...</option>';
        document.getElementById('quiz-file-select').innerHTML = '<option value="">Select a file...</option>';
        document.getElementById('sheet-file-select').innerHTML = '<option value="">Select a file...</option>';
        document.getElementById('speech-file-select').innerHTML = '<option value="">Select a file...</option>';
    }

    updateUI() {
        if (this.uploaded) {
            this.uploadsContainer.classList.add('block');
            this.uploadsContainer.classList.remove('hidden');
        }
    }
}

// Initialize global file uploader
let fileUploader = new FileUploader();

// Expose globally for HTML usage
window.FileUploader = FileUploader;
window.fileUploader = fileUploader;

// Add to window for HTML interactivity
window.triggerFileUpload = function() {
    document.getElementById('file-input').click();
};

window.handleFiles = function(files) {
    fileUploader.handleFiles(files);
};

window.deleteFile = function(fileId) {
    fileUploader.deleteFile(fileId);
};

window.showTab = function(tabName) {
    switchTab(tabName);
};

// Switch tab function
window.switchTab = function(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.add('hidden');
    });

    // Show selected tab
    const selectedTab = document.getElementById(`${tabName}-tab`);
    if (selectedTab) {
        selectedTab.classList.remove('hidden');
    }

    // Update toolbar visibility
    const toolbar = document.getElementById('bottom-toolbar-desktop');
    if (['upload', 'plan'].includes(tabName)) {
        toolbar.classList.add('hidden');
    } else if (['flashcards', 'quiz', 'sheet', 'speech'].includes(tabName) && fileUploader.uploaded) {
        toolbar.classList.remove('hidden');
    }

    // Update dropdowns with uploaded files
    fileUploader.updateUI();
};

window.updateStudyLevel = function(level) {
    const levelDisplay = document.getElementById('study-level-display');
    const levelText = ['Very Simple', 'Simple', 'Normal', 'Detailed', 'Advanced'];
    const color = ['bg-green-500', 'bg-yellow-500', 'bg-yellow-500', 'bg-orange-500', 'bg-red-500'];
    
    levelDisplay.textContent = levelText[parseInt(level) - 1];
    levelDisplay.className = `text-xs ${color[parseInt(level) - 1]}`;
};

window.updateDepth = function(depth) {
    const depthDisplay = document.getElementById('depth-display');
    const depthText = ['Shallow', 'Light', 'Balanced', 'Deep', 'Deep Deep', 'Deep Deep Deep', 'Very Deep', 'Extremely Deep', 'Ultra Deep', 'Maximum'];
    const colors = {
        '1': 'text-blue-300', '3': 'text-purple-300', '5': 'text-pink-300', '7': 'text-orange-300', '10': 'text-red-300'
    };
    
    depthDisplay.textContent = depthText[depth - 1];
    depthDisplay.className = `text-xs ${colors[depth] || 'text-white'}`;
};

window.toggleToolbar = function() {
    const toolbar = document.getElementById('bottom-toolbar-desktop');
    toolbar.classList.toggle('hidden');
};

window.closeResults = function() {
    document.getElementById('results-content').innerHTML = '';
    document.getElementById('results-title').textContent = 'Results';
};

// Export for use in other components
if (typeof module !== 'undefined') {
    module.exports = { FileUploader };
}