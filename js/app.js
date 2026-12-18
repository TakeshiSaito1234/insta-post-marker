/**
 * Instagram投稿メーカー - Main Application Logic
 * Optimized for iOS Safari & Modern Desktop Browsers
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Initialize App State
  const state = {
    currentView: 'view-create',
    currentTemplateId: null,
    templates: [],
    plants: [],
    selectedPlantId: null,
    hashtagSets: [],
    selectedHashtagSetIds: new Set(),
    manualHashtags: [],
    formValues: {}, // key: variableName -> value
    theme: 'auto', // 'auto' | 'light' | 'dark'
    confirmCallback: null
  };

  // Ensure DB is initialized (failsafe)
  try {
    await window.appDB.ready();
  } catch (dbErr) {
    console.warn('DB initialization notice:', dbErr);
  }

  // --- DOM Elements Cache ---
  const el = {
    // Navigation
    navItems: document.querySelectorAll('.nav-item'),
    tabViews: document.querySelectorAll('.tab-view'),
    pageTitle: document.getElementById('page-title'),
    btnThemeToggle: document.getElementById('btn-theme-toggle'),

    // Creator View
    selectTemplate: document.getElementById('select-template'),
    templateChips: document.getElementById('template-chips'),
    btnQuickNewTemplate: document.getElementById('btn-quick-new-template'),
    selectPlantProfile: document.getElementById('select-plant-profile'),
    btnApplyPlant: document.getElementById('btn-apply-plant'),
    btnQuickNewPlant: document.getElementById('btn-quick-new-plant'),
    dynamicFormContainer: document.getElementById('dynamic-form-container'),
    btnClearInputs: document.getElementById('btn-clear-inputs'),
    hashtagSetsContainer: document.getElementById('hashtag-sets-container'),
    inputManualTags: document.getElementById('input-manual-tags'),
    btnAddManualTag: document.getElementById('btn-add-manual-tag'),
    activeTagsPreview: document.getElementById('active-tags-preview'),
    btnManageHashtagsJump: document.getElementById('btn-manage-hashtags-jump'),
    textPreview: document.getElementById('text-preview'),
    charCount: document.getElementById('char-count'),
    btnCopyPost: document.getElementById('btn-copy-post'),
    btnSaveHistory: document.getElementById('btn-save-history'),

    // Templates View
    btnCreateTemplate: document.getElementById('btn-create-template'),
    templatesListContainer: document.getElementById('templates-list-container'),

    // History View
    historyListContainer: document.getElementById('history-list-container'),
    btnClearAllHistory: document.getElementById('btn-clear-all-history'),

    // Settings View
    settingsPlantsList: document.getElementById('settings-plants-list'),
    btnAddPlantProfile: document.getElementById('btn-add-plant-profile'),
    settingsHashtagsList: document.getElementById('settings-hashtags-list'),
    btnAddHashtagSet: document.getElementById('btn-add-hashtag-set'),
    btnExportBackup: document.getElementById('btn-export-backup'),
    btnTriggerImport: document.getElementById('btn-trigger-import'),
    inputImportBackup: document.getElementById('input-import-backup'),
    btnResetAllData: document.getElementById('btn-reset-all-data'),
    themeRadios: document.querySelectorAll('input[name="app-theme"]'),

    // Modals
    modalPlant: document.getElementById('modal-plant'),
    formPlantEdit: document.getElementById('form-plant-edit'),
    modalPlantTitle: document.getElementById('modal-plant-title'),
    editPlantId: document.getElementById('edit-plant-id'),
    editPlantName: document.getElementById('edit-plant-name'),
    editPlantCode: document.getElementById('edit-plant-code'),
    editPlantOrigin: document.getElementById('edit-plant-origin'),
    editPlantAcquire: document.getElementById('edit-plant-acquire'),
    editPlantCultivate: document.getElementById('edit-plant-cultivate'),
    editPlantScientific: document.getElementById('edit-plant-scientific'),
    editPlantAge: document.getElementById('edit-plant-age'),
    editPlantSource: document.getElementById('edit-plant-source'),
    editPlantMemo: document.getElementById('edit-plant-memo'),

    modalTemplate: document.getElementById('modal-template'),
    formTemplateEdit: document.getElementById('form-template-edit'),
    modalTmplTitle: document.getElementById('modal-tmpl-title'),
    editTmplId: document.getElementById('edit-tmpl-id'),
    editTmplName: document.getElementById('edit-tmpl-name'),
    editTmplContent: document.getElementById('edit-tmpl-content'),
    detectedVarsList: document.getElementById('detected-vars-list'),

    modalHashtag: document.getElementById('modal-hashtag'),
    formHashtagEdit: document.getElementById('form-hashtag-edit'),
    modalHashtagTitle: document.getElementById('modal-hashtag-title'),
    editHashtagId: document.getElementById('edit-hashtag-id'),
    editHashtagName: document.getElementById('edit-hashtag-name'),
    editHashtagTags: document.getElementById('edit-hashtag-tags'),

    modalConfirm: document.getElementById('modal-confirm'),
    confirmModalTitle: document.getElementById('confirm-modal-title'),
    confirmModalMessage: document.getElementById('confirm-modal-message'),
    btnConfirmOk: document.getElementById('btn-confirm-ok'),
    btnConfirmCancel: document.getElementById('btn-confirm-cancel'),
    btnConfirmCancelX: document.getElementById('btn-confirm-cancel-x'),

    // Toast
    toast: document.getElementById('toast-notification'),
    toastMessage: document.getElementById('toast-message')
  };

  /* ==========================================================================
     1. Helper Utilities
     ========================================================================== */

  // Toast Notification
  let toastTimer = null;
  function showToast(message, duration = 2000) {
    if (toastTimer) clearTimeout(toastTimer);
    el.toastMessage.textContent = message;
    el.toast.classList.remove('hidden');
    toastTimer = setTimeout(() => {
      el.toast.classList.add('hidden');
    }, duration);
  }

  // Confirmation Modal
  function showConfirm(title, message, onConfirm, okButtonText = '実行する', isDanger = true) {
    el.confirmModalTitle.textContent = title;
    el.confirmModalMessage.textContent = message;
    el.btnConfirmOk.textContent = okButtonText;
    
    if (isDanger) {
      el.btnConfirmOk.className = 'btn btn-danger';
    } else {
      el.btnConfirmOk.className = 'btn btn-primary';
    }

    state.confirmCallback = onConfirm;
    el.modalConfirm.classList.remove('hidden');
  }

  function hideConfirm() {
    el.modalConfirm.classList.add('hidden');
    state.confirmCallback = null;
  }

  el.btnConfirmOk.addEventListener('click', () => {
    if (typeof state.confirmCallback === 'function') {
      state.confirmCallback();
    }
    hideConfirm();
  });

  el.btnConfirmCancel.addEventListener('click', hideConfirm);
  el.btnConfirmCancelX.addEventListener('click', hideConfirm);

  // Modal Generic Close Handlers
  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const modalId = btn.getAttribute('data-close-modal');
      const targetModal = document.getElementById(modalId);
      if (targetModal) targetModal.classList.add('hidden');
    });
  });

  // Extract variables from template string {変数名}
  function extractVariables(content) {
    if (!content) return [];
    const regex = /\{([^}]+)\}/g;
    const vars = [];
    let match;
    while ((match = regex.exec(content)) !== null) {
      const varName = match[1].trim();
      if (varName && !vars.includes(varName)) {
        vars.push(varName);
      }
    }
    return vars;
  }

  // Format Date for UI (YYYY/MM/DD HH:mm)
  function formatDate(timestamp) {
    if (!timestamp) return '';
    const d = new Date(timestamp);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const h = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${y}/${m}/${day} ${h}:${min}`;
  }

  // Sanitize text for display
  function escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /* ==========================================================================
     2. Theme Management
     ========================================================================== */
  function applyTheme(theme) {
    state.theme = theme;
    let actualTheme = theme;
    if (theme === 'auto') {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      actualTheme = prefersDark ? 'dark' : 'light';
    }

    if (actualTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', '#0b0f19');
    } else {
      document.documentElement.removeAttribute('data-theme');
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', '#ffffff');
    }

    // Sync radio buttons
    el.themeRadios.forEach(radio => {
      radio.checked = radio.value === theme;
    });
  }

  // Listen to OS theme changes when on auto
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (state.theme === 'auto') {
        applyTheme('auto');
      }
    });
  }

  // Header Theme Quick Toggle
  el.btnThemeToggle.addEventListener('click', async () => {
    let nextTheme = 'light';
    if (state.theme === 'light') nextTheme = 'dark';
    else if (state.theme === 'dark') nextTheme = 'auto';
    else nextTheme = 'light';

    applyTheme(nextTheme);
    await window.appDB.setState('theme', nextTheme);
    showToast(`テーマ: ${nextTheme === 'auto' ? '自動' : nextTheme === 'dark' ? 'ダーク' : 'ライト'}`);
  });

  el.themeRadios.forEach(radio => {
    radio.addEventListener('change', async (e) => {
      const selected = e.target.value;
      applyTheme(selected);
      await window.appDB.setState('theme', selected);
    });
  });

  /* ==========================================================================
     3. Tab Navigation
     ========================================================================== */
  const viewTitles = {
    'view-create': '投稿作成',
    'view-templates': 'テンプレート管理',
    'view-history': '投稿履歴',
    'view-settings': '設定'
  };

  function switchView(viewId) {
    state.currentView = viewId;
    
    // Update Nav buttons
    el.navItems.forEach(item => {
      if (item.getAttribute('data-view') === viewId) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Update Views
    el.tabViews.forEach(view => {
      if (view.id === viewId) {
        view.classList.add('active');
      } else {
        view.classList.remove('active');
      }
    });

    // Update Title
    el.pageTitle.textContent = viewTitles[viewId] || '投稿メーカー';

    // Refresh view specific contents
    if (viewId === 'view-templates') {
      renderTemplatesList();
    } else if (viewId === 'view-history') {
      renderHistoryList();
    } else if (viewId === 'view-settings') {
      renderSettingsPlantsList();
      renderSettingsHashtagsList();
    } else if (viewId === 'view-create') {
      updateLivePreview();
    }
  }

  el.navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetView = item.getAttribute('data-view');
      switchView(targetView);
    });
  });

  el.btnManageHashtagsJump.addEventListener('click', () => {
    switchView('view-settings');
  });

  el.btnQuickNewTemplate.addEventListener('click', () => {
    openTemplateModal();
  });

  el.btnQuickNewPlant.addEventListener('click', () => {
    openPlantModal();
  });

  /* ==========================================================================
     4. Plant Profiles Management & Autofill Integration
     ========================================================================== */

  // Load plants into Creator Dropdown
  async function loadPlantProfilesForCreator() {
    state.plants = await window.appDB.getAllPlants();
    
    let optionsHtml = '<option value="">-- 登録植物を選択して自動入力 --</option>';
    optionsHtml += state.plants.map(p => {
      const codeLabel = p.managementCode ? ` [${p.managementCode}]` : '';
      return `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)}${escapeHTML(codeLabel)}</option>`;
    }).join('');

    el.selectPlantProfile.innerHTML = optionsHtml;
  }

  // Plant Profile mapping dictionaries
  const PLANT_FIELD_MAPPING = {
    name: ['植物名', '名前', '品種', '品種名', 'Name', 'PlantName', '植物'],
    origin: ['原産地', '産地', '生息地', 'Origin'],
    managementCode: ['管理番号', '管理コード', '管理No', '個体番号', 'No', 'ID', 'Code'],
    acquireDate: ['入手日', '購入日', 'お迎え日', '導入日', 'AcquireDate'],
    cultivateDate: ['栽培開始日', '播種日', '定植日', '発芽日', 'CultivateDate'],
    scientificName: ['学名', 'ScientificName', 'ラテン名'],
    age: ['樹齢', '年齢', '栽培年数', '栽培期間', 'Age'],
    source: ['入手先', '購入先', '購入店', '入手ルート', 'Source'],
    memo: ['メモ', '特徴', '魅力', 'お気に入りポイント', 'Memo']
  };

  // Autofill fields based on selected plant profile
  async function applyPlantProfileToForm(plantId) {
    if (!plantId) return;
    const plant = state.plants.find(p => p.id === plantId);
    if (!plant) return;

    const currentTmpl = state.templates.find(t => t.id === state.currentTemplateId);
    if (!currentTmpl) return;

    const variables = extractVariables(currentTmpl.content).filter(v => v !== 'ハッシュタグ');
    let filledCount = 0;

    variables.forEach(varName => {
      // Find matching plant property
      for (const [propKey, aliases] of Object.entries(PLANT_FIELD_MAPPING)) {
        if (aliases.some(alias => varName.includes(alias) || alias.includes(varName))) {
          const plantVal = plant[propKey];
          if (plantVal !== undefined && plantVal !== null && plantVal !== '') {
            state.formValues[varName] = plantVal;
            filledCount++;
            
            // Update input DOM element if present
            const inputEl = document.getElementById(`input-var-${varName}`);
            if (inputEl) {
              inputEl.value = plantVal;
            }
            break;
          }
        }
      }
    });

    // Save updated form values to DB
    await window.appDB.setState(`formValues_${state.currentTemplateId}`, state.formValues);
    updateLivePreview();

    showToast(`「${plant.name}」の情報を反映しました（${filledCount}項目）`);
  }

  el.selectPlantProfile.addEventListener('change', (e) => {
    const plantId = e.target.value;
    if (plantId) {
      applyPlantProfileToForm(plantId);
    }
  });

  el.btnApplyPlant.addEventListener('click', () => {
    const plantId = el.selectPlantProfile.value;
    if (!plantId) {
      showToast('植物を選択してください');
      return;
    }
    applyPlantProfileToForm(plantId);
  });

  // Render Plants List in Settings View
  async function renderSettingsPlantsList() {
    state.plants = await window.appDB.getAllPlants();

    if (state.plants.length === 0) {
      el.settingsPlantsList.innerHTML = '<p class="hint-text">登録された植物プロフィールはありません</p>';
      return;
    }

    el.settingsPlantsList.innerHTML = state.plants.map(plant => `
      <div class="plant-manage-item" data-id="${escapeHTML(plant.id)}">
        <div class="plant-manage-info">
          <div class="plant-manage-header-row">
            <span class="plant-manage-name">${escapeHTML(plant.name)}</span>
            ${plant.managementCode ? `<span class="plant-code-pill">${escapeHTML(plant.managementCode)}</span>` : ''}
          </div>
          <div class="plant-manage-details">
            ${plant.origin ? `🌍 原産地: ${escapeHTML(plant.origin)} ` : ''}
            ${plant.age ? `📅 樹齢: ${escapeHTML(plant.age)} ` : ''}
            ${plant.acquireDate ? `🗓 入手: ${escapeHTML(plant.acquireDate)} ` : ''}
          </div>
          ${plant.memo ? `<div class="plant-manage-memo">📝 ${escapeHTML(plant.memo)}</div>` : ''}
        </div>
        <div style="display: flex; gap: 6px; flex-shrink: 0;">
          <button type="button" class="btn btn-secondary btn-sm btn-edit-plant" data-id="${escapeHTML(plant.id)}">編集</button>
          <button type="button" class="btn btn-outline-danger btn-sm btn-delete-plant" data-id="${escapeHTML(plant.id)}" data-name="${escapeHTML(plant.name)}">削除</button>
        </div>
      </div>
    `).join('');

    // Actions
    el.settingsPlantsList.querySelectorAll('.btn-edit-plant').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const plant = state.plants.find(p => p.id === id);
        if (plant) openPlantModal(plant);
      });
    });

    el.settingsPlantsList.querySelectorAll('.btn-delete-plant').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const name = btn.getAttribute('data-name');
        showConfirm('植物プロフィール削除', `「${name}」を削除しますか？`, async () => {
          await window.appDB.deletePlant(id);
          showToast('植物プロフィールを削除しました');
          renderSettingsPlantsList();
          loadPlantProfilesForCreator();
        });
      });
    });
  }

  // Plant Modal Open
  function openPlantModal(plant = null) {
    if (plant) {
      el.modalPlantTitle.textContent = '植物プロフィール編集';
      el.editPlantId.value = plant.id;
      el.editPlantName.value = plant.name || '';
      el.editPlantCode.value = plant.managementCode || '';
      el.editPlantOrigin.value = plant.origin || '';
      el.editPlantAcquire.value = plant.acquireDate || '';
      el.editPlantCultivate.value = plant.cultivateDate || '';
      el.editPlantScientific.value = plant.scientificName || '';
      el.editPlantAge.value = plant.age || '';
      el.editPlantSource.value = plant.source || '';
      el.editPlantMemo.value = plant.memo || '';
    } else {
      el.modalPlantTitle.textContent = '植物プロフィール新規登録';
      el.editPlantId.value = '';
      el.editPlantName.value = '';
      el.editPlantCode.value = '';
      el.editPlantOrigin.value = '';
      el.editPlantAcquire.value = '';
      el.editPlantCultivate.value = '';
      el.editPlantScientific.value = '';
      el.editPlantAge.value = '';
      el.editPlantSource.value = '';
      el.editPlantMemo.value = '';
    }
    el.modalPlant.classList.remove('hidden');
    el.editPlantName.focus();
  }

  el.btnAddPlantProfile.addEventListener('click', () => {
    openPlantModal();
  });

  // Plant Form Submit
  el.formPlantEdit.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = el.editPlantName.value.trim();
    if (!name) {
      showToast('植物名を入力してください');
      return;
    }

    const item = {
      id: el.editPlantId.value.trim() || undefined,
      name,
      managementCode: el.editPlantCode.value.trim(),
      origin: el.editPlantOrigin.value.trim(),
      acquireDate: el.editPlantAcquire.value.trim(),
      cultivateDate: el.editPlantCultivate.value.trim(),
      scientificName: el.editPlantScientific.value.trim(),
      age: el.editPlantAge.value.trim(),
      source: el.editPlantSource.value.trim(),
      memo: el.editPlantMemo.value.trim()
    };

    const saved = await window.appDB.savePlant(item);
    el.modalPlant.classList.add('hidden');
    showToast('植物プロフィールを保存しました');

    await renderSettingsPlantsList();
    await loadPlantProfilesForCreator();

    // Auto select newly registered plant in creator view
    el.selectPlantProfile.value = saved.id;
  });

  /* ==========================================================================
     5. Creator View: Form Generation & Live Preview
     ========================================================================== */

  // Load and render template options
  async function loadTemplatesForCreator() {
    state.templates = await window.appDB.getAllTemplates();
    
    // Fallback if empty
    if (!state.templates || state.templates.length === 0) {
      el.selectTemplate.innerHTML = '<option value="">テンプレートがありません</option>';
      el.templateChips.innerHTML = '';
      el.dynamicFormContainer.innerHTML = '<p class="empty-state-text">テンプレートを作成してください</p>';
      return;
    }

    // Restore last used template or first
    const savedLastTmplId = await window.appDB.getState('lastTemplateId');
    if (savedLastTmplId && state.templates.some(t => t.id === savedLastTmplId)) {
      state.currentTemplateId = savedLastTmplId;
    } else {
      state.currentTemplateId = state.templates[0].id;
    }

    // Populate Select Options
    el.selectTemplate.innerHTML = state.templates.map(t => 
      `<option value="${escapeHTML(t.id)}" ${t.id === state.currentTemplateId ? 'selected' : ''}>${escapeHTML(t.name)}</option>`
    ).join('');

    // Populate Chips
    el.templateChips.innerHTML = state.templates.map(t => 
      `<button type="button" class="chip-btn ${t.id === state.currentTemplateId ? 'active' : ''}" data-tmpl-id="${escapeHTML(t.id)}">${escapeHTML(t.name)}</button>`
    ).join('');

    // Attach click listeners to chips
    el.templateChips.querySelectorAll('.chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-tmpl-id');
        selectTemplate(id);
      });
    });

    // Build Form for selected template
    await buildDynamicForm();
  }

  // Switch Template Action
  async function selectTemplate(tmplId) {
    if (state.currentTemplateId === tmplId) return;
    state.currentTemplateId = tmplId;
    await window.appDB.setState('lastTemplateId', tmplId);

    // Sync Select Dropdown
    el.selectTemplate.value = tmplId;

    // Sync Chips
    el.templateChips.querySelectorAll('.chip-btn').forEach(btn => {
      if (btn.getAttribute('data-tmpl-id') === tmplId) {
        btn.classList.add('active');
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      } else {
        btn.classList.remove('active');
      }
    });

    await buildDynamicForm();
  }

  el.selectTemplate.addEventListener('change', (e) => {
    selectTemplate(e.target.value);
  });

  // Build Dynamic Input Form from Template Variables
  async function buildDynamicForm() {
    const currentTmpl = state.templates.find(t => t.id === state.currentTemplateId);
    if (!currentTmpl) {
      el.dynamicFormContainer.innerHTML = '';
      updateLivePreview();
      return;
    }

    const variables = extractVariables(currentTmpl.content);
    // Filter out {ハッシュタグ} since it's controlled by hashtag manager section
    const formVariables = variables.filter(v => v !== 'ハッシュタグ');

    if (formVariables.length === 0) {
      el.dynamicFormContainer.innerHTML = '<p class="hint-text" style="padding: 10px 0;">このテンプレートには自由入力変数がありません（直接プレビューされます）</p>';
      updateLivePreview();
      return;
    }

    // Load persisted form values for this template
    const savedValuesKey = `formValues_${currentTmpl.id}`;
    const savedValues = (await window.appDB.getState(savedValuesKey)) || {};
    state.formValues = { ...savedValues };

    let html = '';
    formVariables.forEach(varName => {
      const isMultiLine = isTextareaVariable(varName);
      const val = state.formValues[varName] !== undefined ? state.formValues[varName] : '';

      if (isMultiLine) {
        html += `
          <div class="field-group">
            <label for="input-var-${escapeHTML(varName)}" class="field-label">${escapeHTML(varName)}</label>
            <textarea id="input-var-${escapeHTML(varName)}" class="form-textarea dynamic-input" data-var="${escapeHTML(varName)}" placeholder="${escapeHTML(varName)}を入力">${escapeHTML(val)}</textarea>
          </div>
        `;
      } else {
        html += `
          <div class="field-group">
            <label for="input-var-${escapeHTML(varName)}" class="field-label">${escapeHTML(varName)}</label>
            <input type="text" id="input-var-${escapeHTML(varName)}" class="form-input dynamic-input" data-var="${escapeHTML(varName)}" value="${escapeHTML(val)}" placeholder="${escapeHTML(varName)}を入力">
          </div>
        `;
      }
    });

    el.dynamicFormContainer.innerHTML = html;

    // Attach real-time input listeners (input, change, keyup, paste)
    el.dynamicFormContainer.querySelectorAll('.dynamic-input').forEach(input => {
      const handleInputChange = async (e) => {
        const varName = e.target.getAttribute('data-var');
        state.formValues[varName] = e.target.value;
        // Save to IndexedDB
        await window.appDB.setState(`formValues_${state.currentTemplateId}`, state.formValues);
        updateLivePreview();
      };

      input.addEventListener('input', handleInputChange);
      input.addEventListener('change', handleInputChange);
      input.addEventListener('keyup', handleInputChange);
      input.addEventListener('paste', handleInputChange);
    });

    updateLivePreview();
  }

  // Determine if a variable is suited for multiline textarea
  function isTextareaVariable(varName) {
    const multiLineKeywords = ['コメント', '感想', 'メモ', '内容', '本文', '説明', '特徴', 'お気に入り', '様子', '詳細', 'メッセージ', '変化'];
    return multiLineKeywords.some(keyword => varName.includes(keyword));
  }

  // Clear inputs button
  el.btnClearInputs.addEventListener('click', () => {
    showConfirm('入力のクリア', '入力フォームの全項目をクリアしますか？', async () => {
      state.formValues = {};
      await window.appDB.setState(`formValues_${state.currentTemplateId}`, {});
      el.dynamicFormContainer.querySelectorAll('.dynamic-input').forEach(input => {
        input.value = '';
      });
      el.selectPlantProfile.value = '';
      updateLivePreview();
      showToast('入力をクリアしました');
    }, 'クリアする', false);
  });

  /* ==========================================================================
     6. Hashtag Sets Selection & Manual Tags
     ========================================================================== */

  async function loadHashtagSetsForCreator() {
    state.hashtagSets = await window.appDB.getAllHashtags();
    
    // Restore selected hashtag set IDs
    const savedSelected = (await window.appDB.getState('selectedHashtagSetIds')) || [];
    state.selectedHashtagSetIds = new Set(savedSelected);

    // Restore manual tags
    const savedManual = (await window.appDB.getState('manualHashtags')) || [];
    state.manualHashtags = Array.isArray(savedManual) ? savedManual : [];

    renderHashtagSetsUI();
    renderActiveTagsPills();
  }

  function renderHashtagSetsUI() {
    if (!state.hashtagSets || state.hashtagSets.length === 0) {
      el.hashtagSetsContainer.innerHTML = `
        <div style="padding: 12px; background: var(--bg-surface-subtle); border-radius: var(--radius-md); text-align: center;">
          <p class="hint-text">ハッシュタグセットが未登録です。「管理」ボタンから作成できます。</p>
        </div>
      `;
      return;
    }

    el.hashtagSetsContainer.innerHTML = state.hashtagSets.map(set => {
      const isChecked = state.selectedHashtagSetIds.has(set.id);
      return `
        <div class="hashtag-set-item ${isChecked ? 'selected' : ''}" data-set-id="${escapeHTML(set.id)}">
          <input type="checkbox" class="hashtag-set-checkbox" ${isChecked ? 'checked' : ''} aria-label="${escapeHTML(set.name)}">
          <div class="hashtag-set-content">
            <div class="hashtag-set-title">${escapeHTML(set.name)}</div>
            <div class="hashtag-set-tags">${escapeHTML(set.tags)}</div>
          </div>
        </div>
      `;
    }).join('');

    // Toggle listener
    el.hashtagSetsContainer.querySelectorAll('.hashtag-set-item').forEach(item => {
      item.addEventListener('click', async (e) => {
        const setId = item.getAttribute('data-set-id');
        const checkbox = item.querySelector('.hashtag-set-checkbox');
        
        if (e.target !== checkbox) {
          checkbox.checked = !checkbox.checked;
        }

        if (checkbox.checked) {
          state.selectedHashtagSetIds.add(setId);
          item.classList.add('selected');
        } else {
          state.selectedHashtagSetIds.delete(setId);
          item.classList.remove('selected');
        }

        // Persist
        await window.appDB.setState('selectedHashtagSetIds', Array.from(state.selectedHashtagSetIds));
        renderActiveTagsPills();
        updateLivePreview();
      });
    });
  }

  // Manual Hashtags Addition
  function addManualHashtagsFromInput() {
    const raw = el.inputManualTags.value.trim();
    if (!raw) return;

    const words = raw.split(/[\s,]+/);
    words.forEach(w => {
      let tag = w.trim();
      if (!tag) return;
      if (!tag.startsWith('#')) {
        tag = '#' + tag;
      }
      if (!state.manualHashtags.includes(tag)) {
        state.manualHashtags.push(tag);
      }
    });

    el.inputManualTags.value = '';
    saveAndRefreshManualTags();
  }

  el.btnAddManualTag.addEventListener('click', addManualHashtagsFromInput);
  el.inputManualTags.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addManualHashtagsFromInput();
    }
  });

  async function saveAndRefreshManualTags() {
    await window.appDB.setState('manualHashtags', state.manualHashtags);
    renderActiveTagsPills();
    updateLivePreview();
  }

  // Render Combined Active Tags Pills
  function renderActiveTagsPills() {
    const allTags = getCombinedHashtagsArray();
    if (allTags.length === 0) {
      el.activeTagsPreview.innerHTML = '<span class="hint-text">選択・追加されたハッシュタグはありません</span>';
      return;
    }

    el.activeTagsPreview.innerHTML = allTags.map(tag => {
      const isManual = state.manualHashtags.includes(tag);
      return `
        <span class="tag-pill">
          ${escapeHTML(tag)}
          ${isManual ? `<button type="button" class="btn-remove-tag" data-manual-tag="${escapeHTML(tag)}" title="削除">&times;</button>` : ''}
        </span>
      `;
    }).join('');

    // Listener for manual tag removal
    el.activeTagsPreview.querySelectorAll('.btn-remove-tag').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tagToRemove = btn.getAttribute('data-manual-tag');
        state.manualHashtags = state.manualHashtags.filter(t => t !== tagToRemove);
        saveAndRefreshManualTags();
      });
    });
  }

  // Get combined unique list of hashtags
  function getCombinedHashtagsArray() {
    const tags = [];

    // From selected sets
    state.selectedHashtagSetIds.forEach(id => {
      const set = state.hashtagSets.find(s => s.id === id);
      if (set && set.tags) {
        const setWords = set.tags.split(/[\s,]+/);
        setWords.forEach(w => {
          let t = w.trim();
          if (t) {
            if (!t.startsWith('#')) t = '#' + t;
            if (!tags.includes(t)) tags.push(t);
          }
        });
      }
    });

    // From manual list
    state.manualHashtags.forEach(t => {
      if (!tags.includes(t)) tags.push(t);
    });

    return tags;
  }

  function getCombinedHashtagsString() {
    const arr = getCombinedHashtagsArray();
    return arr.join(' ');
  }

  /* ==========================================================================
     7. Generate Output Text & Live Preview
     ========================================================================== */

  function generateCompletePostText() {
    const currentTmpl = state.templates.find(t => t.id === state.currentTemplateId);
    if (!currentTmpl) return '';

    let content = currentTmpl.content;
    const variables = extractVariables(content);
    const hashtagStr = getCombinedHashtagsString();

    // Replace all variables
    variables.forEach(varName => {
      const regex = new RegExp(`\\{${escapeRegExp(varName)}\\}`, 'g');
      if (varName === 'ハッシュタグ') {
        content = content.replace(regex, hashtagStr);
      } else {
        const val = state.formValues[varName] !== undefined ? state.formValues[varName] : '';
        content = content.replace(regex, val);
      }
    });

    // If template did NOT have {ハッシュタグ} but hashtags are selected, append them at the end
    if (!variables.includes('ハッシュタグ') && hashtagStr) {
      content = content.trimEnd() + '\n\n' + hashtagStr;
    }

    return content;
  }

  function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function updateLivePreview() {
    const output = generateCompletePostText();
    el.textPreview.textContent = output;
    el.charCount.textContent = `${output.length}文字`;
  }

  /* ==========================================================================
     8. Copy to Clipboard (iOS Safari Optimized + Fallback)
     ========================================================================== */

  async function copyTextToClipboard(text) {
    if (!text) {
      showToast('コピーする文章がありません');
      return false;
    }

    // Modern Clipboard API
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        showToast('コピーしました！');
        return true;
      } catch (err) {
        console.warn('Clipboard API writeText failed, falling back:', err);
      }
    }

    // iOS Safari / Legacy ExecCommand Fallback
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.top = '0';
      textArea.style.left = '0';
      textArea.style.width = '2em';
      textArea.style.height = '2em';
      textArea.style.padding = '0';
      textArea.style.border = 'none';
      textArea.style.outline = 'none';
      textArea.style.boxShadow = 'none';
      textArea.style.background = 'transparent';
      textArea.style.fontSize = '16px';

      document.body.appendChild(textArea);
      textArea.focus();
      textArea.setSelectionRange(0, textArea.value.length);

      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);

      if (successful) {
        showToast('コピーしました！');
        return true;
      } else {
        throw new Error('execCommand returned false');
      }
    } catch (err) {
      console.error('Fallback copy failed:', err);
      showToast('コピーに失敗しました。手動で選択してコピーしてください');
      return false;
    }
  }

  el.btnCopyPost.addEventListener('click', async () => {
    const text = generateCompletePostText();
    await copyTextToClipboard(text);
  });

  /* ==========================================================================
     9. History Management
     ========================================================================== */

  el.btnSaveHistory.addEventListener('click', async () => {
    const text = generateCompletePostText();
    if (!text || text.trim() === '') {
      showToast('文章が空のため保存できません');
      return;
    }

    const currentTmpl = state.templates.find(t => t.id === state.currentTemplateId);
    const tmplName = currentTmpl ? currentTmpl.name : 'カスタム';

    await window.appDB.addHistory({
      content: text,
      templateId: state.currentTemplateId,
      templateName: tmplName
    });

    showToast('履歴に保存しました！');
  });

  async function renderHistoryList() {
    const historyList = await window.appDB.getAllHistory();

    if (!historyList || historyList.length === 0) {
      el.historyListContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📝</div>
          <div class="empty-state-title">保存された履歴はありません</div>
          <p class="empty-state-text">「投稿作成」画面で「履歴に保存」ボタンを押すと、ここに保存されます。</p>
        </div>
      `;
      return;
    }

    el.historyListContainer.innerHTML = historyList.map(item => `
      <div class="item-card" data-history-id="${escapeHTML(item.id)}">
        <div class="item-card-header">
          <div>
            <div class="item-card-title">${escapeHTML(item.templateName || '投稿文')}</div>
            <div class="item-card-date">${formatDate(item.createdAt)}</div>
          </div>
          <span class="char-count-badge">${item.content.length}文字</span>
        </div>
        <div class="item-card-body">${escapeHTML(item.content)}</div>
        <div class="item-card-actions">
          <button type="button" class="btn btn-outline-danger btn-delete-history" data-id="${escapeHTML(item.id)}">
            削除
          </button>
          <button type="button" class="btn btn-primary btn-sm btn-copy-history" data-content="${escapeHTML(item.content)}">
            再コピー
          </button>
        </div>
      </div>
    `).join('');

    // Attach listeners
    el.historyListContainer.querySelectorAll('.btn-copy-history').forEach(btn => {
      btn.addEventListener('click', async () => {
        const content = btn.getAttribute('data-content');
        await copyTextToClipboard(content);
      });
    });

    el.historyListContainer.querySelectorAll('.btn-delete-history').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        showConfirm('履歴の削除', 'この投稿履歴を削除しますか？', async () => {
          await window.appDB.deleteHistory(id);
          showToast('履歴を削除しました');
          renderHistoryList();
        });
      });
    });
  }

  el.btnClearAllHistory.addEventListener('click', () => {
    showConfirm('履歴全件の削除', '保存されているすべての投稿履歴を削除しますか？この操作は元に戻せません。', async () => {
      await window.appDB.clearAllHistory();
      showToast('すべての履歴を削除しました');
      renderHistoryList();
    });
  });

  /* ==========================================================================
     10. Templates Management (CRUD)
     ========================================================================== */

  async function renderTemplatesList() {
    state.templates = await window.appDB.getAllTemplates();

    if (!state.templates || state.templates.length === 0) {
      el.templatesListContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📋</div>
          <div class="empty-state-title">テンプレートがありません</div>
          <p class="empty-state-text">右上の「新規作成」ボタンからテンプレートを作成しましょう。</p>
        </div>
      `;
      return;
    }

    el.templatesListContainer.innerHTML = state.templates.map(tmpl => {
      const vars = extractVariables(tmpl.content);
      return `
        <div class="item-card" data-template-id="${escapeHTML(tmpl.id)}">
          <div class="item-card-header">
            <div>
              <div class="item-card-title">${escapeHTML(tmpl.name)}</div>
              <div class="item-card-date">更新日: ${formatDate(tmpl.updatedAt)}</div>
            </div>
          </div>
          
          <div class="item-card-badge-wrap">
            ${vars.map(v => `<span class="var-badge">{${escapeHTML(v)}}</span>`).join('')}
          </div>

          <div class="item-card-body">${escapeHTML(tmpl.content)}</div>

          <div class="item-card-actions">
            <button type="button" class="btn btn-outline btn-sm btn-use-tmpl" data-id="${escapeHTML(tmpl.id)}">
              使用する
            </button>
            <button type="button" class="btn btn-outline btn-sm btn-dup-tmpl" data-id="${escapeHTML(tmpl.id)}">
              複製
            </button>
            <button type="button" class="btn btn-secondary btn-sm btn-edit-tmpl" data-id="${escapeHTML(tmpl.id)}">
              編集
            </button>
            <button type="button" class="btn btn-outline-danger btn-delete-tmpl" data-id="${escapeHTML(tmpl.id)}" data-name="${escapeHTML(tmpl.name)}">
              削除
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Actions Listeners
    el.templatesListContainer.querySelectorAll('.btn-use-tmpl').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        await selectTemplate(id);
        switchView('view-create');
      });
    });

    el.templatesListContainer.querySelectorAll('.btn-edit-tmpl').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const tmpl = await window.appDB.getTemplate(id);
        if (tmpl) openTemplateModal(tmpl);
      });
    });

    el.templatesListContainer.querySelectorAll('.btn-dup-tmpl').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const tmpl = await window.appDB.getTemplate(id);
        if (tmpl) {
          const duplicated = {
            name: `${tmpl.name} (コピー)`,
            content: tmpl.content
          };
          await window.appDB.saveTemplate(duplicated);
          showToast('テンプレートを複製しました');
          renderTemplatesList();
          loadTemplatesForCreator();
        }
      });
    });

    el.templatesListContainer.querySelectorAll('.btn-delete-tmpl').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const name = btn.getAttribute('data-name');
        showConfirm('テンプレート削除', `テンプレート「${name}」を削除しますか？`, async () => {
          await window.appDB.deleteTemplate(id);
          showToast('テンプレートを削除しました');
          renderTemplatesList();
          loadTemplatesForCreator();
        });
      });
    });
  }

  // Template Modal Open
  function openTemplateModal(tmpl = null) {
    if (tmpl) {
      el.modalTmplTitle.textContent = 'テンプレート編集';
      el.editTmplId.value = tmpl.id;
      el.editTmplName.value = tmpl.name;
      el.editTmplContent.value = tmpl.content;
    } else {
      el.modalTmplTitle.textContent = 'テンプレート新規作成';
      el.editTmplId.value = '';
      el.editTmplName.value = '';
      el.editTmplContent.value = '';
    }
    updateDetectedVarsPreview();
    el.modalTemplate.classList.remove('hidden');
    el.editTmplName.focus();
  }

  el.btnCreateTemplate.addEventListener('click', () => {
    openTemplateModal();
  });

  // Real-time detected variables preview inside modal
  function updateDetectedVarsPreview() {
    const vars = extractVariables(el.editTmplContent.value);
    if (vars.length === 0) {
      el.detectedVarsList.innerHTML = '<span class="no-vars-text">変数がありません</span>';
    } else {
      el.detectedVarsList.innerHTML = vars.map(v => `<span class="var-badge">{${escapeHTML(v)}}</span>`).join('');
    }
  }

  el.editTmplContent.addEventListener('input', updateDetectedVarsPreview);

  // Variable helper insert buttons
  document.querySelectorAll('[data-insert-var]').forEach(btn => {
    btn.addEventListener('click', () => {
      const varTag = btn.getAttribute('data-insert-var');
      const textarea = el.editTmplContent;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = textarea.value;

      textarea.value = text.substring(0, start) + varTag + text.substring(end);
      textarea.selectionStart = textarea.selectionEnd = start + varTag.length;
      textarea.focus();
      updateDetectedVarsPreview();
    });
  });

  // Template Form Submit
  el.formTemplateEdit.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = el.editTmplName.value.trim();
    const content = el.editTmplContent.value.trim();
    const id = el.editTmplId.value.trim();

    if (!name || !content) {
      showToast('テンプレート名と本文を入力してください');
      return;
    }

    const item = {
      id: id || undefined,
      name,
      content
    };

    const saved = await window.appDB.saveTemplate(item);
    el.modalTemplate.classList.add('hidden');
    showToast('テンプレートを保存しました');

    await renderTemplatesList();
    await loadTemplatesForCreator();
    
    // Select newly saved template
    await selectTemplate(saved.id);
  });

  /* ==========================================================================
     11. Hashtags Management (Settings Tab)
     ========================================================================== */

  async function renderSettingsHashtagsList() {
    state.hashtagSets = await window.appDB.getAllHashtags();

    if (!state.hashtagSets || state.hashtagSets.length === 0) {
      el.settingsHashtagsList.innerHTML = '<p class="hint-text">ハッシュタグセットが登録されていません</p>';
      return;
    }

    el.settingsHashtagsList.innerHTML = state.hashtagSets.map(set => `
      <div class="hashtag-manage-item" data-id="${escapeHTML(set.id)}">
        <div class="hashtag-manage-info">
          <div class="hashtag-manage-name">${escapeHTML(set.name)}</div>
          <div class="hashtag-manage-preview">${escapeHTML(set.tags)}</div>
        </div>
        <div style="display: flex; gap: 6px;">
          <button type="button" class="btn btn-secondary btn-sm btn-edit-tagset" data-id="${escapeHTML(set.id)}">編集</button>
          <button type="button" class="btn btn-outline-danger btn-sm btn-delete-tagset" data-id="${escapeHTML(set.id)}" data-name="${escapeHTML(set.name)}">削除</button>
        </div>
      </div>
    `).join('');

    // Actions
    el.settingsHashtagsList.querySelectorAll('.btn-edit-tagset').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const set = state.hashtagSets.find(s => s.id === id);
        if (set) openHashtagModal(set);
      });
    });

    el.settingsHashtagsList.querySelectorAll('.btn-delete-tagset').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const name = btn.getAttribute('data-name');
        showConfirm('ハッシュタグセット削除', `セット「${name}」を削除しますか？`, async () => {
          await window.appDB.deleteHashtagSet(id);
          state.selectedHashtagSetIds.delete(id);
          await window.appDB.setState('selectedHashtagSetIds', Array.from(state.selectedHashtagSetIds));
          showToast('ハッシュタグセットを削除しました');
          renderSettingsHashtagsList();
          loadHashtagSetsForCreator();
        });
      });
    });
  }

  function openHashtagModal(set = null) {
    if (set) {
      el.modalHashtagTitle.textContent = 'ハッシュタグセット編集';
      el.editHashtagId.value = set.id;
      el.editHashtagName.value = set.name;
      el.editHashtagTags.value = set.tags;
    } else {
      el.modalHashtagTitle.textContent = 'ハッシュタグセット新規追加';
      el.editHashtagId.value = '';
      el.editHashtagName.value = '';
      el.editHashtagTags.value = '';
    }
    el.modalHashtag.classList.remove('hidden');
    el.editHashtagName.focus();
  }

  el.btnAddHashtagSet.addEventListener('click', () => {
    openHashtagModal();
  });

  el.formHashtagEdit.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = el.editHashtagName.value.trim();
    let tags = el.editHashtagTags.value.trim();
    const id = el.editHashtagId.value.trim();

    if (!name || !tags) {
      showToast('セット名とハッシュタグを入力してください');
      return;
    }

    // Format tags so all words start with #
    const formattedTags = tags.split(/[\s,]+/).map(w => {
      const t = w.trim();
      if (!t) return '';
      return t.startsWith('#') ? t : '#' + t;
    }).filter(Boolean).join(' ');

    await window.appDB.saveHashtagSet({
      id: id || undefined,
      name,
      tags: formattedTags
    });

    el.modalHashtag.classList.add('hidden');
    showToast('ハッシュタグセットを保存しました');
    await renderSettingsHashtagsList();
    await loadHashtagSetsForCreator();
  });

  /* ==========================================================================
     12. Backup & Restore (Export / Import JSON)
     ========================================================================== */

  // Export JSON Backup
  el.btnExportBackup.addEventListener('click', async () => {
    try {
      const backupData = await window.appDB.exportBackup();
      const jsonStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      
      const now = new Date();
      const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
      const fileName = `insta_post_maker_backup_${timestamp}.json`;

      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);

      showToast('バックアップを出力しました');
    } catch (err) {
      console.error('Backup export error:', err);
      showToast('バックアップの出力に失敗しました');
    }
  });

  // Trigger file dialog
  el.btnTriggerImport.addEventListener('click', () => {
    el.inputImportBackup.value = '';
    el.inputImportBackup.click();
  });

  // Handle JSON Import
  el.inputImportBackup.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target.result;
        const backupJson = JSON.parse(text);

        // Preliminary validation
        if (!backupJson || !backupJson.data || !Array.isArray(backupJson.data.templates)) {
          throw new Error('バックアップファイルのデータ構造が正しくありません。');
        }

        const tmplCount = backupJson.data.templates.length;
        const tagCount = (backupJson.data.hashtags || []).length;
        const plantCount = (backupJson.data.plants || []).length;
        const histCount = (backupJson.data.history || []).length;

        showConfirm(
          'バックアップの復元',
          `このファイルからデータを復元しますか？\n（植物: ${plantCount}件 / テンプレート: ${tmplCount}件 / タグセット: ${tagCount}件 / 履歴: ${histCount}件）\n\n※現在のデータは上書きされます。`,
          async () => {
            try {
              await window.appDB.importBackup(backupJson);
              showToast('バックアップから正常に復元しました！');
              
              // Refresh all UI
              await loadTemplatesForCreator();
              await loadPlantProfilesForCreator();
              await loadHashtagSetsForCreator();
              renderSettingsPlantsList();
              renderSettingsHashtagsList();
            } catch (importErr) {
              console.error('Import error:', importErr);
              showToast(`復元エラー: ${importErr.message}`);
            }
          },
          '復元する',
          true
        );

      } catch (parseErr) {
        console.error('JSON Parse error:', parseErr);
        showToast('無効なJSONファイルです。正しいバックアップファイルを選択してください。');
      }
    };
    reader.readAsText(file);
  });

  /* ==========================================================================
     13. Reset All Data
     ========================================================================== */

  el.btnResetAllData.addEventListener('click', () => {
    showConfirm(
      '全データの初期化',
      'すべての植物プロフィール、テンプレート、ハッシュタグセット、投稿履歴を初期状態にリセットしますか？この操作は取り消せません。',
      async () => {
        await window.appDB.resetAllData();
        showToast('全データを初期化しました');
        await loadTemplatesForCreator();
        await loadPlantProfilesForCreator();
        await loadHashtagSetsForCreator();
        renderSettingsPlantsList();
        renderSettingsHashtagsList();
      },
      '初期化する',
      true
    );
  });

  /* ==========================================================================
     14. PWA Service Worker Registration
     ========================================================================== */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then(reg => console.log('ServiceWorker registered:', reg.scope))
        .catch(err => console.log('ServiceWorker registration failed:', err));
    });
  }

  /* ==========================================================================
     15. Initial App Bootstrap
     ========================================================================== */
  try {
    // Load saved theme
    const savedTheme = (await window.appDB.getState('theme')) || 'auto';
    applyTheme(savedTheme);

    // Initialize data in creator view
    await loadTemplatesForCreator();
    await loadPlantProfilesForCreator();
    await loadHashtagSetsForCreator();

    console.log('Instagram投稿メーカー initialized successfully with Plant Profiles.');
  } catch (bootErr) {
    console.error('Bootstrap error:', bootErr);
  }
});
