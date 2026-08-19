// AI Dashboard & Copilot Engine

let parsedData = [];
let columns = [];
let chartInstance = null;
let dashCharts = [];
let activeFilterColumn = "";
let activeFilterValue = "";

// Dynamic Dashboard Configs
let dashboardConfigs = {
    chart1: { type: 'line', x: '', y: '' },
    chart2: { type: 'doughnut', x: '', y: '' },
    chart3: { type: 'pie', x: '', y: '' },
    chart4: { type: 'bar', x: '', y: '' },
    table5: { groupBy: '' }
};

// Initial Setup & Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Initialize Lucide Icons
    lucide.createIcons();

    const fileInput = document.getElementById('file-input');
    const dropZone = document.getElementById('drop-zone');
    const btnReset = document.getElementById('btn-reset');
    const btnSample = document.getElementById('btn-sample');
    const btnSendMsg = document.getElementById('btn-send-message');
    const chatInput = document.getElementById('chat-input');

    // Tab Navigation
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            if (tab.classList.contains('disabled')) return;
            switchTab(tab.getAttribute('data-tab'));
        });
    });

    // Drag and Drop
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFiles(files);
        }
    });

    fileInput.addEventListener('change', (e) => {
        const files = e.target.files;
        if (files.length > 0) {
            handleFiles(files);
        }
    });

    // Chatbot send buttons
    btnSendMsg.addEventListener('click', handleUserMessage);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleUserMessage();
    });

    // Interactive Filters Event Handlers
    document.getElementById('filter-column').addEventListener('change', handleFilterColumnChange);
    document.getElementById('filter-value').addEventListener('change', handleFilterValueChange);
    document.getElementById('btn-clear-filter').addEventListener('click', clearDashboardFilter);

    // Control listeners for interactive chart
    document.getElementById('chart-type').addEventListener('change', updateChart);
    document.getElementById('chart-xaxis').addEventListener('change', updateChart);
    document.getElementById('chart-yaxis').addEventListener('change', updateChart);

    // Control listeners for pivot table
    document.getElementById('pivot-rows').addEventListener('change', updatePivotTable);
    document.getElementById('pivot-cols').addEventListener('change', updatePivotTable);
    document.getElementById('pivot-vals').addEventListener('change', updatePivotTable);
    document.getElementById('pivot-agg').addEventListener('change', updatePivotTable);

    // Resets
    btnReset.addEventListener('click', resetApp);

    // Sample Data
    btnSample.addEventListener('click', loadSampleData);

    // Downloads
    document.getElementById('btn-download-pivot').addEventListener('click', downloadPivotTable);
    document.getElementById('btn-download-chart').addEventListener('click', downloadChartImage);
    document.getElementById('btn-download-dashboard').addEventListener('click', downloadDashboardSummary);

    // Dashboard Customizer Widget Checkboxes
    ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'table-5'].forEach(widgetId => {
        const toggle = document.getElementById(`toggle-${widgetId}`);
        if (toggle) {
            toggle.addEventListener('change', (e) => {
                const card = document.getElementById(`card-${widgetId}`);
                if (card) {
                    if (e.target.checked) card.style.display = 'flex';
                    else card.style.display = 'none';
                }
            });
        }
    });

    // Inline Card Config Event Listeners
    [1, 2, 3, 4].forEach(i => {
        document.getElementById(`ctrl-type-${i}`).addEventListener('change', (e) => {
            dashboardConfigs[`chart${i}`].type = e.target.value;
            triggerDashboardRedraw();
        });
        document.getElementById(`ctrl-x-${i}`).addEventListener('change', (e) => {
            dashboardConfigs[`chart${i}`].x = e.target.value;
            triggerDashboardRedraw();
        });
        document.getElementById(`ctrl-y-${i}`).addEventListener('change', (e) => {
            dashboardConfigs[`chart${i}`].y = e.target.value;
            triggerDashboardRedraw();
        });
    });

    document.getElementById('ctrl-group-5').addEventListener('change', (e) => {
        dashboardConfigs.table5.groupBy = e.target.value;
        triggerDashboardRedraw();
    });

    // Branding logo upload listener
    document.getElementById('theme-logo-upload').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(evt) {
                document.querySelectorAll('.brand-logo-img').forEach(img => {
                    img.src = evt.target.result;
                });
            };
            reader.readAsDataURL(file);
        }
    });

    // Branding background upload listener
    document.getElementById('theme-bg-upload').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(evt) {
                const mainDashboard = document.querySelector('.dashboard-main-content');
                if (mainDashboard) {
                    mainDashboard.style.backgroundImage = `url('${evt.target.result}')`;
                    mainDashboard.style.backgroundSize = 'cover';
                    mainDashboard.style.backgroundPosition = 'center';
                    mainDashboard.style.backgroundBlendMode = 'overlay';
                    mainDashboard.style.backgroundColor = 'rgba(7, 7, 12, 0.85)'; // semi-transparency for card readability
                }
            };
            reader.readAsDataURL(file);
        }
    });

    // Accent Presets listener
    document.getElementById('theme-accent').addEventListener('change', (e) => {
        const preset = e.target.value;
        let primary = '#8b5cf6';
        let glow = 'rgba(139, 92, 246, 0.25)';

        if (preset === 'blue') {
            primary = '#3b82f6';
            glow = 'rgba(59, 130, 246, 0.25)';
        } else if (preset === 'green') {
            primary = '#10b981';
            glow = 'rgba(16, 185, 129, 0.25)';
        } else if (preset === 'orange') {
            primary = '#f97316';
            glow = 'rgba(249, 115, 22, 0.25)';
        } else if (preset === 'pink') {
            primary = '#ec4899';
            glow = 'rgba(236, 72, 153, 0.25)';
        }

        document.documentElement.style.setProperty('--primary', primary);
        document.documentElement.style.setProperty('--primary-glow', glow);
        
        // Also update standard css variable for accent color theme matching
        document.documentElement.style.setProperty('--accent', primary);
        
        triggerDashboardRedraw();
    });

    // Grid Layout style listener
    document.getElementById('theme-layout').addEventListener('change', (e) => {
        const layout = e.target.value;
        const grid = document.querySelector('.powerbi-grid');
        if (grid) {
            grid.classList.remove('layout-three-col', 'layout-compact');
            if (layout === 'three-col') {
                grid.classList.add('layout-three-col');
            } else if (layout === 'compact') {
                grid.classList.add('layout-compact');
            }
        }
    });

    // Prompt suggestions listener
    document.querySelectorAll('.prompt-card').forEach(card => {
        card.addEventListener('click', () => {
            const prompt = card.getAttribute('data-prompt');
            const inputEl = document.getElementById('chat-input');
            if (inputEl && !inputEl.disabled) {
                inputEl.value = prompt;
                handleUserMessage();
            }
        });
    });
});

