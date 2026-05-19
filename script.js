const STORAGE_KEY = 'studyflow_tasks';

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

const saveTasks = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));

const escapeHtml = (text) => {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
};


function addTask(event) {
    event.preventDefault();

    const title       = document.getElementById('task-title').value.trim();
    const description = document.getElementById('task-desc').value.trim();
    const priorityEl  = document.querySelector('input[name="priority"]:checked');
    const date        = document.getElementById('task-date').value;
    const time        = document.getElementById('task-time').value;

    if (!title || !date || !time) {
        alert('يرجى ملء جميع الحقول المطلوبة');
        return;
    }

    const newTask = {
        id:          Date.now(),
        title:       title,
        description: description,
        priority:    priorityEl ? priorityEl.value : 'medium',
        date:        date,
        time:        time,
        completed:   false
    };

    tasks.push(newTask);
    saveTasks();

    document.getElementById('task-form').reset();
    document.getElementById('priority-medium').checked = true;

    refreshAll();
    alert('تم إضافة المهمة بنجاح!');
}

function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    task.completed = !task.completed;
    saveTasks();
    refreshAll();
}

function deleteTask(id) {
    if (!confirm('هل أنت متأكد من حذف هذه المهمة؟')) return;

    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    refreshAll();
}

function getPriorityText(priority) {
    const map = { high: 'عالية', medium: 'متوسطة', low: 'منخفضة' };
    return map[priority] || 'متوسطة';
}

function getPriorityClass(priority) {
    return 'priority-' + priority;
}


function showTasks(filter = 'all') {
    const list = document.getElementById('task-list');
    if (!list) return;

    let filtered = tasks;
    if (filter === 'completed') filtered = tasks.filter(t => t.completed);
    else if (filter === 'pending')  filtered = tasks.filter(t => !t.completed);
    else if (filter === 'high')     filtered = tasks.filter(t => t.priority === 'high');

    if (filtered.length === 0) {
        list.innerHTML = '<p style="text-align:center; color:#a0aec0; padding:30px;">لا توجد مهام</p>';
        return;
    }

    let html = '';
    for (let i = filtered.length - 1; i >= 0; i--) {
        const task = filtered[i];
        const pClass    = getPriorityClass(task.priority);
        const pText     = getPriorityText(task.priority);
        const completed = task.completed ? 'completed' : '';
        const checked   = task.completed ? 'checked' : '';

        html += `
            <div class="task-item ${completed}">
                <input type="checkbox" class="task-checkbox" ${checked} onchange="toggleTask(${task.id})">
                <div class="task-info">
                    <div class="task-title">${escapeHtml(task.title)}</div>
                    <div class="task-meta">
                        <span class="task-priority ${pClass}">${pText}</span>
                        <span> | التاريخ: ${task.date}</span>
                        <span> | الوقت: ${task.time}</span>
                        ${task.description ? `<br><span>${escapeHtml(task.description)}</span>` : ''}
                    </div>
                </div>
                <button class="btn btn-danger" onclick="deleteTask(${task.id})">
                    <i class="fas fa-trash"></i> حذف
                </button>
            </div>
        `;
    }

    list.innerHTML = html;
}

function updateStats() {
    const completed = tasks.filter(t => t.completed).length;
    const pending   = tasks.filter(t => !t.completed).length;
    const total     = tasks.length;
    const percent   = total > 0 ? Math.round((completed / total) * 100) : 0;

    const elTotal     = document.getElementById('stat-total');
    const elCompleted = document.getElementById('stat-completed');
    const elPending   = document.getElementById('stat-pending');
    const elPercent   = document.getElementById('stat-percent');
    const progressBar = document.getElementById('progress-bar');

    if (elTotal)     elTotal.textContent     = total;
    if (elCompleted) elCompleted.textContent = completed;
    if (elPending)   elPending.textContent   = pending;
    if (elPercent)   elPercent.textContent   = percent + '%';

    if (progressBar) {
        progressBar.style.width = percent + '%';
        progressBar.textContent = percent > 0 ? percent + '%' : '';
    }

    updateRecentTasks();
}

