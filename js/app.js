/**
 * FUT - Trading Plan App (Lightweight)
 * Inspired by NautilusTrader event-driven architecture
 * All data stored in localStorage for simplicity
 */

// ===== APP STATE (Event-driven like NautilusTrader) =====
const AppState = {
    strategies: JSON.parse(localStorage.getItem('fut_strategies') || '[]'),
    trades: JSON.parse(localStorage.getItem('fut_trades') || '[]'),
    riskRules: JSON.parse(localStorage.getItem('fut_riskRules') || '{}'),
    
    save() {
        localStorage.setItem('fut_strategies', JSON.stringify(this.strategies));
        localStorage.setItem('fut_trades', JSON.stringify(this.trades));
        localStorage.setItem('fut_riskRules', JSON.stringify(this.riskRules));
    },

    emit(event, data) {
        document.dispatchEvent(new CustomEvent(event, { detail: data }));
    }
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initStrategyForm();
    initRiskManagement();
    initJournal();
    initChecklist();
    initExport();
    updateDashboard();
    loadRiskRulesDisplay();
    setDefaultDate();
});

// ===== NAVIGATION =====
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page');
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetPage = item.dataset.page;

            // Update active nav
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');

            // Show target page
            pages.forEach(p => p.classList.remove('active'));
            document.getElementById(`page-${targetPage}`).classList.add('active');

            // Update page title
            document.getElementById('pageTitle').textContent = item.querySelector('span').textContent;

            // Close sidebar on mobile
            sidebar.classList.remove('open');

            // Refresh content when switching pages
            if (targetPage === 'dashboard') updateDashboard();
            if (targetPage === 'journal') populateStrategyDropdown();
        });
    });

    // Mobile menu toggle
    menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });

    // Close sidebar when clicking outside on mobile
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768 && !sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
            sidebar.classList.remove('open');
        }
    });
}

// ===== STRATEGY BUILDER =====
function initStrategyForm() {
    const form = document.getElementById('strategyForm');
    
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const strategy = {
            id: Date.now().toString(),
            name: document.getElementById('stratName').value.trim(),
            instrument: document.getElementById('stratInstrument').value.trim(),
            timeframe: document.getElementById('stratTimeframe').value,
            direction: document.getElementById('stratDirection').value,
            entryRules: document.getElementById('stratEntry').value.trim(),
            exitRules: document.getElementById('stratExit').value.trim(),
            stopLoss: document.getElementById('stratSL').value.trim(),
            takeProfit: document.getElementById('stratTP').value.trim(),
            notes: document.getElementById('stratNotes').value.trim(),
            createdAt: new Date().toISOString(),
            active: true
        };

        if (!strategy.name) {
            showToast('Strategy name is required', 'error');
            return;
        }

        AppState.strategies.push(strategy);
        AppState.save();
        AppState.emit('strategy:created', strategy);

        form.reset();
        renderStrategies();
        showToast(`Strategy "${strategy.name}" saved!`, 'success');
    });

    renderStrategies();
}

function renderStrategies() {
    const container = document.getElementById('strategyList');
    
    if (AppState.strategies.length === 0) {
        container.innerHTML = '<p class="empty-state">No strategies saved yet.</p>';
        return;
    }

    container.innerHTML = AppState.strategies.map(s => `
        <div class="strategy-card" data-id="${s.id}">
            <div class="strategy-card-header">
                <h4>${escapeHtml(s.name)}</h4>
                <button class="btn-delete" onclick="deleteStrategy('${s.id}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
            <div class="strategy-meta">
                <span><i class="fas fa-chart-candlestick"></i> ${escapeHtml(s.instrument || 'Any')}</span>
                <span><i class="fas fa-clock"></i> ${s.timeframe}</span>
                <span><i class="fas fa-arrow-${s.direction === 'LONG' ? 'up' : s.direction === 'SHORT' ? 'down' : 'right'}"></i> ${s.direction}</span>
                ${s.stopLoss ? `<span>SL: ${escapeHtml(s.stopLoss)}</span>` : ''}
                ${s.takeProfit ? `<span>TP: ${escapeHtml(s.takeProfit)}</span>` : ''}
            </div>
            <div class="strategy-rules">
                ${s.entryRules ? `<p><strong>Entry:</strong> ${escapeHtml(s.entryRules)}</p>` : ''}
                ${s.exitRules ? `<p><strong>Exit:</strong> ${escapeHtml(s.exitRules)}</p>` : ''}
                ${s.notes ? `<p><strong>Notes:</strong> ${escapeHtml(s.notes)}</p>` : ''}
            </div>
        </div>
    `).join('');
}