function triggerDashboardRedraw() {
    // Redraw charts using current configs
    const classification = classifyColumns();
    const workingData = getWorkingData();
    
    // Destroy existing dashboard charts
    dashCharts.forEach(c => c.destroy());
    dashCharts = [];
    
    renderDashboardGridCharts(workingData, classification);
}

// Tab switcher helper
function switchTab(tabId) {
    // Deactivate all tabs
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active-content'));

    // Activate selected
    const activeTabButton = document.querySelector(`[data-tab="${tabId}"]`);
    if (activeTabButton) activeTabButton.classList.add('active');

    const activeContent = document.getElementById(tabId);
    if (activeContent) activeContent.classList.add('active-content');
}

// Enable analytics tabs
function enableTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('disabled');
    });
}

// File Parsing & Handling
let loadedFiles = [];

// Parse multiple files
function handleFiles(files) {
    document.getElementById('drop-zone').classList.add('hidden');
    document.getElementById('file-info').classList.remove('hidden');

    appendChatMessage('user', `Uploading ${files.length} file(s)...`);
    appendChatMessage('bot', `Parsing spreadsheet files... Please wait.`);

    let parsePromises = Array.from(files).map(file => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            const isCsv = file.name.endsWith('.csv');
            
            reader.onload = function(e) {
                try {
                    const data = new Uint8Array(e.target.result);
                    let workbook;
                    if (isCsv) {
                        const text = new TextDecoder().decode(data);
                        workbook = XLSX.read(text, { type: 'string' });
                    } else {
                        workbook = XLSX.read(data, { type: 'array' });
                    }
                    
                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];
                    const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
                    
                    if (jsonData.length === 0) {
                        resolve({ success: false, name: file.name, error: "Empty file" });
                        return;
                    }

                    resolve({
                        success: true,
                        id: Math.random().toString(36).substr(2, 9),
                        name: file.name,
                        size: file.size,
                        active: true,
                        data: jsonData
                    });
                } catch(err) {
                    resolve({ success: false, name: file.name, error: err.message });
                }
            };
            reader.readAsArrayBuffer(file);
        });
    });

    Promise.all(parsePromises).then(results => {
        const successes = results.filter(r => r.success);
        const failures = results.filter(r => !r.success);

        if (successes.length > 0) {
            successes.forEach(item => {
                if (!loadedFiles.some(f => f.name === item.name)) {
                    loadedFiles.push(item);
                }
            });
            
            mergeAndRefreshData();

            appendChatMessage('bot', `✨ Merged **${loadedFiles.length}** active spreadsheet(s) successfully! Total rows combined: **${parsedData.length}** across **${columns.length}** total columns.<br><br>📊 **Dashboard**, 📈 **Charts**, and 🧮 **Pivot Tables** are refreshed!`);
            
            // Enable Chat Inputs
            document.getElementById('chat-input').removeAttribute('disabled');
            document.getElementById('btn-send-message').removeAttribute('disabled');
        }

        if (failures.length > 0) {
            appendChatMessage('bot', `⚠️ Failed to parse: ${failures.map(f => f.name).join(', ')}.`);
        }
    });
}

function mergeAndRefreshData() {
    if (loadedFiles.length === 0) {
        resetApp();
        return;
    }

    // Union Headers
    const unionHeaders = new Set();
    let totalRows = 0;
    parsedData = [];

    loadedFiles.forEach(file => {
        if (file.active) {
            if (file.data.length > 0) {
                Object.keys(file.data[0]).forEach(h => unionHeaders.add(h));
            }
            parsedData = parsedData.concat(file.data);
            totalRows += file.data.length;
        }
    });

    columns = Array.from(unionHeaders);

    document.getElementById('row-count').textContent = `${totalRows} rows loaded`;

    renderLoadedFilesList();
    enableTabs();
    populateSelects();
    analyzeAndGenerateInsights();
    initChartAndPivotDefaults();
}

function renderLoadedFilesList() {
    const listEl = document.getElementById('loaded-files-list');
    listEl.innerHTML = '';

    loadedFiles.forEach(file => {
        const item = document.createElement('div');
        item.style.display = 'flex';
        item.style.justifyContent = 'space-between';
        item.style.alignItems = 'center';
        item.style.padding = '0.5rem';
        item.style.background = 'rgba(255,255,255,0.03)';
        item.style.borderRadius = '0.5rem';
        item.style.border = '1px solid var(--border-glass)';
        item.style.marginTop = '0.25rem';

        item.innerHTML = `
            <div style="display: flex; align-items: center; gap: 0.5rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">
                <input type="checkbox" id="chk-${file.id}" ${file.active ? 'checked' : ''} style="cursor: pointer;">
                <span title="${file.name}" style="font-size: 0.8rem; font-weight: 500; text-overflow: ellipsis; overflow: hidden;">${file.name}</span>
            </div>
            <div style="display: flex; align-items: center; gap: 0.5rem;">
                <span style="font-size: 0.7rem; color: var(--text-muted);">${formatBytes(file.size)}</span>
                <button class="btn btn-icon btn-danger-ghost" id="del-${file.id}" style="width: 1.25rem; height: 1.25rem; border-radius: 0.25rem; padding: 0;">
                    <i data-lucide="x" style="width: 0.8rem; height: 0.8rem;"></i>
                </button>
            </div>
        `;

        // Checkbox listener
        item.querySelector(`#chk-${file.id}`).addEventListener('change', (e) => {
            file.active = e.target.checked;
            mergeAndRefreshData();
        });

        // Delete button listener
        item.querySelector(`#del-${file.id}`).addEventListener('click', () => {
            loadedFiles = loadedFiles.filter(f => f.id !== file.id);
            mergeAndRefreshData();
        });

        listEl.appendChild(item);
    });

    lucide.createIcons();
}

