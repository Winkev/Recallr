// Study Plan Engine Component
class PlanEngine {
    constructor() {
        this.studyPlans = [];
        this.init();
    }

    init() {
        this.initUI();
    }

    initUI() {
        this.renderPlan = (plan) => {
            this.renderPlanInterface(plan);
        };
    }

    async generateStudyPlan(files, options = {}) {
        const taskTypes = this.identifyTaskTypes(files);
        const materials = files.map(f => f.name);
        const numDays = options.days || 7;
        const goal = options.goal || 'exam';
        
        // Analyze content for the plan
        const analysis = await this.analyzeContentForPlan(files);
        
        const plan = await this.createStudyPlan(taskTypes, materials, numDays, goal, analysis);
        
        return {
            message: '✅ Study plan generated!',
            content: plan
        };
    }

    identifyTaskTypes(files) {
        const tasks = [];
        const fileNames = files.map(f => f.name.toLowerCase());
        
        fileNames.forEach(fn => {
            if (fn.includes('test') || fn.includes('quiz') || fn.includes('exam')) {
                tasks.push('quiz');
            } else if (fn.includes('slide') || fn.includes('presentation')) {
                tasks.push('presentation');
            } else if (fn.includes('assignment') || fn.includes('problem') || fn.includes('exercise')) {
                tasks.push('assignment');
            } else {
                tasks.push('topic');
            }
        });
        
        return [...new Set(tasks)].slice(0, 3); // Limit to top 3 task types
    }

    async analyzeContentForPlan(files) {
        const content = this.mergeFileContent(files.map(f => f.text));
        const analysis = await this.analyzeContentForStudy(content);
        return analysis;
    }

    async analyzeContentForStudy(content) {
        return {
            difficulty: this.assessDifficulty(content),
            topics: this.extractTopics(content),
            concepts: this.extractConcepts(content),
            recommendedTasks: this.suggestTasks(content)
        };
    }

    assessDifficulty(content) {
        const length = content.length;
        const complexity = this.assessComplexity(content);
        
        if (length < 500 || complexity === 'low') {
            return { level: 'beginner', estimatedHours: Math.max(1, Math.ceil(length / 500)) };
        } else if (length < 2000 || complexity === 'medium') {
            return { level: 'intermediate', estimatedHours: Math.max(3, Math.ceil(length / 400)) };
        } else {
            return { level: 'advanced', estimatedHours: Math.max(5, Math.ceil(length / 300)) };
        }
    }

    assessComplexity(content) {
        const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 10);
        const avgLength = sentences.reduce((sum, s) => sum + s.length, 0) / Math.max(1, sentences.length);
        
        // Check for technical terms
        const techTerms = content.match(/\*\*[^*]+\*\*/g);
        
        if (avgLength < 15 && (techTerms && techTerms.length > 5)) {
            return 'high';
        } else if (avgLength > 30 || (techTerms && techTerms.length > 10)) {
            return 'very-high';
        }
        
