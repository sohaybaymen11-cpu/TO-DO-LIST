(() => {
  const vscode = acquireVsCodeApi();
  const $ = (id) => document.getElementById(id);
  const state = {
    project: emptyProject(),
    filePath: null,
    selectedId: null,
    zoom: 1,
    activeInspector: 'properties',
    dirty: false
  };

  function emptyProject() {
    return {
      format: 'tkinter-studio', version: 1,
      form: { title: 'My Tkinter App', width: 800, height: 500, bg: '#f5f6f8', resizable: true },
      widgets: []
    };
  }

  const widgetDefaults = {
    label:       { text: 'Label', w: 120, h: 30 },
    button:      { text: 'Button', w: 110, h: 34 },
    entry:       { text: '', placeholder: 'Enter text...', w: 180, h: 34 },
    text:        { text: 'Text area', w: 220, h: 100 },
    checkbutton: { text: 'Checkbutton', w: 150, h: 30 },
    radiobutton: { text: 'Radiobutton', value: 'Option', w: 150, h: 30 },
    combobox:    { text: 'Select an option', values: 'Option 1, Option 2, Option 3', w: 180, h: 34 },
    listbox:     { text: 'Listbox', values: 'Item 1, Item 2, Item 3', w: 180, h: 100 },
    spinbox:     { text: '0', from: 0, to: 100, w: 120, h: 32 },
    scale:       { text: '', from: 0, to: 100, w: 180, h: 38 },
    progressbar: { text: '', maximum: 100, w: 180, h: 22 },
    frame:       { text: '', w: 220, h: 140 },
    labelframe:  { text: 'LabelFrame', w: 220, h: 140 },
    canvas:      { text: '', w: 200, h: 120 }
  };

  const labels = {
    label: 'Label', button: 'Button', entry: 'Entry', text: 'Text',
    checkbutton: 'Checkbutton', radiobutton: 'Radiobutton', combobox: 'Combobox',
    listbox: 'Listbox', spinbox: 'Spinbox', scale: 'Scale', progressbar: 'Progressbar',
    frame: 'Frame', labelframe: 'LabelFrame', canvas: 'Canvas'
  };

  function markDirty() {
    state.dirty = true;
    $('statusText').textContent = 'Unsaved changes';
    document.title = 'Tkinter Studio •';
  }

  function toast(message, kind = 'success') {
    const el = $('toast');
    el.textContent = message;
    el.className = `toast show ${kind}`;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { el.className = 'toast'; }, 2500);
  }

  function makeId() {
    return `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function addWidget(type, x, y) {
    if (!widgetDefaults[type]) return;
    const count = state.project.widgets.filter(w => w.type === type).length + 1;
    const base = type.replace(/[^a-z]/g, '') || 'widget';
    const defaults = widgetDefaults[type];
    const widget = {
      id: makeId(), type, name: `${base}${count}`,
      x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)),
      w: defaults.w, h: defaults.h, text: defaults.text || '',
      fg: '#20242d', bg: '#ffffff', font: 'Arial', fontSize: 10, bold: false,
      values: defaults.values || '', command: '', placeholder: defaults.placeholder || '',
      from: defaults.from ?? 0, to: defaults.to ?? 100, maximum: defaults.maximum ?? 100,
      value: defaults.value || ''
    };
    state.project.widgets.push(widget);
    state.selectedId = widget.id;
    markDirty();
    render();
  }

  function selectedWidget() {
    return state.project.widgets.find(w => w.id === state.selectedId) || null;
  }

  function escapeText(value) {
    return String(value ?? '');
  }

  function makePreview(widget) {
    const wrap = document.createElement('div');
    wrap.className = `mock-widget mock-${widget.type}`;
    wrap.dataset.id = widget.id;
    wrap.style.left = `${Number(widget.x) || 0}px`;
    wrap.style.top = `${Number(widget.y) || 0}px`;
    wrap.style.width = `${Math.max(24, Number(widget.w) || 120)}px`;
    wrap.style.height = `${Math.max(20, Number(widget.h) || 32)}px`;
    wrap.style.color = widget.fg || '#20242d';
    wrap.style.fontFamily = widget.font || 'Arial';
    wrap.style.fontSize = `${Math.max(6, Number(widget.fontSize) || 10)}px`;
    wrap.style.fontWeight = widget.bold ? '700' : '400';
    if (['label', 'button', 'frame', 'labelframe', 'canvas'].includes(widget.type)) {
      wrap.style.backgroundColor = widget.bg || '#ffffff';
    }
    if (widget.id === state.selectedId) wrap.classList.add('selected');

    const text = escapeText(widget.text);
    const values = String(widget.values || '').split(',').map(v => v.trim()).filter(Boolean);
    const content = document.createElement('div');
    content.className = 'mock-inner';

    switch (widget.type) {
      case 'label': content.textContent = text || 'Label'; break;
      case 'button': content.textContent = text || 'Button'; break;
      case 'entry':
        content.textContent = widget.placeholder || 'Entry';
        content.classList.add('mock-placeholder');
        break;
      case 'text':
        content.textContent = text || 'Text area';
        content.classList.add('mock-text-content');
        break;
      case 'checkbutton': content.innerHTML = '<span class="fake-check"></span>'; content.append(document.createTextNode(text)); break;
      case 'radiobutton': content.innerHTML = '<span class="fake-radio"></span>'; content.append(document.createTextNode(text)); break;
      case 'combobox': content.textContent = (values[0] || text || 'Select an option') + '  ▾'; break;
      case 'listbox':
        (values.length ? values : ['Item 1', 'Item 2', 'Item 3']).slice(0, 5).forEach((v, i) => {
          const line = document.createElement('div');
          line.className = `list-option ${i === 0 ? 'chosen' : ''}`;
          line.textContent = v;
          content.append(line);
        });
        break;
      case 'spinbox': content.textContent = `${text || '0'}   ▲▼`; break;
      case 'scale': content.innerHTML = '<span class="scale-track"><i></i></span>'; break;
      case 'progressbar': content.innerHTML = '<span class="progress-track"><i></i></span>'; break;
      case 'frame': content.innerHTML = '<span class="frame-label">Frame</span>'; break;
      case 'labelframe': content.innerHTML = `<span class="labelframe-title"></span>`; content.querySelector('.labelframe-title').textContent = text || 'LabelFrame'; break;
      case 'canvas': content.innerHTML = '<span class="canvas-hint">Canvas</span>'; break;
      default: content.textContent = text;
    }
    wrap.append(content);

    wrap.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.stopPropagation();
      selectWidget(widget.id);
      const startX = event.clientX;
      const startY = event.clientY;
      const originalX = Number(widget.x) || 0;
      const originalY = Number(widget.y) || 0;
      let moved = false;
      wrap.setPointerCapture(event.pointerId);
      const move = (moveEvent) => {
        const dx = (moveEvent.clientX - startX) / state.zoom;
        const dy = (moveEvent.clientY - startY) / state.zoom;
        if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
        if (moved) {
          wrap.style.left = `${Math.max(0, Math.round(originalX + dx))}px`;
          wrap.style.top = `${Math.max(0, Math.round(originalY + dy))}px`;
        }
      };
      const up = (upEvent) => {
        wrap.removeEventListener('pointermove', move);
        wrap.removeEventListener('pointerup', up);
        if (moved) {
          widget.x = Math.max(0, Math.round(originalX + (upEvent.clientX - startX) / state.zoom));
          widget.y = Math.max(0, Math.round(originalY + (upEvent.clientY - startY) / state.zoom));
          markDirty();
          render();
        }
      };
      wrap.addEventListener('pointermove', move);
      wrap.addEventListener('pointerup', up);
    });
    wrap.addEventListener('click', (event) => { event.stopPropagation(); selectWidget(widget.id); });
    return wrap;
  }

  function render() {
    const form = state.project.form;
    $('formTitlePreview').textContent = form.title || 'Untitled Form';
    $('treeFormName').textContent = form.title || 'Untitled Form';
    $('formCanvas').style.width = `${Number(form.width) || 800}px`;
    $('formCanvas').style.background = form.bg || '#f5f6f8';
    $('formContent').style.width = `${Number(form.width) || 800}px`;
    $('formContent').style.height = `${Number(form.height) || 500}px`;
    $('formContent').style.background = form.bg || '#f5f6f8';
    $('canvasSize').textContent = `${form.width} × ${form.height}`;
    $('formCanvas').style.transform = `scale(${state.zoom})`;
    $('formCanvas').style.transformOrigin = 'top left';
    $('zoomValue').textContent = `${Math.round(state.zoom * 100)}%`;
    $('formContent').replaceChildren(...state.project.widgets.map(makePreview));
    $('emptyHint').classList.toggle('hidden', state.project.widgets.length > 0);
    $('widgetCount').textContent = `${state.project.widgets.length} widget${state.project.widgets.length === 1 ? '' : 's'}`;
    renderTree();
    updatePropertyPanel();
  }

  function selectWidget(id) {
    state.selectedId = id;
    document.querySelectorAll('.mock-widget').forEach(el => el.classList.toggle('selected', el.dataset.id === id));
    renderTree();
    updatePropertyPanel();
  }

  function renderTree() {
    const container = $('widgetTree');
    container.replaceChildren();
    if (!state.project.widgets.length) {
      const empty = document.createElement('div');
      empty.className = 'tree-empty';
      empty.textContent = 'No widgets yet';
      container.append(empty);
      return;
    }
    state.project.widgets.forEach(widget => {
      const row = document.createElement('button');
      row.className = `tree-row ${widget.id === state.selectedId ? 'active' : ''}`;
      row.type = 'button';
      const icon = document.createElement('span');
      icon.className = 'tree-widget-icon';
      icon.textContent = ({label:'T',button:'▣',entry:'▤',text:'▧',checkbutton:'☑',radiobutton:'◉',combobox:'▾',listbox:'☷',spinbox:'↕',scale:'━',progressbar:'▰',frame:'▱',labelframe:'▣',canvas:'▦'})[widget.type] || '◇';
      const name = document.createElement('span');
      name.textContent = widget.name || labels[widget.type];
      const type = document.createElement('small');
      type.textContent = labels[widget.type] || widget.type;
      row.append(icon, name, type);
      row.addEventListener('click', () => selectWidget(widget.id));
      container.append(row);
    });
  }

  function setInput(id, value) { $(id).value = value ?? ''; }

  function updatePropertyPanel() {
    const widget = selectedWidget();
    $('widgetProperties').classList.toggle('hidden', !widget);
    $('noSelection').classList.toggle('hidden', !!widget);
    if (!widget) return;
    setInput('widgetName', widget.name);
    setInput('widgetText', widget.text);
    setInput('widgetValues', widget.values);
    setInput('widgetX', widget.x); setInput('widgetY', widget.y);
    setInput('widgetW', widget.w); setInput('widgetH', widget.h);
    setInput('widgetFontSize', widget.fontSize || 10);
    setInput('widgetBold', String(!!widget.bold));
    setColor('widgetFg', 'widgetFgText', widget.fg || '#20242d');
    setColor('widgetBg', 'widgetBgText', widget.bg || '#ffffff');
    setInput('widgetCommand', widget.command);
    setInput('eventCommand', widget.command);
    setInput('widgetPlaceholder', widget.placeholder);
    $('textProperty').classList.toggle('hidden', !['label','button','text','checkbutton','radiobutton','combobox','listbox','spinbox','labelframe'].includes(widget.type));
    $('valuesProperty').classList.toggle('hidden', !['combobox','listbox'].includes(widget.type));
    $('commandProperty').classList.toggle('hidden', widget.type !== 'button');
    $('placeholderProperty').classList.toggle('hidden', widget.type !== 'entry');
  }

  function setColor(colorId, textId, color) {
    $(colorId).value = /^#[0-9a-f]{6}$/i.test(color) ? color : '#ffffff';
    $(textId).value = color;
  }

  function updateFormFromInputs() {
    const f = state.project.form;
    f.title = $('formTitle').value;
    f.width = clamp($('formWidth').value, 240, 2400, 800);
    f.height = clamp($('formHeight').value, 180, 1600, 500);
    f.bg = $('formBgText').value || $('formBg').value;
    f.resizable = $('formResizable').checked;
    markDirty(); render();
  }

  function clamp(value, min, max, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  }

  function updateWidgetFromInputs() {
    const w = selectedWidget();
    if (!w) return;
    w.name = $('widgetName').value.trim() || w.type;
    w.text = $('widgetText').value;
    w.values = $('widgetValues').value;
    w.x = clamp($('widgetX').value, 0, 10000, 0);
    w.y = clamp($('widgetY').value, 0, 10000, 0);
    w.w = clamp($('widgetW').value, 24, 2400, 120);
    w.h = clamp($('widgetH').value, 20, 1600, 32);
    w.fontSize = clamp($('widgetFontSize').value, 6, 72, 10);
    w.bold = $('widgetBold').value === 'true';
    w.fg = $('widgetFgText').value || $('widgetFg').value;
    w.bg = $('widgetBgText').value || $('widgetBg').value;
    w.command = $('widgetCommand').value.trim();
    w.placeholder = $('widgetPlaceholder').value;
    markDirty(); render();
  }

  function deleteSelected() {
    if (!state.selectedId) return;
    state.project.widgets = state.project.widgets.filter(w => w.id !== state.selectedId);
    state.selectedId = null;
    markDirty(); render();
  }

  function switchInspector(tab) {
    state.activeInspector = tab;
    document.querySelectorAll('.inspector-tab').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tab));
    $('propertiesPanel').classList.toggle('hidden', tab !== 'properties');
    $('eventsPanel').classList.toggle('hidden', tab !== 'events');
    $('treePanel').classList.toggle('hidden', tab !== 'tree');
    if (tab === 'events') {
      const w = selectedWidget();
      $('eventCommand').value = w?.command || '';
      $('eventCommand').disabled = !w || w.type !== 'button';
    }
  }

  function setupDropAndDrag() {
    document.querySelectorAll('.widget-item').forEach(item => {
      item.addEventListener('dragstart', event => {
        event.dataTransfer.setData('application/x-tkinter-widget', item.dataset.widget);
        event.dataTransfer.effectAllowed = 'copy';
      });
      item.addEventListener('click', () => {
        const form = state.project.form;
        addWidget(item.dataset.widget, Math.max(10, Math.round((form.width - 180) / 2)), Math.max(10, Math.round((form.height - 40) / 2)));
      });
    });
    $('formContent').addEventListener('dragover', event => {
      event.preventDefault(); event.dataTransfer.dropEffect = 'copy';
      $('formCanvas').classList.add('drop-target');
    });
    $('formContent').addEventListener('dragleave', event => {
      if (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget)) $('formCanvas').classList.remove('drop-target');
    });
    $('formContent').addEventListener('drop', event => {
      event.preventDefault(); $('formCanvas').classList.remove('drop-target');
      const type = event.dataTransfer.getData('application/x-tkinter-widget');
      if (!widgetDefaults[type]) return;
      const rect = $('formContent').getBoundingClientRect();
      const x = (event.clientX - rect.left) / state.zoom;
      const y = (event.clientY - rect.top) / state.zoom;
      addWidget(type, x, y);
    });
    $('formContent').addEventListener('pointerdown', event => {
      if (event.target === $('formContent')) { state.selectedId = null; render(); }
    });
  }

  function bindInputs() {
    ['formTitle','formWidth','formHeight','formBgText'].forEach(id => $(id).addEventListener('change', updateFormFromInputs));
    $('formBg').addEventListener('input', () => { $('formBgText').value = $('formBg').value; updateFormFromInputs(); });
    $('formBgText').addEventListener('change', () => { if (/^#[0-9a-f]{6}$/i.test($('formBgText').value)) $('formBg').value = $('formBgText').value; updateFormFromInputs(); });
    $('formResizable').addEventListener('change', updateFormFromInputs);
    ['widgetName','widgetText','widgetValues','widgetX','widgetY','widgetW','widgetH','widgetFontSize','widgetBold','widgetCommand','widgetPlaceholder','widgetFgText','widgetBgText'].forEach(id => {
      $(id).addEventListener('change', updateWidgetFromInputs);
    });
    $('widgetFg').addEventListener('input', () => { $('widgetFgText').value = $('widgetFg').value; updateWidgetFromInputs(); });
    $('widgetBg').addEventListener('input', () => { $('widgetBgText').value = $('widgetBg').value; updateWidgetFromInputs(); });
    $('eventCommand').addEventListener('change', () => {
      const w = selectedWidget(); if (!w || w.type !== 'button') return;
      w.command = $('eventCommand').value.trim(); markDirty(); updatePropertyPanel();
    });
    $('deleteWidget').addEventListener('click', deleteSelected);
    document.querySelectorAll('.inspector-tab').forEach(btn => btn.addEventListener('click', () => switchInspector(btn.dataset.tab)));
    $('zoomIn').addEventListener('click', () => setZoom(state.zoom + 0.1));
    $('zoomOut').addEventListener('click', () => setZoom(state.zoom - 0.1));
    $('zoomReset').addEventListener('click', () => setZoom(1));
    $('addFormTab').addEventListener('click', () => toast('Multiple form tabs are planned for a future release.', 'info'));
    $('newProject').addEventListener('click', () => {
      if (state.dirty && !confirm('Discard unsaved changes and create a new project?')) return;
      vscode.postMessage({ type: 'newProject' });
    });
    $('openProject').addEventListener('click', () => vscode.postMessage({ type: 'openProject' }));
    $('saveProject').addEventListener('click', () => vscode.postMessage({ type: 'saveProject', project: state.project, filePath: state.filePath }));
    $('saveAs').addEventListener('click', () => vscode.postMessage({ type: 'saveProjectAs', project: state.project, filePath: state.filePath }));
    $('exportPython').addEventListener('click', () => vscode.postMessage({ type: 'exportPython', project: state.project }));
    $('widgetSearch').addEventListener('input', () => {
      const q = $('widgetSearch').value.toLowerCase();
      document.querySelectorAll('.widget-item').forEach(item => item.classList.toggle('hidden', !item.textContent.toLowerCase().includes(q)));
      document.querySelectorAll('.group-title').forEach(title => {
        let next = title.nextElementSibling; let visible = false;
        while (next && !next.classList.contains('group-title')) { if (!next.classList.contains('hidden')) visible = true; next = next.nextElementSibling; }
        title.classList.toggle('hidden', !visible && q.length > 0);
      });
    });
    document.addEventListener('keydown', event => {
      if ((event.key === 'Delete' || event.key === 'Backspace') && state.selectedId && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) deleteSelected();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); vscode.postMessage({ type: 'saveProject', project: state.project, filePath: state.filePath }); }
    });
  }

  function setZoom(value) {
    state.zoom = Math.max(0.5, Math.min(1.5, Math.round(value * 10) / 10));
    render();
  }

  window.addEventListener('message', event => {
    const message = event.data;
    if (message.type === 'projectLoaded') {
      state.project = message.project || emptyProject();
      state.filePath = message.filePath || null;
      state.selectedId = null; state.dirty = false;
      $('formTitle').value = state.project.form.title || 'My Tkinter App';
      $('formWidth').value = state.project.form.width || 800;
      $('formHeight').value = state.project.form.height || 500;
      setColor('formBg', 'formBgText', state.project.form.bg || '#f5f6f8');
      $('formResizable').checked = state.project.form.resizable !== false;
      $('statusText').textContent = state.filePath ? 'Project opened' : 'New project';
      render();
    } else if (message.type === 'projectSaved') {
      state.filePath = message.filePath; state.dirty = false;
      $('statusText').textContent = 'All changes saved';
      toast('Project saved');
    }
  });

  setupDropAndDrag();
  bindInputs();
  switchInspector('properties');
  render();
  vscode.postMessage({ type: 'ready' });
})();