// Filter logic
function getWorkingData() {
    if (activeFilterColumn && activeFilterValue) {
        return parsedData.filter(row => {
            const val = row[activeFilterColumn];
            return val !== undefined && val !== null && val.toString() === activeFilterValue;
        });
    }
    return parsedData;
}

function handleFilterColumnChange(e) {
    const col = e.target.value;
    activeFilterColumn = col;
    activeFilterValue = "";

    const valSelect = document.getElementById('filter-value');
    valSelect.innerHTML = '<option value="">-- All --</option>';

    if (!col) {
        valSelect.setAttribute('disabled', 'true');
    } else {
        valSelect.removeAttribute('disabled');
        const uniqueVals = new Set();
        parsedData.forEach(row => {
            if (row[col] !== undefined && row[col] !== null && row[col] !== "") {
                uniqueVals.add(row[col].toString());
            }
        });
        Array.from(uniqueVals).sort().forEach(val => {
            valSelect.add(new Option(val, val));
        });
    }
    refreshDashboardCalculations();
}

function handleFilterValueChange(e) {
    activeFilterValue = e.target.value;
    refreshDashboardCalculations();
}

function clearDashboardFilter() {
    activeFilterColumn = "";
    activeFilterValue = "";
    document.getElementById('filter-column').value = "";
    const valSelect = document.getElementById('filter-value');
    valSelect.innerHTML = '<option value="">-- Select Column First --</option>';
    valSelect.setAttribute('disabled', 'true');
    refreshDashboardCalculations();
}

function refreshDashboardCalculations() {
    analyzeAndGenerateInsights();
    updateChart();
    updatePivotTable();
}

// Process data & run AI profiling
function processData(data) {
    parsedData = data;
    columns = Object.keys(data[0]);

    document.getElementById('row-count').textContent = `${data.length} rows`;

    enableTabs();
    populateSelects();
    analyzeAndGenerateInsights();
    initChartAndPivotDefaults();
}

// Populate Selector options
function populateSelects() {
    const selectors = [
        document.getElementById('chart-xaxis'),
        document.getElementById('chart-yaxis'),
        document.getElementById('pivot-rows'),
        document.getElementById('pivot-cols'),
        document.getElementById('pivot-vals')
    ];

    selectors.forEach((select, idx) => {
        select.innerHTML = idx === 3 ? '<option value="">-- None --</option>' : '';
        columns.forEach(col => {
            select.add(new Option(col, col));
        });
    });

    // Populate Dashboard Filters
    const filterColSelect = document.getElementById('filter-column');
    filterColSelect.innerHTML = '<option value="">-- No Active Filter --</option>';
    const classification = classifyColumns();
    classification.categorical.forEach(col => {
        filterColSelect.add(new Option(col, col));
    });

    // Populate Inline Card Selectors
    for (let i = 1; i <= 4; i++) {
        const selectX = document.getElementById(`ctrl-x-${i}`);
        const selectY = document.getElementById(`ctrl-y-${i}`);
        selectX.innerHTML = '';
        selectY.innerHTML = '';

        columns.forEach(col => {
            selectX.add(new Option(col, col));
            selectY.add(new Option(col, col));
        });
    }

    const selectGroup = document.getElementById('ctrl-group-5');
    selectGroup.innerHTML = '';
    columns.forEach(col => {
        selectGroup.add(new Option(col, col));
    });
}

// Suggest defaults
function initChartAndPivotDefaults() {
    const classification = classifyColumns();

    if (classification.categorical.length > 0) {
        document.getElementById('chart-xaxis').value = classification.categorical[0];
        document.getElementById('pivot-rows').value = classification.categorical[0];
    } else {
        document.getElementById('chart-xaxis').value = columns[0];
        document.getElementById('pivot-rows').value = columns[0];
    }

    if (classification.numeric.length > 0) {
        document.getElementById('chart-yaxis').value = classification.numeric[0];
        document.getElementById('pivot-vals').value = classification.numeric[0];
    } else {
        document.getElementById('chart-yaxis').value = columns[columns.length - 1];
        document.getElementById('pivot-vals').value = columns[columns.length - 1];
    }

    if (classification.categorical.length > 1) {
        const nextCat = classification.categorical.find(c => c !== document.getElementById('pivot-rows').value);
        if (nextCat) {
            document.getElementById('pivot-cols').value = nextCat;
        }
    }

    // Set Dashboard Config Defaults
    const dateCol = columns.find(c => /date|month|year/i.test(c)) || classification.categorical[0] || columns[0];
    const capitalCol = columns.find(c => /invested|capital|funding|amount|sales/i.test(c)) || classification.numeric[0] || columns[0];
    const valuationCol = columns.find(c => /valuation|current value|portfolio value|profit/i.test(c)) || classification.numeric[1] || classification.numeric[0] || columns[0];

    const cat1 = classification.categorical[0] || columns[0];
    const cat2 = classification.categorical[1] || classification.categorical[0] || columns[0];
    const cat3 = classification.categorical[2] || classification.categorical[0] || columns[0];

    // Chart 1
    dashboardConfigs.chart1 = { type: 'line', x: dateCol, y: valuationCol };
    document.getElementById('ctrl-type-1').value = 'line';
    document.getElementById('ctrl-x-1').value = dateCol;
    document.getElementById('ctrl-y-1').value = valuationCol;

    // Chart 2
    dashboardConfigs.chart2 = { type: 'doughnut', x: cat2, y: valuationCol };
    document.getElementById('ctrl-type-2').value = 'doughnut';
    document.getElementById('ctrl-x-2').value = cat2;
    document.getElementById('ctrl-y-2').value = valuationCol;

    // Chart 3
    dashboardConfigs.chart3 = { type: 'pie', x: cat3, y: capitalCol };
    document.getElementById('ctrl-type-3').value = 'pie';
    document.getElementById('ctrl-x-3').value = cat3;
    document.getElementById('ctrl-y-3').value = capitalCol;

    // Chart 4
    dashboardConfigs.chart4 = { type: 'bar', x: cat3, y: capitalCol };
    document.getElementById('ctrl-type-4').value = 'bar';
    document.getElementById('ctrl-x-4').value = cat3;
    document.getElementById('ctrl-y-4').value = capitalCol;

    // Table 5
    dashboardConfigs.table5 = { groupBy: cat2 };
    document.getElementById('ctrl-group-5').value = cat2;

    updateChart();
    updatePivotTable();
}