function deleteStrategy(id) {
    if (!confirm('Delete this strategy?')) return;
    AppState.strategies = AppState.strategies.filter(s => s.id !== id);
    AppState.save();
    renderStrategies();
    showToast('Strategy deleted', 'info');
}

// ===== RISK MANAGEMENT =====
function initRiskManagement() {
    // Position Size Calculator
    document.getElementById('calcPosition').addEventListener('click', () => {
        const balance = parseFloat(document.getElementById('riskBalance').value) || 0;
        const riskPercent = parseFloat(document.getElementById('riskPercent').value) || 0;
        const stopLoss = parseFloat(document.getElementById('riskSL').value) || 0;
        const pipValue = parseFloat(document.getElementById('riskPipValue').value) || 0;

        if (balance <= 0 || riskPercent <= 0 || stopLoss <= 0 || pipValue <= 0) {
            showToast('Please fill in all fields with valid numbers', 'error');
            return;
        }

        const riskAmount = (balance * riskPercent) / 100;
        const positionSize = riskAmount / (stopLoss * pipValue);

        document.getElementById('riskAmount').textContent = `$${riskAmount.toFixed(2)}`;
        document.getElementById('positionSize').textContent = `${positionSize.toFixed(2)} lots`;
        document.getElementById('maxLoss').textContent = `$${riskAmount.toFixed(2)}`;
        document.getElementById('positionResult').style.display = 'block';
    });

    // Risk Rules Form
    document.getElementById('riskRulesForm').addEventListener('submit', (e) => {
        e.preventDefault();

        AppState.riskRules = {
            maxRiskPerTrade: parseFloat(document.getElementById('maxRiskTrade').value) || 2,
            maxDailyLoss: parseFloat(document.getElementById('maxDailyLoss').value) || 5,
            maxPositions: parseInt(document.getElementById('maxPositions').value) || 3,
            maxConsecutiveLosses: parseInt(document.getElementById('maxConsLoss').value) || 3
        };

        AppState.save();
        loadRiskRulesDisplay();
        showToast('Risk rules saved!', 'success');
    });
}

function loadRiskRulesDisplay() {
    const rules = AppState.riskRules;
    const container = document.getElementById('riskRulesDisplay');

    if (!rules || Object.keys(rules).length === 0) {
        container.innerHTML = '';
        return;
    }

    // Also update form values
    if (rules.maxRiskPerTrade) document.getElementById('maxRiskTrade').value = rules.maxRiskPerTrade;
    if (rules.maxDailyLoss) document.getElementById('maxDailyLoss').value = rules.maxDailyLoss;
    if (rules.maxPositions) document.getElementById('maxPositions').value = rules.maxPositions;
    if (rules.maxConsecutiveLosses) document.getElementById('maxConsLoss').value = rules.maxConsecutiveLosses;

    container.innerHTML = `
        <div class="risk-rule-badge">
            <div class="rule-value">${rules.maxRiskPerTrade || 2}%</div>
            <div class="rule-label">Max Risk/Trade</div>
        </div>
        <div class="risk-rule-badge">
            <div class="rule-value">${rules.maxDailyLoss || 5}%</div>
            <div class="rule-label">Max Daily Loss</div>
        </div>
        <div class="risk-rule-badge">
            <div class="rule-value">${rules.maxPositions || 3}</div>
            <div class="rule-label">Max Positions</div>
        </div>
        <div class="risk-rule-badge">
            <div class="rule-value">${rules.maxConsecutiveLosses || 3}</div>
            <div class="rule-label">Max Consec. Losses</div>
        </div>
    `;
}

