const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let currentPanel;

function activate(context) {
  const openCommand = vscode.commands.registerCommand('tkinterStudio.openDesigner', () => {
    if (currentPanel) {
      currentPanel.reveal(vscode.ViewColumn.Active);
      return;
    }

    currentPanel = vscode.window.createWebviewPanel(
      'tkinterStudioDesigner',
      'Tkinter Studio',
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')]
      }
    );

    currentPanel.iconPath = {
      light: vscode.Uri.joinPath(context.extensionUri, 'media', 'icon.svg'),
      dark: vscode.Uri.joinPath(context.extensionUri, 'media', 'icon.svg')
    };

    currentPanel.webview.html = getWebviewHtml(currentPanel.webview, context.extensionUri);

    currentPanel._tkProject = createEmptyProject();
    currentPanel._tkFilePath = null;
    currentPanel.webview.onDidReceiveMessage(async (message) => {
      try {
        switch (message.type) {
          case 'ready':
            currentPanel.webview.postMessage({ type: 'projectLoaded', project: currentPanel._tkProject, filePath: currentPanel._tkFilePath });
            break;
          case 'newProject':
            currentPanel.title = 'Tkinter Studio — Untitled';
            currentPanel._tkProject = createEmptyProject();
            currentPanel._tkFilePath = null;
            currentPanel.webview.postMessage({ type: 'projectLoaded', project: currentPanel._tkProject, filePath: null });
            break;
          case 'openProject':
            await openProject(currentPanel);
            break;
          case 'saveProject':
            currentPanel._tkFilePath = await saveProject(currentPanel, message.project, message.filePath, false) || currentPanel._tkFilePath;
            currentPanel._tkProject = message.project;
            break;
          case 'saveProjectAs':
            currentPanel._tkFilePath = await saveProject(currentPanel, message.project, message.filePath, true) || currentPanel._tkFilePath;
            currentPanel._tkProject = message.project;
            break;
          case 'exportPython':
            await exportPython(currentPanel, message.project);
            break;
          case 'showMessage':
            if (message.level === 'error') await vscode.window.showErrorMessage(String(message.text || 'Unknown error'));
            else if (message.level === 'warning') await vscode.window.showWarningMessage(String(message.text || ''));
            else await vscode.window.showInformationMessage(String(message.text || ''));
            break;
        }
      } catch (error) {
        vscode.window.showErrorMessage(`Tkinter Studio: ${error.message}`);
      }
    });

    currentPanel.onDidDispose(() => { currentPanel = undefined; }, null, context.subscriptions);
  });

  context.subscriptions.push(openCommand);
}

function createEmptyProject() {
  return {
    format: 'tkinter-studio',
    version: 1,
    form: { title: 'My Tkinter App', width: 800, height: 500, bg: '#f5f6f8', resizable: true },
    widgets: []
  };
}

async function openProject(panel) {
  const chosen = await vscode.window.showOpenDialog({
    canSelectMany: false,
    openLabel: 'Open Tkinter Studio Project',
    filters: { 'Tkinter Studio Project': ['tkstudio.json', 'json'] }
  });
  if (!chosen || !chosen[0]) return;

  const raw = await fs.promises.readFile(chosen[0].fsPath, 'utf8');
  const project = JSON.parse(raw);
  validateProject(project);
  panel.title = `Tkinter Studio — ${path.basename(chosen[0].fsPath)}`;
  panel._tkProject = project;
  panel._tkFilePath = chosen[0].fsPath;
  panel.webview.postMessage({ type: 'projectLoaded', project, filePath: chosen[0].fsPath });
}

async function saveProject(panel, project, currentPath, forceSaveAs) {
  validateProject(project);
  let targetPath = currentPath;
  if (forceSaveAs || !targetPath) {
    const chosen = await vscode.window.showSaveDialog({
      saveLabel: 'Save Project',
      defaultUri: vscode.Uri.file(path.join(vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || '', 'my-tkinter-app.tkstudio.json')),
      filters: { 'Tkinter Studio Project': ['tkstudio.json', 'json'] }
    });
    if (!chosen) return;
    targetPath = chosen.fsPath;
  }

  await fs.promises.writeFile(targetPath, JSON.stringify(project, null, 2), 'utf8');
  panel.title = `Tkinter Studio — ${path.basename(targetPath)}`;
  panel.webview.postMessage({ type: 'projectSaved', filePath: targetPath });
  vscode.window.setStatusBarMessage(`Tkinter Studio: Saved ${path.basename(targetPath)}`, 3000);
  return targetPath;
}