// Classify columns
function classifyColumns() {
    const numericCols = [];
    const categoricalCols = [];

    columns.forEach(col => {
        let isNumeric = true;
        let uniqueValues = new Set();
        const limit = Math.min(parsedData.length, 100);

        for (let i = 0; i < limit; i++) {
            const val = parsedData[i][col];
            if (val !== undefined && val !== null && val !== "") {
                uniqueValues.add(val);
                if (isNaN(Number(val.toString().replace(/[\$,%]/g, '')))) {
                    isNumeric = false;
                }
            }
        }

        if (isNumeric && uniqueValues.size > 1) {
            numericCols.push(col);
        } else {
            categoricalCols.push(col);
        }
    });

    return { numeric: numericCols, categorical: categoricalCols };
}

// Generate Dashboard analytics
function analyzeAndGenerateInsights() {
    const classification = classifyColumns();
    const insightsList = document.getElementById('insights-list');
    const workingData = getWorkingData();

    insightsList.innerHTML = '';

    // Destroy existing dashboard charts
    dashCharts.forEach(c => c.destroy());
    dashCharts = [];

    // Check for Investor / Financial columns
    const capitalCol = columns.find(c => /invested|capital|funding|amount|sales/i.test(c)) || classification.numeric[0];
    const valuationCol = columns.find(c => /valuation|current value|portfolio value|profit/i.test(c)) || classification.numeric[1] || classification.numeric[0];
    const equityCol = columns.find(c => /equity/i.test(c));

    // Update KPI Card values
    let totalInvested = 0;
    let totalValuation = 0;
    let totalEquityValue = 0;
    let validRows = 0;

    workingData.forEach(row => {
        const capital = parseNumeric(row[capitalCol]) || 0;
        const valuation = parseNumeric(row[valuationCol]) || 0;
        const equityPct = parseNumeric(row[equityCol]) || 0;

        totalInvested += capital;
        totalValuation += valuation;
        
        if (valuation > 0 && equityPct > 0) {
            totalEquityValue += valuation * (equityPct / 100);
        } else {
            totalEquityValue += valuation;
        }
        validRows++;
    });

    const roiMultiplier = totalInvested > 0 ? (totalValuation / totalInvested) : 0;
    const avgValuation = validRows > 0 ? (totalValuation / validRows) : 0;

    // Set text content
    document.getElementById('kpi-rec-val').textContent = workingData.length.toLocaleString();
    
    const revTitle = capitalCol ? `Total ${capitalCol}` : "Total Capital Invested";
    document.getElementById('kpi-rev-title').textContent = revTitle;
    document.getElementById('kpi-rev-val').textContent = formatMetric(totalInvested);

    const factTitle = valuationCol ? `Total ${valuationCol}` : "Current Portfolio Value";
    document.getElementById('kpi-fact-title').textContent = factTitle;
    document.getElementById('kpi-fact-val').textContent = formatMetric(totalValuation);

    document.getElementById('kpi-avg-val').textContent = formatMetric(avgValuation);

    // Setup charts dynamically
    renderDashboardGridCharts(workingData, classification, capitalCol, valuationCol);

    // Investment Insights
    if (capitalCol && valuationCol) {
        insightsList.innerHTML += `<li><strong>Capital Allocation</strong>: Total invested capital across the portfolio is ${formatMetric(totalInvested)}.</li>`;
        insightsList.innerHTML += `<li><strong>Value Growth</strong>: The portfolio current valuation stands at ${formatMetric(totalValuation)}, representing an overall ROI multiplier of **${roiMultiplier.toFixed(2)}x**.</li>`;
        
        if (equityCol) {
            insightsList.innerHTML += `<li><strong>Equity Share Value</strong>: Your net equity holdings are estimated at **${formatMetric(totalEquityValue)}** based on recorded equity ownership.</li>`;
        }
    }

    // Categorical insights
    classification.categorical.slice(0, 2).forEach(col => {
        const frequencies = {};
        workingData.forEach(row => {
            const val = row[col] || "(Blank)";
            frequencies[val] = (frequencies[val] || 0) + 1;
        });

        const sorted = Object.entries(frequencies).sort((a, b) => b[1] - a[1]);
        if (sorted.length > 0 && sorted[0][0] !== "(Blank)") {
            const [topVal, count] = sorted[0];
            const pct = ((count / workingData.length) * 100).toFixed(1);
            insightsList.innerHTML += `<li><strong>Dominant ${col}</strong>: '${topVal}' is the leading segment, appearing ${count} times (${pct}% density).</li>`;
        }
    });
}