// ===== TRADE JOURNAL =====
function initJournal() {
    const form = document.getElementById('journalForm');
    
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const trade = {
            id: Date.now().toString(),
            date: document.getElementById('tradeDate').value,
            instrument: document.getElementById('tradeInstrument').value.trim(),
            direction: document.getElementById('tradeDirection').value,
            strategy: document.getElementById('tradeStrategy').value,
            entryPrice: parseFloat(document.getElementById('tradeEntry').value) || 0,
            stopLoss: parseFloat(document.getElementById('tradeSL').value) || 0,
            takeProfit: parseFloat(document.getElementById('tradeTP').value) || 0,
            exitPrice: parseFloat(document.getElementById('tradeExit').value) || 0,
            size: parseFloat(document.getElementById('tradeSize').value) || 0,
            result: document.getElementById('tradeResult').value,
            pnl: parseFloat(document.getElementById('tradePnL').value) || 0,
            rr: parseFloat(document.getElementById('tradeRR').value) || 0,
            notes: document.getElementById('tradeNotes').value.trim(),
            emotion: document.querySelector('input[name="emotion"]:checked')?.value || 'calm',
            createdAt: new Date().toISOString()
        };

        if (!trade.date || !trade.instrument) {
            showToast('Date and Instrument are required', 'error');
            return;
        }

        AppState.trades.push(trade);
        AppState.save();
        AppState.emit('trade:logged', trade);

        form.reset();
        setDefaultDate();
        document.querySelector('input[name="emotion"][value="calm"]').checked = true;
        renderJournal();
        updateDashboard();
        showToast('Trade logged successfully!', 'success');
    });

    // Clear all journal
    document.getElementById('clearJournal').addEventListener('click', () => {
        if (!confirm('Are you sure you want to delete ALL trade history? This cannot be undone.')) return;
        AppState.trades = [];
        AppState.save();
        renderJournal();
        updateDashboard();
        showToast('Trade history cleared', 'info');
    });

    populateStrategyDropdown();
    renderJournal();
}

function populateStrategyDropdown() {
    const select = document.getElementById('tradeStrategy');
    const current = select.value;
    select.innerHTML = '<option value="">-- Select --</option>';
    
    AppState.strategies.forEach(s => {
        const option = document.createElement('option');
        option.value = s.name;
        option.textContent = s.name;
        select.appendChild(option);
    });

    select.value = current;
}