async function exportPython(panel, project) {
  validateProject(project);
  const chosen = await vscode.window.showSaveDialog({
    saveLabel: 'Export Python File',
    defaultUri: vscode.Uri.file(path.join(vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || '', 'main.py')),
    filters: { 'Python file': ['py'] }
  });
  if (!chosen) return;
  await fs.promises.writeFile(chosen.fsPath, generatePython(project), 'utf8');
  const document = await vscode.workspace.openTextDocument(chosen.fsPath);
  await vscode.window.showTextDocument(document, vscode.ViewColumn.Beside);
  vscode.window.showInformationMessage(`Tkinter Studio: Exported ${path.basename(chosen.fsPath)}`);
}

function validateProject(project) {
  if (!project || typeof project !== 'object' || !project.form || !Array.isArray(project.widgets)) {
    throw new Error('This is not a valid Tkinter Studio project file.');
  }
  if (project.widgets.length > 500) throw new Error('The project contains too many widgets (maximum 500).');
}

function pyString(value) {
  return JSON.stringify(String(value ?? ''));
}

function safeIdentifier(value, fallback) {
  let s = String(value || '').replace(/[^a-zA-Z0-9_]/g, '_');
  if (!s || /^\d/.test(s)) s = `widget_${s}`;
  const pythonKeywords = new Set(['False','None','True','and','as','assert','async','await','break','class','continue','def','del','elif','else','except','finally','for','from','global','if','import','in','is','lambda','nonlocal','not','or','pass','raise','return','try','while','with','yield']);
  if (pythonKeywords.has(s)) s = `widget_${s}`;
  return s || fallback;
}