function renderDashboardGridCharts(workingData, classification, capitalCol, valuationCol) {
    const chartColors = [
        'rgba(6, 182, 212, 0.85)',
        'rgba(139, 92, 246, 0.85)',
        'rgba(236, 72, 153, 0.85)',
        'rgba(16, 185, 129, 0.85)',
        'rgba(245, 158, 11, 0.85)'
    ];

    // Chart 1
    createGridChartHelper(
        'dash-chart-1',
        dashboardConfigs.chart1.type,
        dashboardConfigs.chart1.x,
        dashboardConfigs.chart1.y,
        workingData,
        chartColors
    );

    // Chart 2
    createGridChartHelper(
        'dash-chart-2',
        dashboardConfigs.chart2.type,
        dashboardConfigs.chart2.x,
        dashboardConfigs.chart2.y,
        workingData,
        chartColors.slice().reverse()
    );

    // Chart 3
    createGridChartHelper(
        'dash-chart-3',
        dashboardConfigs.chart3.type,
        dashboardConfigs.chart3.x,
        dashboardConfigs.chart3.y,
        workingData,
        chartColors
    );

    // Chart 4
    createGridChartHelper(
        'dash-chart-4',
        dashboardConfigs.chart4.type,
        dashboardConfigs.chart4.x,
        dashboardConfigs.chart4.y,
        workingData,
        chartColors.slice(2)
    );

    // Sector Summary Table
    renderDashboardSummaryTable(workingData, dashboardConfigs.table5.groupBy, capitalCol, valuationCol);
}

function createGridChartHelper(canvasId, type, xAxis, yAxis, workingData, chartColors) {
    const aggregation = {};

    workingData.forEach(row => {
        const xVal = row[xAxis] || "(Blank)";
        let yVal = 1;
        if (yAxis) {
            yVal = parseNumeric(row[yAxis]);
            if (isNaN(yVal)) yVal = 0;
        }
        aggregation[xVal] = (aggregation[xVal] || 0) + yVal;
    });

    const labels = Object.keys(aggregation);
    const datasetValues = Object.values(aggregation);

    const isLine = type === 'line';
    const isPieDoughnut = type === 'pie' || type === 'doughnut';

    const finalType = type === 'horizontalBar' ? 'bar' : type;
    const indexAxis = type === 'horizontalBar' ? 'y' : 'x';

    const dataset = {
        label: yAxis ? `Sum of ${yAxis}` : 'Count',
        data: datasetValues,
        backgroundColor: isPieDoughnut ? chartColors : isLine ? 'rgba(234, 179, 8, 0.1)' : 'rgba(6, 182, 212, 0.8)',
        borderColor: isLine ? '#eab308' : isPieDoughnut ? 'rgba(255,255,255,0.1)' : 'rgba(6, 182, 212, 1)',
        borderWidth: 1.5,
        borderRadius: isPieDoughnut ? 0 : 4,
        fill: isLine,
        tension: isLine ? 0.3 : 0
    };

    const ctx = document.getElementById(canvasId).getContext('2d');
    const chart = new Chart(ctx, {
        type: finalType,
        data: {
            labels: labels,
            datasets: [dataset]
        },
        options: {
            indexAxis: indexAxis,
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: isPieDoughnut, labels: { boxWidth: 12, font: { size: 9 } } } },
            scales: isPieDoughnut ? {} : {
                x: { grid: { color: 'rgba(255, 255, 255, 0.03)' }, ticks: { font: { size: 8 }, color: '#9ca3af' } },
                y: { grid: { color: 'rgba(255, 255, 255, 0.03)' }, ticks: { font: { size: 8 }, color: '#9ca3af' } }
            }
        }
    });

    dashCharts.push(chart);
}

function renderDashboardSummaryTable(workingData, catCol, capitalCol, valuationCol) {
    const aggregates = {};

    workingData.forEach(row => {
        const cat = row[catCol] || "Unassigned";
        const cap = parseNumeric(row[capitalCol]) || 0;
        const val = parseNumeric(row[valuationCol]) || 0;

        if (!aggregates[cat]) {
            aggregates[cat] = { capital: 0, valuation: 0, count: 0 };
        }
        aggregates[cat].capital += cap;
        aggregates[cat].valuation += val;
        aggregates[cat].count++;
    });

    const entries = Object.entries(aggregates).sort((a, b) => b[1].valuation - a[1].valuation);
    const maxValuation = entries.length > 0 ? entries[0][1].valuation : 1;

    let tableHtml = `
        <table class="pivot-table" style="font-size: 0.8rem; width: 100%;">
            <thead>
                <tr>
                    <th>Category (${catCol})</th>
                    <th>Invested Capital</th>
                    <th>Current Valuation</th>
                    <th>ROI Growth</th>
                    <th>Assets</th>
                </tr>
            </thead>
            <tbody>
    `;

    entries.forEach(([cat, stats]) => {
        const roi = stats.capital > 0 ? (stats.valuation / stats.capital) : 0;
        const pctFill = Math.min((stats.valuation / maxValuation) * 100, 100);

        tableHtml += `
            <tr>
                <td><strong>${cat}</strong></td>
                <td>${formatMetric(stats.capital)}</td>
                <td>
                    <div style="display: flex; align-items: center; gap: 0.5rem; width: 100%;">
                        <div style="flex-grow: 1; background: rgba(255,255,255,0.05); height: 8px; border-radius: 4px; overflow: hidden; max-width: 100px;">
                            <div style="background: var(--accent); width: ${pctFill}%; height: 100%;"></div>
                        </div>
                        <span>${formatMetric(stats.valuation)}</span>
                    </div>
                </td>
                <td>
                    <span class="badge ${roi >= 2.0 ? 'badge-success' : 'badge'}" style="font-size: 0.75rem; border-radius: 4px;">
                        ${roi.toFixed(2)}x
                    </span>
                </td>
                <td>${stats.count}</td>
            </tr>
        `;
    });

    tableHtml += `</tbody></table>`;
    document.getElementById('dashboard-table-view').innerHTML = tableHtml;
}