        return 'medium';
    }

    extractTopics(content) {
        const lines = content.split('\n');
        const topics = [];
        
        lines.forEach(line => {
            if (line.trim().match(/^#+\s+/)) {
                const heading = line.replace(/^#+\s+/, '').trim();
                if (heading.length > 5 && heading.length < 80) {
                    topics.push({
                        name: heading,
                        depth: this.getHeadingDepth(line),
                        related: []
                    });
                }
            }
        });
        
        return topics.slice(0, 10);
    }

    extractConcepts(content) {
        const concepts = [];
        const boldTerms = content.match(/\*\*([^*]+\*+)\*\*/g);
        
        if (boldTerms) {
            boldTerms.forEach(term => {
                const cleaned = term.replace(/\*\*/g, '');
                if (cleaned.length > 5 && concepts.length < 20) {
                    concepts.push(cleaned);
                }
            });
        }
        
        return concepts.slice(0, 15);
    }

    suggestTasks(content) {
        const taskTypes = [];
        const lines = content.split('\n');
        
        const questionCount = lines.filter(l => l.match(/\?/i)).length;
        const hasProblems = lines.some(l => l.match(/(problem|exercise|question)/i));
        const hasDefinitions = content.match(/\*\*([^*]+)\*\*:.*([\s\S]*?)(?=\n[\s\n]*\*\*|$)/);
        
        if (questionCount > 5) taskTypes.push('quizzes');
        if (hasProblems) taskTypes.push('problem-solving');
        if (hasDefinitions) taskTypes.push('flashcards');
        
        return taskTypes;
    }

    createStudyPlan(taskTypes, materials, numDays, goal, analysis) {
        const goalMap = {
            exam: 'Prepare for exam',
            quiz: 'Study for quiz',
            topic: 'Understand topic',
            project: 'Complete project',
            presentation: 'Prepare presentation'
        };
        
        const suggestedGoal = goalMap[goal] || 'Prepare for exam';
        
        const dailyTasks = this.generateDailyTasks(numDays, analysis, goal);
        const milestones = this.generateMilestones(numDays, analysis);
        const resources = this.organizeResources(materials, analysis);
        
        return {
            goal: suggestedGoal,
            duration: numDays,
            difficulty: analysis.difficulty.level,
            estimatedTotalHours: analysis.difficulty.estimatedHours * numDays,
            materials: materials,
            taskTypes: taskTypes,
            dailySchedule: dailyTasks,
            milestones: milestones,
            studyTips: this.getStudyTips(goal, analysis),
            recommendedTechniques: this.getRecommendedTechniques(goal, analysis)
        };
    }

    generateDailyTasks(numDays, analysis, goal) {
        const tasksPerDay = Math.ceil(analysis.topics.length / numDays);
        const dailyTasks = [];
        
        for (let day = 1; day <= numDays; day++) {
            const dayTasks = [];
            
            // Topic study
            if (day <= analysis.topics.length) {
                dayTasks.push({
                    type: 'read',
                    content: analysis.topics[day - 1].name,
                    duration: this.calculateTaskDuration(analysis.topics[day - 1].depth, 'read')
                });
            }
            
            // Active practice
            if (day <= analysis.topics.length) {
                const practiceType = this.selectPracticeType(goal);
                dayTasks.push({
                    type: practiceType,
                    content: `Practice: ${analysis.topics[day - 1].name}`,
                    duration: this.calculateTaskDuration('practice', practiceType)
                });
            }
            
            // Review previous
            if (day > 1) {
                const prevTopic = analysis.topics[day - 2];
                dayTasks.push({
                    type: 'review',
                    content: prevTopic.name,
                    duration: this.calculateTaskDuration('review', 'short')
                });
            }
            
            dailyTasks.push({
                day: day,
                tasks: dayTasks,
                totalDuration: dayTasks.reduce((sum, t) => sum + t.duration, 0)
            });
        }
        
        return dailyTasks;
    }

    generateMilestones(numDays, analysis) {
        const milestones = [];
        
        if (numDays >= 3) {
            milestones.push({
                day: 'Day 1-2',
                description: 'Complete first topic and create initial flashcards',
                deliverables: ['Topic 1 notes', '5 flashcards']
            });
        }
        
        if (numDays >= 5) {
            milestones.push({
                day: 'Day 4',
                description: 'Halfway point - test yourself on topics 1-2',
                deliverables: ['Self quiz: 5 questions', 'Analyze weak areas']
            });
        }
        
        if (numDays >= 7) {
            milestones.push({
                day: 'Day 7',
                description: 'Final review and practice test',
                deliverables: ['Full practice quiz', '100% mastery on key concepts']
            });
        }
        
        return milestones;
    }

    organizeResources(materials, analysis) {
        return {
            primary: materials.slice(0, Math.min(3, materials.length)),
            secondary: materials.slice(Math.min(3, materials.length)),
            recommendedOrder: materials.map((m, i) => ({
                name: m,
                priority: i < 3 ? 'high' : 'medium'
            }))
        };
    }

    calculateTaskDuration(depth, type) {
        const base = { 'read': 15, 'practice': 30, 'review': 10, 'flashcards': 10 };
        const depthMultiplier = { 'shallow': 1, 'light': 1.2, 'balanced': 1.5, 'deep': 2, 'ultra': 2.5 };
        const depth = depth || 'balanced';
        return Math.round(base[type] * depthMultiplier[depth]);
    }

    selectPracticeType(goal) {
        const goalToPractice = {
            exam: 'quiz',
            quiz: 'quiz',
            topic: 'flashcards',
            project: 'problem-solving',
            presentation: 'speech'
        };
        return goalToPractice[goal] || 'flashcards';
    }

    getStudyTips(goal, analysis) {
        const tips = [];
        
        switch (goal) {
            case 'exam':
                tips.push('Practice active recall daily');
                tips.push('Take practice tests under timed conditions');
                tips.push('Review mistakes thoroughly');
                break;
            case 'quiz':
                tips.push('Memorize key formulas and definitions');
                tips.push('Review examples multiple times');
                break;
            case 'topic':
                tips.push('Use Feynman technique to verify understanding');
                tips.push('Connect to real-world examples');
                break;
            case 'project':
                tips.push('Break into small, manageable tasks');
                tips.push('Research incrementally');
                tips.push('Ask for help early if stuck');
                break;
            case 'presentation':
                tips.push('Create outline before writing full speech');
                tips.push='Practice with notes, then without');
                tips.push('Time yourself and adjust');
                break;
            default:
                tips.push('Consistency is key - study daily');
                tips.push('Take breaks using Pomodoro technique');
                tips.push('Teach what you learn to solidify');
        }
        
        if (analysis.difficulty.level === 'advanced') {
            tips.unshift('Consider study partner for discussion');
            tips.push('Extra review time for complex topics');
        }
        
        return tips;
    }

    getRecommendedTechniques(goal, analysis) {
        const techniques = [];
        
        switch (goal) {
            case 'exam':
                techniques.push('Spaced Repetition');
                techniques.push('Active Recall');
                techniques.push('Practice Tests');
                break;
            case 'quiz':
                techniques.push('Memorization Drills');
                techniques.push('Example Review');
                break;
            case 'topic':
                techniques.push('Feynman Technique');
                techniques.push('Concept Mapping');
                break;
            case 'project':
                techniques.push('Incremental Development');
                techniques.push('Research Planning');
                break;
            case 'presentation':
                techniques.push='Chunking';
                techniques.push='Practice Recording');
                break;
        }
        
        return techniques;
    }

    renderPlanInterface(plan) {
        const container = document.getElementById('plan-workspace');
        if (!container) return;
        
        container.innerHTML = `
            <div class="bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 mb-6">
                <div class="mb-6 text-center">
                    <h2 class="text-3xl font-bold bg-gradient-to-r from-orange-400 to-amber-400 bg-clip-text text-transparent mb-2">📅 ${plan.goal} Study Plan</h2>
                    <div class="flex justify-center space-x-6 mt-4">
                        <div class="text-center">
                            <div class="text-3xl font-bold text-orange-400">${plan.duration}</div>
                            <div class="text-sm text-white/60">Days</div>
                        </div>
                        <div class="text-center">
                            <div class="text-3xl font-bold text-orange-400">${plan.difficulty}</div>
                            <div class="text-sm text-white/60">Difficulty</div>
                        </div>
                        <div class="text-center">
                            <div class="text-3xl font-bold text-orange-400">${plan.estimatedTotalHours}</div>
                            <div class="text-sm text-white/60">Total Hours</div>
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    ${plan.taskTypes.map(type => `
                        <div class="badge px-4 py-2 rounded-full ${this.getBadgeColor(type)}">
                            ${this.getTaskIcon(type)} ${type.charAt(0).toUpperCase() + type.slice(1)}
                        </div>
                    `).join('')}
                </div>

                <div class="mb-6">
                    <h3 class="text-xl font-bold text-white mb-4">📊 Daily Schedule</h3>
                    <div class="space-y-4">
                        ${plan.dailySchedule.map(day => `
                            <div class="schedule-row">
                                <div class="flex-1">
                                    <span class="font-bold text-orange-300">Day ${day.day}</span>
                                    <ul class="ml-4 space-y-2 text-sm">
                                        ${day.tasks.map(task => `
                                            <li class="flex items-center">
                                                <span class="w-2 h-2 rounded-full ${this.getTaskColor(task.type)} mr-2"></span>
                                                <span class="text-white/80">${task.content} (${task.duration} min)</span>
                                            </li>
                                        `).join('')}
                                    </ul>
                                </div>
                                <div class="font-mono text-sm text-orange-300 bg-orange-500/20 px-3 py-2 rounded-lg">
                                    ⏱️ ${day.totalDuration} min total
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="mb-6">
                    <h3 class="text-xl font-bold text-white mb-4">🎯 Milestones</h3>
                    <div class="space-y-4">
                        ${plan.milestones.map(milestone => `
                            <div class="bg-gradient-to-r from-orange-500/20 to-amber-500/20 rounded-xl p-4 border border-orange-500/30">
                                <div class="flex items-center justify-between">
                                    <div>
                                        <div class="text-orange-300 font-bold mb-1">${milestone.day}</div>
                                        <div class="text-white/80 text-sm">${milestone.description}</div>
                                        <div class="text-xs text-white/40 mt-2">
                                            Deliverables: ${milestone.deliverables.join(', ')}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="mb-6">
                    <h3 class="text-xl font-bold text-white mb-4">💡 Study Tips for ${plan.goal}</h3>
                    <div class="study-tips-card">
                        <ul class="space-y-2">
                            ${plan.studyTips.map(tip => `
                                <li class="flex items-start">
                                    <span class="text-yellow-400 mr-2">💡</span>
                                    <span class="text-white/90">${tip}</span>
                                </li>
                            `).join('')}
                        </ul>
                    </div>
                </div>

                <div class="mb-6">
                    <h3 class="text-xl font-bold text-white mb-4">🛠️ Recommended Techniques</h3>
                    <div class="grid grid-cols-2 gap-4">
                        ${plan.recommendedTechniques.map(tech => `
                            <div class="bg-white/5 backdrop-blur-lg rounded-xl p-4 border border-white/10 hover:border-purple-500/30 transition-all">
                                <div class="text-2xl mb-2">${this.getTechniqueIcon(tech)}</div>
                                <div class="text-purple-300 text-sm font-medium">${tech}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    getBadgeColor(type) {
        const colors = {
            quiz: 'bg-green-500/30 text-green-300 border-green-500/50',
            flashcards: 'bg-purple-500/30 text-purple-300 border-purple-500/50',
            topic: 'bg-blue-500/30 text-blue-300 border-blue-500/50',
            assignment: 'bg-yellow-500/30 text-yellow-300 border-yellow-500/50',
            presentation: 'bg-pink-500/30 text-pink-300 border-pink-500/50',
            project: 'bg-orange-500/30 text-orange-300 border-orange-500/50'
        };
        return colors[type] || 'bg-gray-500/30 text-gray-300 border-gray-500/50';
    }

    getTaskIcon(type) {
        const icons = {
            quiz: '📝',
            flashcards: '🎴',
            topic: '📖',
            assignment: '📋',
            presentation: '🎤',
            project: '🔬',
            read: '📄',
            practice: '💪',
            review: '🔄',
            problem: '🧮',
            speech: '🎯'
        };
        return icons[type] || '📚';
    }

    getTaskColor(type) {
        const colors = {
            read: 'bg-blue-400',
            practice: 'bg-purple-400',
            review: 'bg-green-400',
            flashcards: 'bg-purple-500',
            quiz: 'bg-green-500',
            problem: 'bg-yellow-500',
            speech: 'bg-pink-500'
        };
        return colors[type] || 'bg-gray-400';
    }

    getTechniqueIcon(technique) {
        const icons = {
            'Spaced Repetition': '📅',
            'Active Recall': '🧠',
            'Practice Tests': '📝',
            'Feynman Technique': '🎯',
            'Concept Mapping': '🕸️',
            'Chunking': '🔳',
            'Practice Recording': '🎤'
        };
        return icons[technique] || '📚';
    }

    mergeFileContent(files) {
        return files.map(f => f.text).join('\n\n---\n\n');
    }
}

// Expose globally
window.PlanEngine = PlanEngine;
window.planEngine = new PlanEngine();

window.generateStudyPlan = async function(files, options = {}) {
    return planEngine.generateStudyPlan(files, options);
};

window.renderPlanInterface = function(plan) {
    planEngine.renderPlanInterface(plan);
};

window.analyzeContentForStudy = async function(content) {
    return planEngine.analyzeContentForStudy(content);
};