function generatePython(project) {
  const form = project.form || {};
  const widgets = project.widgets || [];
  const lines = [
    '# Generated by Tkinter Studio',
    '# You can edit this file like any normal Python program.',
    'import tkinter as tk',
    'from tkinter import ttk',
    '',
    'root = tk.Tk()',
    `root.title(${pyString(form.title || 'My Tkinter App')})`,
    `root.geometry(${pyString(`${Math.max(240, Number(form.width) || 800)}x${Math.max(180, Number(form.height) || 500)}`)})`,
    `root.configure(bg=${pyString(form.bg || '#f5f6f8')})`,
    `root.resizable(${form.resizable ? 'True' : 'False'}, ${form.resizable ? 'True' : 'False'})`,
    ''
  ];

  const used = new Set(['root']);
  const names = new Map();
  for (const widget of widgets) {
    let base = safeIdentifier(widget.name, widget.type || 'widget');
    let name = base;
    let n = 2;
    while (used.has(name)) name = `${base}_${n++}`;
    used.add(name);
    names.set(widget.id, name);
  }

  // Generate placeholder callbacks before widgets are constructed, so command= references work.
  const commands = [...new Set(widgets
    .filter(w => w.type === 'button' && w.command)
    .map(w => safeIdentifier(w.command, 'on_click')))];
  if (commands.length) {
    lines.push('# Button event handlers');
    for (const command of commands) {
      lines.push(`def ${command}():`, `    print(${pyString(`${command} called — add your code here.`)})`, '');
    }
  }

  const classMap = {
    label: 'tk.Label', button: 'tk.Button', entry: 'tk.Entry', text: 'tk.Text',
    checkbutton: 'tk.Checkbutton', radiobutton: 'tk.Radiobutton', listbox: 'tk.Listbox',
    combobox: 'ttk.Combobox', spinbox: 'tk.Spinbox', scale: 'tk.Scale',
    progressbar: 'ttk.Progressbar', frame: 'tk.Frame', labelframe: 'tk.LabelFrame', canvas: 'tk.Canvas'
  };
  const variableLines = [];
  const createLines = [];
  const placeLines = [];

  for (const widget of widgets) {
    const name = names.get(widget.id);
    const cls = classMap[widget.type] || 'tk.Label';
    const opts = [];
    if (['label', 'button', 'checkbutton', 'radiobutton', 'labelframe'].includes(widget.type)) opts.push(`text=${pyString(widget.text || '')}`);
    if (widget.type === 'text') opts.push(`width=${Math.max(8, Math.round((Number(widget.w) || 180) / 8))}`, `height=${Math.max(2, Math.round((Number(widget.h) || 90) / 18))}`);
    if (widget.type === 'combobox') opts.push(`values=${JSON.stringify(parseValues(widget.values))}`, `state='readonly'`);
    if (widget.type === 'listbox') opts.push(`height=${Math.max(2, Math.round((Number(widget.h) || 100) / 18))}`);
    if (widget.type === 'spinbox') opts.push(`from_=${Number(widget.from ?? 0)}`, `to=${Number(widget.to ?? 100)}`);
    if (widget.type === 'scale') opts.push(`from_=${Number(widget.from ?? 0)}`, `to=${Number(widget.to ?? 100)}`, `orient='horizontal'`);
    if (widget.type === 'progressbar') opts.push(`maximum=${Number(widget.maximum ?? 100)}`);
    if (widget.type === 'canvas') opts.push('highlightthickness=0');
    if (widget.font && ['label', 'button', 'entry', 'text', 'checkbutton', 'radiobutton'].includes(widget.type)) {
      opts.push(`font=('Arial', ${Math.max(6, Number(widget.fontSize) || 10)}, ${pyString(widget.bold ? 'bold' : 'normal')})`);
    }
    if (widget.fg && ['label', 'button', 'entry', 'text', 'checkbutton', 'radiobutton'].includes(widget.type)) opts.push(`fg=${pyString(widget.fg)}`);
    if (widget.bg && ['label', 'button', 'frame', 'labelframe', 'canvas', 'text'].includes(widget.type)) opts.push(`bg=${pyString(widget.bg)}`);
    if (widget.type === 'button' && widget.command) opts.push(`command=${safeIdentifier(widget.command, 'on_click')}`);
    if (widget.type === 'checkbutton') {
      const variable = `${name}_var`;
      variableLines.push(`${variable} = tk.BooleanVar(value=False)`);
      opts.push(`variable=${variable}`);
    }
    if (widget.type === 'radiobutton') {
      const variable = `${name}_var`;
      variableLines.push(`${variable} = tk.StringVar(value='')`);
      opts.push(`variable=${variable}`, `value=${pyString(widget.value || widget.text || 'Option')}`);
    }
    createLines.push(`${name} = ${cls}(root${opts.length ? ', ' + opts.join(', ') : ''})`);
    if (widget.type === 'text' && widget.text) createLines.push(`${name}.insert('1.0', ${pyString(widget.text)})`);
    if (widget.type === 'listbox') {
      for (const value of parseValues(widget.values)) createLines.push(`${name}.insert(tk.END, ${pyString(value)})`);
    }
    if (widget.type === 'combobox' && parseValues(widget.values).length) createLines.push(`${name}.current(0)`);
    if (widget.type === 'entry' && widget.placeholder) createLines.push(`# Designer hint only (Tkinter Entry has no built-in placeholder): ${String(widget.placeholder).replace(/[\r\n]/g, ' ')}`);
    placeLines.push(`${name}.place(x=${Math.round(Number(widget.x) || 0)}, y=${Math.round(Number(widget.y) || 0)}, width=${Math.max(24, Math.round(Number(widget.w) || 120))}, height=${Math.max(20, Math.round(Number(widget.h) || 32))})`);
  }

  if (variableLines.length) lines.push('# Widget variables', ...variableLines, '');
  if (createLines.length) lines.push('# Create widgets', ...createLines, '');
  if (placeLines.length) lines.push('# Position widgets', ...placeLines, '');
  lines.push('root.mainloop()', '');
  return lines.join('\n');
}

function parseValues(value) {
  return String(value || '').split(',').map(v => v.trim()).filter(Boolean);
}