// Chart Maker
function updateChart() {
    const ctx = document.getElementById('analytics-chart').getContext('2d');
    const chartType = document.getElementById('chart-type').value;
    const xAxisCol = document.getElementById('chart-xaxis').value;
    const yAxisCol = document.getElementById('chart-yaxis').value;
    const workingData = getWorkingData();

    if (!xAxisCol || !yAxisCol) return;

    const aggregation = {};
    workingData.forEach(row => {
        const xVal = row[xAxisCol] || "(Blank)";
        const yVal = parseNumeric(row[yAxisCol]) || 0;
        aggregation[xVal] = (aggregation[xVal] || 0) + yVal;
    });

    const labels = Object.keys(aggregation);
    const datasetValues = Object.values(aggregation);

    if (chartInstance) {
        chartInstance.destroy();
    }

    const finalType = chartType === 'horizontalBar' ? 'bar' : chartType;
    const indexAxis = chartType === 'horizontalBar' ? 'y' : 'x';

    chartInstance = new Chart(ctx, {
        type: finalType,
        data: {
            labels: labels,
            datasets: [{
                label: `Sum of ${yAxisCol}`,
                data: datasetValues,
                backgroundColor: [
                    'rgba(139, 92, 246, 0.75)',
                    'rgba(236, 72, 153, 0.75)',
                    'rgba(6, 182, 212, 0.75)',
                    'rgba(16, 185, 129, 0.75)',
                    'rgba(245, 158, 11, 0.75)'
                ],
                borderColor: [
                    'rgba(139, 92, 246, 1)',
                    'rgba(236, 72, 153, 1)',
                    'rgba(6, 182, 212, 1)',
                    'rgba(16, 185, 129, 1)',
                    'rgba(245, 158, 11, 1)'
                ],
                borderWidth: 1.5,
                borderRadius: 6
            }]
        },
        options: {
            indexAxis: indexAxis,
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#9ca3af', font: { family: 'Plus Jakarta Sans', weight: '600' } } }
            },
            scales: {
                x: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#9ca3af', font: { family: 'Plus Jakarta Sans' } } },
                y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#9ca3af', font: { family: 'Plus Jakarta Sans' } } }
            }
        }
    });
}

// Pivot Table Generator
function updatePivotTable() {
    const rowField = document.getElementById('pivot-rows').value;
    const colField = document.getElementById('pivot-cols').value;
    const valField = document.getElementById('pivot-vals').value;
    const aggregator = document.getElementById('pivot-agg').value;
    const workingData = getWorkingData();

    if (!rowField || !valField) return;

    let colValues = [];
    if (colField) {
        const colsSet = new Set();
        workingData.forEach(row => {
            if (row[colField] !== undefined && row[colField] !== null) {
                colsSet.add(row[colField].toString());
            }
        });
        colValues = Array.from(colsSet).sort();
    }

    const matrix = {};
    const rowValuesSet = new Set();

    workingData.forEach(row => {
        const rowVal = row[rowField] || "(Blank)";
        const colVal = colField ? (row[colField] || "(Blank)") : "_default";
        const numericVal = parseNumeric(row[valField]);

        if (isNaN(numericVal)) return;

        rowValuesSet.add(rowVal);

        if (!matrix[rowVal]) {
            matrix[rowVal] = { _all: [] };
        }
        if (colField) {
            if (!matrix[rowVal][colVal]) {
                matrix[rowVal][colVal] = [];
            }
            matrix[rowVal][colVal].push(numericVal);
        }
        matrix[rowVal]._all.push(numericVal);
    });

    const sortedRowValues = Array.from(rowValuesSet).sort();

    let tableHtml = `<table class="pivot-table"><thead><tr>`;
    tableHtml += `<th>${rowField}</th>`;

    if (colField) {
        colValues.forEach(colVal => {
            tableHtml += `<th>${colVal}</th>`;
        });
    }
    tableHtml += `<th class="total-cell">Grand Total</th></tr></thead><tbody>`;

    const colGrandTotals = {};
    let grandAllValues = [];

    sortedRowValues.forEach(rowVal => {
        tableHtml += `<tr><td><strong>${rowVal}</strong></td>`;
        if (colField) {
            colValues.forEach(colVal => {
                const values = matrix[rowVal][colVal] || [];
                const result = aggregate(values, aggregator);
                if (!colGrandTotals[colVal]) colGrandTotals[colVal] = [];
                colGrandTotals[colVal].push(...values);
                tableHtml += `<td>${result !== null ? formatMetric(result) : '-'}</td>`;
            });
        }
        const rowAllResult = aggregate(matrix[rowVal]._all, aggregator);
        grandAllValues.push(...matrix[rowVal]._all);
        tableHtml += `<td class="total-cell">${rowAllResult !== null ? formatMetric(rowAllResult) : '-'}</td></tr>`;
    });

    tableHtml += `<tr><td class="total-cell"><strong>Grand Total</strong></td>`;
    if (colField) {
        colValues.forEach(colVal => {
            const list = colGrandTotals[colVal] || [];
            const res = aggregate(list, aggregator);
            tableHtml += `<td class="total-cell"><strong>${res !== null ? formatMetric(res) : '-'}</strong></td>`;
        });
    }
    const finalGrandTotal = aggregate(grandAllValues, aggregator);
    tableHtml += `<td class="total-cell"><strong>${finalGrandTotal !== null ? formatMetric(finalGrandTotal) : '-'}</strong></td>`;
    tableHtml += `</tr></tbody></table>`;

    document.getElementById('pivot-table-container').innerHTML = tableHtml;
}

function aggregate(vals, type) {
    if (vals.length === 0) return null;
    switch (type) {
        case 'sum': return vals.reduce((a, b) => a + b, 0);
        case 'avg': return vals.reduce((a, b) => a + b, 0) / vals.length;
        case 'count': return vals.length;
        case 'min': return Math.min(...vals);
        case 'max': return Math.max(...vals);
        default: return null;
    }
}