function updateRecentTasks() {
    const recent = document.getElementById('recent-tasks');
    if (!recent) return;

    if (tasks.length === 0) {
        recent.innerHTML = '<p style="text-align:center; color:#a0aec0;">لا توجد مهام مسجلة</p>';
        return;
    }

    let html = '';
    let count = 0;
    for (let i = tasks.length - 1; i >= 0 && count < 5; i--) {
        const task = tasks[i];
        const pText = getPriorityText(task.priority);

        html += `
            <div class="task-item" style="padding:12px;">
                <div class="task-info">
                    <div class="task-title">${escapeHtml(task.title)}</div>
                    <div class="task-meta">${pText} | ${task.date}</div>
                </div>
            </div>
        `;
        count++;
    }

    recent.innerHTML = html;
}

function refreshAll() {
    showTasks();
    updateStats();
}

let timerInterval = null;
let timerSeconds  = 25 * 60;
let timerRunning  = false;
let currentMode   = 'work';

const TIMER_MODES = {
    work:  { seconds: 25 * 60, label: 'وقت العمل' },
    short: { seconds: 5  * 60, label: 'استراحة قصيرة' },
    long:  { seconds: 15 * 60, label: 'استراحة طويلة' }
};

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

function updateTimerDisplay() {
    const display = document.getElementById('timer-display');
    const label   = document.getElementById('timer-label');

    if (display) display.textContent = formatTime(timerSeconds);
    if (label)   label.textContent   = TIMER_MODES[currentMode].label;
}

function toggleTimerButtons(running) {
    const startBtn = document.getElementById('btn-start');
    const pauseBtn = document.getElementById('btn-pause');

    if (startBtn) startBtn.style.display = running ? 'none' : 'inline-block';
    if (pauseBtn) pauseBtn.style.display = running ? 'inline-block' : 'none';
}

function startTimer() {
    if (timerRunning) return;

    timerRunning = true;
    toggleTimerButtons(true);

    timerInterval = setInterval(() => {
        if (timerSeconds > 0) {
            timerSeconds--;
            updateTimerDisplay();
        } else {
            stopTimer();
            alert('انتهى الوقت!');
        }
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    toggleTimerButtons(false);
}

function pauseTimer() {
    stopTimer();
}

function resetTimer() {
    stopTimer();
    timerSeconds = TIMER_MODES[currentMode].seconds;
    updateTimerDisplay();
}

function setTimerMode(mode) {
    currentMode = mode;
    resetTimer();

    document.querySelectorAll('.timer-mode-btn').forEach(btn => {
        btn.classList.toggle('active', btn.id === 'mode-' + mode);
    });
}

function sendMessage(event) {
    event.preventDefault();

    const name    = document.getElementById('contact-name').value.trim();
    const email   = document.getElementById('contact-email').value.trim();
    const subject = document.getElementById('contact-subject').value.trim();
    const message = document.getElementById('contact-message').value.trim();

    if (!name || !email || !subject || !message) {
        alert('يرجى ملء جميع الحقول');
        return;
    }

    if (!email.includes('@') || !email.includes('.')) {
        alert('يرجى إدخال بريد إلكتروني صحيح');
        return;
    }

    alert('تم إرسال رسالتك بنجاح!');
    document.getElementById('contact-form').reset();
}

function addDemoData() {
    if (tasks.length > 0) return;

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];

    tasks = [
        {
            id:          Date.now() - 1000,
            title:       'مراجعة مادة الرياضيات - الفصل الثالث',
            description: 'حل تمارين الصفحة 45-50',
            priority:    'high',
            date:        dateStr,
            time:        '14:00',
            completed:   false
        },
        {
            id:          Date.now() - 2000,
            title:       'قراءة كتاب الفيزياء',
            description: 'الفصل الرابع: الحركة الدائرية',
            priority:    'medium',
            date:        dateStr,
            time:        '10:00',
            completed:   false
        },
        {
            id:          Date.now() - 3000,
            title:       'تحضير عرض PowerPoint للكيمياء',
            description: 'عناصر الجدول الدوري',
            priority:    'low',
            date:        dateStr,
            time:        '16:00',
            completed:   true
        }
    ];

    saveTasks();
}

function init() {
    addDemoData();

    const taskForm    = document.getElementById('task-form');
    const contactForm = document.getElementById('contact-form');
    const filter      = document.getElementById('task-filter');

    if (taskForm)    taskForm.addEventListener('submit', addTask);
    if (contactForm) contactForm.addEventListener('submit', sendMessage);
    if (filter)      filter.addEventListener('change', (e) => showTasks(e.target.value));

    showTasks();
    updateStats();
    updateTimerDisplay();
}

window.addEventListener('load', init);