function getWebviewHtml(webview, extensionUri) {
  const nonce = crypto.randomBytes(16).toString('hex');
  const cssUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', 'designer.css'));
  const jsUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', 'designer.js'));
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src ${webview.cspSource} data:;">
  <link href="${cssUri}" rel="stylesheet">
  <title>Tkinter Studio</title>
</head>
<body>
  <div class="app">
    <header class="topbar">
      <div class="brand"><span class="brand-mark">T</span><span>Tkinter <b>Studio</b></span><span class="version">0.1</span></div>
      <div class="toolbar">
        <button id="newProject" class="tool-button">New</button>
        <button id="openProject" class="tool-button">Open</button>
        <button id="saveProject" class="tool-button">Save</button>
        <button id="saveAs" class="tool-button">Save As</button>
        <span class="toolbar-divider"></span>
        <button id="exportPython" class="primary-button">Export to Python <span>↗</span></button>
      </div>
    </header>
    <main class="workspace">
      <aside class="toolbox panel">
        <div class="panel-heading"><span>WIDGETS</span><small>DRAG TO CANVAS</small></div>
        <div class="tool-search"><span>⌕</span><input id="widgetSearch" placeholder="Search widgets..." aria-label="Search widgets"></div>
        <div class="widget-groups" id="widgetGroups">
          <div class="group-title">BASIC</div>
          <button class="widget-item" draggable="true" data-widget="label"><span class="widget-icon">T</span>Label</button>
          <button class="widget-item" draggable="true" data-widget="button"><span class="widget-icon">▣</span>Button</button>
          <button class="widget-item" draggable="true" data-widget="entry"><span class="widget-icon">▤</span>Entry</button>
          <button class="widget-item" draggable="true" data-widget="text"><span class="widget-icon">▧</span>Text</button>
          <button class="widget-item" draggable="true" data-widget="checkbutton"><span class="widget-icon">☑</span>Checkbutton</button>
          <button class="widget-item" draggable="true" data-widget="radiobutton"><span class="widget-icon">◉</span>Radiobutton</button>
          <div class="group-title">INPUTS</div>
          <button class="widget-item" draggable="true" data-widget="combobox"><span class="widget-icon">▾</span>Combobox</button>
          <button class="widget-item" draggable="true" data-widget="listbox"><span class="widget-icon">☷</span>Listbox</button>
          <button class="widget-item" draggable="true" data-widget="spinbox"><span class="widget-icon">↕</span>Spinbox</button>
          <button class="widget-item" draggable="true" data-widget="scale"><span class="widget-icon">━</span>Scale</button>
          <div class="group-title">CONTAINERS & DISPLAY</div>
          <button class="widget-item" draggable="true" data-widget="frame"><span class="widget-icon">▱</span>Frame</button>
          <button class="widget-item" draggable="true" data-widget="labelframe"><span class="widget-icon">▣</span>LabelFrame</button>
          <button class="widget-item" draggable="true" data-widget="canvas"><span class="widget-icon">▦</span>Canvas</button>
          <button class="widget-item" draggable="true" data-widget="progressbar"><span class="widget-icon">▰</span>Progressbar</button>
        </div>
        <div class="tip"><span>✦</span><div><b>Quick tip</b><p>Drag a widget onto the form. Select it to edit its properties.</p></div></div>
      </aside>

      <section class="center-area">
        <div class="document-tabs"><div class="tab active"><span class="tab-dot"></span>Form1 <span class="tab-close">×</span></div><button id="addFormTab" class="add-tab" title="Add another form">+</button><div class="canvas-tools"><span id="canvasSize">800 × 500</span><button id="zoomOut" title="Zoom out">−</button><span id="zoomValue">100%</span><button id="zoomIn" title="Zoom in">+</button><button id="zoomReset" title="Reset zoom">⌗</button></div></div>
        <div class="design-stage" id="designStage">
          <div class="form-window" id="formCanvas" tabindex="0" aria-label="Form design canvas">
            <div class="form-titlebar"><span class="window-indicator"></span><span id="formTitlePreview">My Tkinter App</span><div class="window-controls"><i></i><i></i><i></i></div></div>
            <div class="form-content" id="formContent"></div>
          </div>
          <div class="empty-hint" id="emptyHint"><div class="empty-icon">＋</div><b>Start designing your form</b><span>Drag widgets from the left panel and drop them here.</span></div>
        </div>
        <div class="statusbar"><span><i class="status-dot"></i><span id="statusText">Ready</span></span><span id="widgetCount">0 widgets</span></div>
      </section>

      <aside class="inspector panel">
        <div class="inspector-tabs"><button class="inspector-tab active" data-tab="properties">Properties</button><button class="inspector-tab" data-tab="events">Events</button><button class="inspector-tab" data-tab="tree">Widget Tree</button></div>
        <div class="inspector-content" id="propertiesPanel">
          <div class="inspector-title">FORM SETTINGS</div>
          <div class="property-row"><label for="formTitle">Window title</label><input id="formTitle" value="My Tkinter App"></div>
          <div class="property-grid"><div class="property-row"><label for="formWidth">Width</label><input id="formWidth" type="number" min="240" max="2400" value="800"></div><div class="property-row"><label for="formHeight">Height</label><input id="formHeight" type="number" min="180" max="1600" value="500"></div></div>
          <div class="property-row"><label for="formBg">Background color</label><div class="color-input"><input id="formBg" type="color" value="#f5f6f8"><input id="formBgText" value="#f5f6f8"></div></div>
          <label class="check-row"><input id="formResizable" type="checkbox" checked><span>Allow window resizing</span></label>
          <div class="inspector-separator"></div>
          <div id="widgetProperties" class="hidden">
            <div class="inspector-title">SELECTED WIDGET <button id="deleteWidget" class="danger-text">Delete</button></div>
            <div class="property-row"><label for="widgetName">Widget name</label><input id="widgetName" placeholder="my_widget"></div>
            <div class="property-row" id="textProperty"><label for="widgetText">Text</label><input id="widgetText"></div>
            <div class="property-row" id="valuesProperty"><label for="widgetValues">Values <small>comma separated</small></label><input id="widgetValues" placeholder="Option 1, Option 2"></div>
            <div class="property-grid"><div class="property-row"><label for="widgetX">X</label><input id="widgetX" type="number"></div><div class="property-row"><label for="widgetY">Y</label><input id="widgetY" type="number"></div></div>
            <div class="property-grid"><div class="property-row"><label for="widgetW">Width</label><input id="widgetW" type="number" min="24"></div><div class="property-row"><label for="widgetH">Height</label><input id="widgetH" type="number" min="20"></div></div>
            <div class="property-grid"><div class="property-row"><label for="widgetFontSize">Font size</label><input id="widgetFontSize" type="number" min="6" max="72"></div><div class="property-row"><label for="widgetBold">Bold</label><select id="widgetBold"><option value="false">No</option><option value="true">Yes</option></select></div></div>
            <div class="property-row"><label for="widgetFg">Text color</label><div class="color-input"><input id="widgetFg" type="color" value="#20242d"><input id="widgetFgText" value="#20242d"></div></div>
            <div class="property-row"><label for="widgetBg">Background</label><div class="color-input"><input id="widgetBg" type="color" value="#ffffff"><input id="widgetBgText" value="#ffffff"></div></div>
            <div class="property-row" id="commandProperty"><label for="widgetCommand">Command function</label><input id="widgetCommand" placeholder="on_button_click"></div>
            <div class="property-row" id="placeholderProperty"><label for="widgetPlaceholder">Placeholder note</label><input id="widgetPlaceholder" placeholder="Hint shown in designer"></div>
          </div>
          <div id="noSelection" class="selection-note"><div class="selection-icon">⌁</div><b>No widget selected</b><span>Select a widget on the form to edit its properties, or drag one from the toolbox.</span></div>
        </div>
        <div class="inspector-content hidden" id="eventsPanel">
          <div class="inspector-title">EVENT BINDINGS</div>
          <p class="panel-description">Set a Python function name for the selected button. The generated file includes a reminder to define that function.</p>
          <div class="property-row"><label for="eventCommand">Button command</label><input id="eventCommand" placeholder="on_button_click"></div>
          <div class="event-card"><span class="event-symbol">⚡</span><div><b>command</b><small>Runs when the button is clicked.</small></div></div>
          <p class="panel-description muted">More event types will be added in a future version.</p>
        </div>
        <div class="inspector-content hidden" id="treePanel">
          <div class="inspector-title">FORM HIERARCHY</div>
          <div class="tree-root"><span>▾</span><span class="tree-window-icon">▣</span><b id="treeFormName">My Tkinter App</b></div>
          <div id="widgetTree" class="widget-tree"><div class="tree-empty">No widgets yet</div></div>
        </div>
      </aside>
    </main>
    <div class="toast" id="toast" role="status"></div>
  </div>
  <script nonce="${nonce}" src="${jsUri}"></script>
</body>
</html>`;
}

function deactivate() { currentPanel = undefined; }
module.exports = { activate, deactivate, generatePython, getWebviewHtml };