// Chatbot input query processing
function handleUserMessage() {
    const inputEl = document.getElementById('chat-input');
    const query = inputEl.value.trim();
    if (!query) return;

    appendChatMessage('user', query);
    inputEl.value = '';

    // Create unique ID for typing indicator
    const chatContainer = document.getElementById('chat-messages');
    const indicatorId = 'typing-' + Date.now();
    const indicatorDiv = document.createElement('div');
    indicatorDiv.className = 'message bot-message';
    indicatorDiv.id = indicatorId;
    indicatorDiv.innerHTML = `
        <div class="typing-bubble">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>
    `;
    chatContainer.appendChild(indicatorDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;

    // Bot Response Logic
    setTimeout(() => {
        const indicator = document.getElementById(indicatorId);
        if (indicator) indicator.remove();

        const botResponse = interpretQuery(query);
        appendChatMessage('bot', botResponse);
        
        // Hide suggestions once chat starts to copy ChatGPT focus flow
        const suggestionsGrid = document.getElementById('chat-suggestions');
        if (suggestionsGrid) suggestionsGrid.style.display = 'none';
    }, 850);
}

// Simple rule-based analytical chatbot response logic
function interpretQuery(query) {
    const q = query.toLowerCase();

    if (q.includes('column') || q.includes('fields')) {
        return `Here are the columns in your spreadsheet:<br><ul>${columns.map(c => `<li><code>${c}</code></li>`).join('')}</ul>`;
    }

    if (q.includes('hello') || q.includes('hi') || q.includes('hey')) {
        return `Hello! How can I help you analyze your spreadsheet today? You can ask me math aggregates like "What is the average Sales?" or "total Profit".`;
    }

    // Mathematical aggregation parsing (e.g. "sum of profit", "average sales")
    let aggregator = null;
    if (q.includes('sum') || q.includes('total')) aggregator = 'sum';
    else if (q.includes('average') || q.includes('avg') || q.includes('mean')) aggregator = 'avg';
    else if (q.includes('max') || q.includes('highest')) aggregator = 'max';
    else if (q.includes('min') || q.includes('lowest')) aggregator = 'min';
    else if (q.includes('count')) aggregator = 'count';

    if (aggregator) {
        // Attempt to match which column is referenced
        let matchedCol = null;
        for (let col of columns) {
            if (q.includes(col.toLowerCase())) {
                matchedCol = col;
                break;
            }
        }

        if (matchedCol) {
            const vals = parsedData.map(row => parseNumeric(row[matchedCol])).filter(val => !isNaN(val));
            if (vals.length === 0) {
                return `It looks like the column **${matchedCol}** does not contain numerical values that I can aggregate.`;
            }

            const result = aggregate(vals, aggregator);
            const actionWord = aggregator === 'sum' ? 'total sum' : aggregator === 'avg' ? 'average' : aggregator;
            return `I computed the **${actionWord}** of **${matchedCol}** across all ${parsedData.length} records. The result is **${formatMetric(result)}**.`;
        } else {
            return `I recognized you wanted a **${aggregator}** calculation, but couldn't identify the target column. Please specify a column from: <code>${columns.join(', ')}</code>.`;
        }
    }

    return `I'm not quite sure how to process that request. You can ask me to aggregate columns, e.g.: "What is the total of **Sales**?" or type "list columns".`;
}

// Append Chat item
function appendChatMessage(sender, text) {
    const chatContainer = document.getElementById('chat-messages');
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${sender}-message`;
    
    // Parse formatting if bot message
    const processedText = sender === 'bot' ? parseMarkdown(text) : text;

    msgDiv.innerHTML = `<div class="msg-bubble">${processedText}</div>`;
    chatContainer.appendChild(msgDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

function parseMarkdown(text) {
    if (!text) return "";
    let html = text;
    // Bold: **text** -> <strong>text</strong>
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Bullet points: - item -> <li>item</li>
    if (html.includes('\n- ') || html.includes('<br>- ')) {
        const lines = html.replace(/<br>/g, '\n').split('\n');
        let inList = false;
        let listHtml = "";
        lines.forEach(line => {
            if (line.trim().startsWith('- ')) {
                if (!inList) {
                    listHtml += '<ul style="margin-left: 1.25rem; margin-top: 0.25rem; margin-bottom: 0.25rem; list-style-type: disc;">';
                    inList = true;
                }
                listHtml += `<li style="margin-bottom: 0.15rem;">${line.trim().substring(2)}</li>`;
            } else {
                if (inList) {
                    listHtml += '</ul>';
                    inList = false;
                }
                listHtml += line + '<br>';
            }
        });
        if (inList) listHtml += '</ul>';
        html = listHtml;
    } else {
        html = html.replace(/\n/g, '<br>');
    }
    return html;
}

// Exports & Downloads
function downloadPivotTable() {
    const tableElement = document.querySelector('#pivot-table-container table');
    if (!tableElement) return;
    const workbook = XLSX.utils.table_to_book(tableElement);
    XLSX.writeFile(workbook, `Pivot_Report_${Date.now()}.xlsx`);
}

function downloadChartImage() {
    const canvas = document.getElementById('analytics-chart');
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `Analytics_Chart_${Date.now()}.png`;
    link.href = url;
    link.click();
}

function downloadDashboardSummary() {
    const element = document.querySelector('.dashboard-main-content');
    if (!element) return;

    // Open chat to let the user know
    appendChatMessage('bot', 'Generating high-fidelity visual PDF report of the dashboard... Please wait a moment.');

    // Hide UI controls during PDF compile
    document.querySelectorAll('.chart-config-controls').forEach(el => el.style.visibility = 'hidden');
    const dlBtn = document.getElementById('btn-download-dashboard');
    if (dlBtn) dlBtn.style.visibility = 'hidden';

    // Apply PDF styling context
    element.classList.add('pdf-rendering');

    // html2pdf Options
    const opt = {
        margin: [10, 10, 10, 10],
        filename: `Dashboard_Executive_Report_${Date.now()}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#07070c' },
        jsPDF: { unit: 'mm', format: 'a3', orientation: 'landscape' }
    };

    html2pdf().set(opt).from(element).save().then(() => {
        appendChatMessage('bot', '✨ Visual PDF report of the dashboard downloaded successfully!');
        // Restore controls
        document.querySelectorAll('.chart-config-controls').forEach(el => el.style.visibility = 'visible');
        if (dlBtn) dlBtn.style.visibility = 'visible';
        element.classList.remove('pdf-rendering');
    }).catch(err => {
        console.error(err);
        appendChatMessage('bot', '⚠️ Failed to generate PDF. Creating textual report fallback instead...');
        
        // Restore controls
        document.querySelectorAll('.chart-config-controls').forEach(el => el.style.visibility = 'visible');
        if (dlBtn) dlBtn.style.visibility = 'visible';
        element.classList.remove('pdf-rendering');

        // Fallback to text file in case of rendering errors
        const kpiElements = document.querySelectorAll('.kpi-card');
        let docContent = "BIMAKAVACH AI EXECUTIVE REPORT\n===================================\n\n";
        kpiElements.forEach(kpi => {
            const title = kpi.querySelector('.kpi-title').textContent;
            const val = kpi.querySelector('.kpi-value').textContent;
            docContent += `${title}: ${val}\n`;
        });
        const blob = new Blob([docContent], { type: 'text/plain;charset=utf-8' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `Dashboard_Executive_Summary_${Date.now()}.txt`;
        link.click();
    });
}

// Currency / Number formatting cleaners
function parseNumeric(val) {
    if (val === undefined || val === null || val === "") return NaN;
    if (typeof val === 'number') return val;
    const cleaned = val.toString().replace(/[\$,%]/g, '').trim();
    return parseFloat(cleaned);
}

function formatMetric(num) {
    if (num === null || isNaN(num)) return '-';
    if (Math.abs(num) >= 1e6) {
        return (num / 1e6).toFixed(2) + 'M';
    } else if (Math.abs(num) >= 1e3) {
        return (num / 1e3).toFixed(2) + 'K';
    }
    return num.toFixed(2).replace(/\.00$/, '');
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Reset App state
function resetApp() {
    parsedData = [];
    columns = [];
    loadedFiles = [];
    activeFilterColumn = "";
    activeFilterValue = "";
    if (chartInstance) {
        chartInstance.destroy();
        chartInstance = null;
    }
    
    // Reset filters
    document.getElementById('filter-column').innerHTML = '<option value="">-- No Active Filter --</option>';
    const valSelect = document.getElementById('filter-value');
    valSelect.innerHTML = '<option value="">-- Select Column First --</option>';
    valSelect.setAttribute('disabled', 'true');
    
    // Hide info, reset file input
    document.getElementById('drop-zone').classList.remove('hidden');
    document.getElementById('file-info').classList.add('hidden');
    document.getElementById('file-input').value = '';
    
    // Disable inputs & navigation tabs
    document.getElementById('chat-input').setAttribute('disabled', 'true');
    document.getElementById('btn-send-message').setAttribute('disabled', 'true');
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        if (btn.getAttribute('data-tab') !== 'tab-chat') {
            btn.classList.add('disabled');
        }
    });

    switchTab('tab-chat');

    // Reset Chat message
    const chatContainer = document.getElementById('chat-messages');
    chatContainer.innerHTML = `
        <div class="message bot-message">
            <div class="msg-bubble">
                Hello! I am your BimaKavach AI Analyst. Please upload an Excel or CSV file to get started, or click "Use Sample Data" to take me for a spin!
            </div>
        </div>
    `;

    const suggestionsGrid = document.getElementById('chat-suggestions');
    if (suggestionsGrid) suggestionsGrid.style.display = 'grid';
}

// Mock Data Injector
function loadSampleData() {
    const sample = [
        { Company: "NovaBio Tech", Sector: "Healthcare", Round: "Series A", "Invested Capital": 2500000, "Current Valuation": 12000000, "Equity %": 20.8, ROI: 4.8 },
        { Company: "AeroDrive", Sector: "Mobility", Round: "Seed", "Invested Capital": 750000, "Current Valuation": 3000000, "Equity %": 25.0, ROI: 4.0 },
        { Company: "CyberShield", Sector: "Cybersecurity", Round: "Series B", "Invested Capital": 5000000, "Current Valuation": 18000000, "Equity %": 11.5, ROI: 3.6 },
        { Company: "GreenGrid", Sector: "CleanTech", Round: "Series A", "Invested Capital": 1800000, "Current Valuation": 9000000, "Equity %": 15.0, ROI: 5.0 },
        { Company: "QuantumPay", Sector: "FinTech", Round: "Seed", "Invested Capital": 500000, "Current Valuation": 4500000, "Equity %": 12.5, ROI: 9.0 },
        { Company: "CloudScale", Sector: "SaaS", Round: "Series A", "Invested Capital": 3000000, "Current Valuation": 15000000, "Equity %": 20.0, ROI: 5.0 },
        { Company: "Apex Robotics", Sector: "DeepTech", Round: "Series C", "Invested Capital": 8000000, "Current Valuation": 24000000, "Equity %": 8.3, ROI: 3.0 },
        { Company: "EcoPak", Sector: "CleanTech", Round: "Seed", "Invested Capital": 350000, "Current Valuation": 1400000, "Equity %": 18.0, ROI: 4.0 },
        { Company: "MediAI", Sector: "Healthcare", Round: "Series A", "Invested Capital": 2000000, "Current Valuation": 11000000, "Equity %": 14.5, ROI: 5.5 }
    ];

    document.getElementById('file-name').textContent = 'VC_Portfolio_Mock_2026.xlsx (Sample)';
    document.getElementById('file-size').textContent = '1.8 KB';
    document.getElementById('drop-zone').classList.add('hidden');
    document.getElementById('file-info').classList.remove('hidden');

    appendChatMessage('user', 'Use Sample Data');
    appendChatMessage('bot', 'Loading premium venture capital investor portfolio...');

    setTimeout(() => {
        processData(sample);
        appendChatMessage('bot', `✨ Data successfully analyzed! I discovered **${sample.length}** portfolio companies and **${Object.keys(sample[0]).length}** metrics.<br><br>📊 **Dashboard**, 📈 **Charts**, and 🧮 **Pivot Tables** are now unlocked in the tabs above! You can also ask me questions about the columns here.`);
        // Enable Chat Inputs
        document.getElementById('chat-input').removeAttribute('disabled');
        document.getElementById('btn-send-message').removeAttribute('disabled');
    }, 700);
}