function renderJournal() {
    const container = document.getElementById('journalTable');
    
    if (AppState.trades.length === 0) {
        container.innerHTML = '<p class="empty-state">No trades logged yet.</p>';
        return;
    }

    const sortedTrades = [...AppState.trades].sort((a, b) => new Date(b.date) - new Date(a.date));

    container.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Instrument</th>
                    <th>Dir</th>
                    <th>Entry</th>
                    <th>Exit</th>
                    <th>Result</th>
                    <th>P&L</th>
                    <th>R:R</th>
                    <th>Emotion</th>
                    <th></th>
                </tr>
            </thead>
            <tbody>
                ${sortedTrades.map(t => `
                    <tr>
                        <td>${t.date}</td>
                        <td><strong>${escapeHtml(t.instrument)}</strong></td>
                        <td><span class="badge badge-${t.direction.toLowerCase()}">${t.direction}</span></td>
                        <td>${t.entryPrice || '-'}</td>
                        <td>${t.exitPrice || '-'}</td>
                        <td><span class="badge badge-${t.result.toLowerCase()}">${t.result}</span></td>
                        <td class="${t.pnl >= 0 ? 'text-success' : 'text-danger'}">$${t.pnl.toFixed(2)}</td>
                        <td>${t.rr ? t.rr.toFixed(1) + 'R' : '-'}</td>
                        <td>${getEmotionEmoji(t.emotion)}</td>
                        <td><button class="btn-delete" onclick="deleteTrade('${t.id}')"><i class="fas fa-times"></i></button></td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

function deleteTrade(id) {
    if (!confirm('Delete this trade?')) return;
    AppState.trades = AppState.trades.filter(t => t.id !== id);
    AppState.save();
    renderJournal();
    updateDashboard();
    showToast('Trade deleted', 'info');
}

function getEmotionEmoji(emotion) {
    const map = {
        calm: '&#128522;',
        confident: '&#128170;',
        anxious: '&#128552;',
        fomo: '&#128561;',
        revenge: '&#128545;'
    };
    return map[emotion] || '&#128522;';
}

function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('tradeDate').value = today;
}

// ===== CHECKLIST =====
function initChecklist() {
    const checkboxes = document.querySelectorAll('#checklistItems input[type="checkbox"]');
    const progressFill = document.getElementById('checkProgress');
    const checkStatus = document.getElementById('checkStatus');
    const proceedBtn = document.getElementById('proceedTrade');
    const totalItems = checkboxes.length;

    function updateProgress() {
        const checked = document.querySelectorAll('#checklistItems input:checked').length;
        const percent = (checked / totalItems) * 100;
        
        progressFill.style.width = `${percent}%`;
        checkStatus.textContent = `${checked} / ${totalItems} items checked`;
        
        proceedBtn.disabled = checked < totalItems;

        if (checked === totalItems) {
            proceedBtn.textContent = ' Ready to Trade!';
            proceedBtn.innerHTML = '<i class="fas fa-rocket"></i> Ready to Trade!';
        } else {
            proceedBtn.innerHTML = '<i class="fas fa-lock"></i> Complete all items first';
        }
    }

    checkboxes.forEach(cb => {
        cb.addEventListener('change', updateProgress);
    });

    // Reset checklist
    document.getElementById('resetChecklist').addEventListener('click', () => {
        checkboxes.forEach(cb => cb.checked = false);
        updateProgress();
    });

    // Proceed button
    proceedBtn.addEventListener('click', () => {
        showToast('All checks passed! Execute your trade with confidence.', 'success');
    });

    updateProgress();
}

// ===== DASHBOARD =====
function updateDashboard() {
    const trades = AppState.trades;
    
    // Stats
    const totalTrades = trades.length;
    const wins = trades.filter(t => t.result === 'WIN').length;
    const winRate = totalTrades > 0 ? ((wins / totalTrades) * 100).toFixed(1) : 0;
    const totalPnL = trades.reduce((sum, t) => sum + (t.pnl || 0), 0);
    const avgRR = totalTrades > 0 
        ? (trades.reduce((sum, t) => sum + (t.rr || 0), 0) / totalTrades).toFixed(1) 
        : 0;

    document.getElementById('totalTrades').textContent = totalTrades;
    document.getElementById('winRate').textContent = `${winRate}%`;
    document.getElementById('avgRR').textContent = `${avgRR}R`;
    document.getElementById('totalPnL').textContent = `$${totalPnL.toFixed(2)}`;
    document.getElementById('totalPnL').className = totalPnL >= 0 ? 'text-success' : 'text-danger';

    // Active Strategies
    const stratContainer = document.getElementById('activeStrategies');
    if (AppState.strategies.length === 0) {
        stratContainer.innerHTML = '<p class="empty-state">No strategies yet. Go to Strategy Builder to create one.</p>';
    } else {
        stratContainer.innerHTML = AppState.strategies.slice(0, 5).map(s => `
            <div class="strategy-card">
                <div class="strategy-card-header">
                    <h4>${escapeHtml(s.name)}</h4>
                </div>
                <div class="strategy-meta">
                    <span>${escapeHtml(s.instrument || 'Any')}</span>
                    <span>${s.timeframe}</span>
                    <span>${s.direction}</span>
                </div>
            </div>
        `).join('');
    }

    // Recent Trades
    const tradeContainer = document.getElementById('recentTrades');
    if (trades.length === 0) {
        tradeContainer.innerHTML = '<p class="empty-state">No trades recorded yet.</p>';
    } else {
        const recent = [...trades].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
        tradeContainer.innerHTML = recent.map(t => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border);">
                <div>
                    <strong>${escapeHtml(t.instrument)}</strong>
                    <span class="badge badge-${t.direction.toLowerCase()}" style="margin-left:8px;">${t.direction}</span>
                </div>
                <div style="display:flex;align-items:center;gap:12px;">
                    <span class="badge badge-${t.result.toLowerCase()}">${t.result}</span>
                    <span class="${t.pnl >= 0 ? 'text-success' : 'text-danger'}" style="font-weight:600;">$${t.pnl.toFixed(2)}</span>
                </div>
            </div>
        `).join('');
    }
}

// ===== EXPORT =====
function initExport() {
    document.getElementById('exportBtn').addEventListener('click', () => {
        const data = {
            exportDate: new Date().toISOString(),
            strategies: AppState.strategies,
            trades: AppState.trades,
            riskRules: AppState.riskRules
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `fut-trading-plan-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        showToast('Data exported successfully!', 'success');
    });
}

// ===== TOAST NOTIFICATIONS =====
function showToast(message, type = 'info') {
    // Remove existing toast
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        info: 'fa-info-circle'
    };

    toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${message}`;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(20px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ===== UTILITIES =====
function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
