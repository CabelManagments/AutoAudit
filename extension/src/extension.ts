import * as vscode from 'vscode';
import { CodeAnalyzer } from './analyzer';
import { AutoAuditCodeActionProvider } from './codeactions';
import { Vulnerability } from './types';

let analyzer: CodeAnalyzer | null = null;
let statusBarItem: vscode.StatusBarItem;
let diagnosticCollection: vscode.DiagnosticCollection;
let codeActionProvider: AutoAuditCodeActionProvider;
let debounceTimer: NodeJS.Timeout | null = null;

// Настройки по умолчанию
const DEFAULT_RUN_ON_SAVE = true;
const DEFAULT_DEBOUNCE_MS = 500;

export function activate(context: vscode.ExtensionContext) {
    console.log('AutoAudit extension is now active!');

    // Статус бар
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.text = "$(shield) AutoAudit";
    statusBarItem.tooltip = "AutoAudit: AI Security Analyzer";
    statusBarItem.command = "autoaudit.analyze";
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);

    // Диагностика
    diagnosticCollection = vscode.languages.createDiagnosticCollection('autoaudit');
    context.subscriptions.push(diagnosticCollection);

    // CodeActionProvider
    codeActionProvider = new AutoAuditCodeActionProvider();
    context.subscriptions.push(
        vscode.languages.registerCodeActionsProvider(
            { scheme: 'file' },
            codeActionProvider,
            { providedCodeActionKinds: AutoAuditCodeActionProvider.providedCodeActionKinds }
        )
    );

    // Загрузка API ключа
    const apiKey = context.globalState.get<string>('autoaudit.apiKey') || 
                   vscode.workspace.getConfiguration('autoaudit').get('apiKey', '');
    const modelName = vscode.workspace.getConfiguration('autoaudit').get('model', 'gemini-2.0-flash-exp');

    if (apiKey) {
        analyzer = new CodeAnalyzer(apiKey, modelName);
        updateStatusBar(true);
    } else {
        updateStatusBar(false);
        vscode.window.showWarningMessage('AutoAudit: Please configure your Gemini API key');
    }

    // Команда: анализ всего файла
    const analyzeCommand = vscode.commands.registerCommand('autoaudit.analyze', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor');
            return;
        }
        await analyzeDocument(editor.document, true);
    });
    context.subscriptions.push(analyzeCommand);

    // Команда: анализ выделенного кода
    const analyzeSelectionCommand = vscode.commands.registerCommand('autoaudit.analyzeSelection', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor');
            return;
        }
        const selection = editor.selection;
        if (selection.isEmpty) {
            vscode.window.showErrorMessage('No code selected');
            return;
        }
        const code = editor.document.getText(selection);
        await analyzeCode(editor.document, code, true);
    });
    context.subscriptions.push(analyzeSelectionCommand);

    // Команда: настройка API ключа
    const configCommand = vscode.commands.registerCommand('autoaudit.configureApiKey', async () => {
        const apiKeyInput = await vscode.window.showInputBox({
            prompt: 'Enter your Google Gemini API Key',
            placeHolder: 'AIzaSy...',
            password: true,
            ignoreFocusOut: true
        });

        if (apiKeyInput && apiKeyInput.trim().length > 0) {
            await context.globalState.update('autoaudit.apiKey', apiKeyInput);
            const modelName = vscode.workspace.getConfiguration('autoaudit').get('model', 'gemini-2.0-flash-exp');
            analyzer = new CodeAnalyzer(apiKeyInput, modelName);
            updateStatusBar(true);
            vscode.window.showInformationMessage('AutoAudit: API key configured successfully!');
        }
    });
    context.subscriptions.push(configCommand);

    // runOnSave
    const runOnSave = vscode.workspace.getConfiguration('autoaudit').get('runOnSave', DEFAULT_RUN_ON_SAVE);
    if (runOnSave) {
        vscode.workspace.onDidSaveTextDocument(async (document) => {
            if (isSupportedLanguage(document.languageId)) {
                if (debounceTimer) clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    analyzeDocument(document, false);
                }, DEFAULT_DEBOUNCE_MS);
            }
        });
    }

    // Очистка диагностики при закрытии файла
    vscode.workspace.onDidCloseTextDocument((doc) => {
        diagnosticCollection.delete(doc.uri);
        codeActionProvider.clearVulnerabilities(doc.uri.toString());
    });
}

function isSupportedLanguage(languageId: string): boolean {
    const supported = ['javascript', 'typescript', 'python', 'java', 'csharp', 'cpp', 'rust', 'go', 'php'];
    return supported.includes(languageId);
}

async function analyzeDocument(document: vscode.TextDocument, forceRefresh: boolean) {
    if (!analyzer) {
        vscode.window.showErrorMessage('API key not configured');
        return;
    }
    
    const code = document.getText();
    const language = document.languageId;
    await analyzeCode(document, code, forceRefresh);
}

async function analyzeCode(document: vscode.TextDocument, code: string, forceRefresh: boolean) {
    if (!analyzer) return;

    statusBarItem.text = "$(sync~spin) AutoAudit: Analyzing...";
    
    try {
        const result = await analyzer.analyze(code, document.languageId, forceRefresh);
        
        if (!result.success) {
            vscode.window.showErrorMessage(`Analysis failed: ${result.error}`);
            return;
        }

        // Обновляем диагностику
        const diagnostics: vscode.Diagnostic[] = [];
        
        for (const vuln of result.vulnerabilities) {
            const range = new vscode.Range(
                vuln.line - 1, vuln.column - 1,
                vuln.endLine - 1, vuln.endColumn - 1
            );
            
            const severity = getSeverity(vuln.severity);
            const diagnostic = new vscode.Diagnostic(range, vuln.message, severity);
            diagnostic.code = vuln.ruleId;
            diagnostic.source = 'autoaudit';
            diagnostic.tags = [vscode.DiagnosticTag.Unnecessary];
            diagnostics.push(diagnostic);
        }
        
        diagnosticCollection.set(document.uri, diagnostics);
        codeActionProvider.updateVulnerabilities(document.uri.toString(), result.vulnerabilities);
        
        // Статус бар
        if (result.vulnerabilities.length === 0) {
            statusBarItem.text = `$(check) AutoAudit: Clean (${result.latencyMs}ms)`;
        } else {
            statusBarItem.text = `$(warning) AutoAudit: ${result.vulnerabilities.length} issues`;
        }
        
        setTimeout(() => {
            if (statusBarItem.text !== "$(sync~spin) AutoAudit: Analyzing...") {
                statusBarItem.text = "$(shield) AutoAudit";
            }
        }, 3000);
        
    } catch (error: any) {
        vscode.window.showErrorMessage(`Analysis error: ${error.message}`);
        statusBarItem.text = "$(shield) AutoAudit";
    }
}

function getSeverity(severity: string): vscode.DiagnosticSeverity {
    switch (severity) {
        case 'critical': return vscode.DiagnosticSeverity.Error;
        case 'high': return vscode.DiagnosticSeverity.Error;
        case 'medium': return vscode.DiagnosticSeverity.Warning;
        case 'low': return vscode.DiagnosticSeverity.Information;
        default: return vscode.DiagnosticSeverity.Warning;
    }
}

function updateStatusBar(isConfigured: boolean) {
    if (isConfigured) {
        statusBarItem.text = "$(shield) AutoAudit";
        statusBarItem.tooltip = "AutoAudit: Ready (Gemini Flash)";
    } else {
        statusBarItem.text = "$(alert) AutoAudit: No API Key";
        statusBarItem.tooltip = "Click to configure Gemini API key";
    }
}

export function deactivate() {
    if (diagnosticCollection) {
        diagnosticCollection.clear();
        diagnosticCollection.dispose();
    }
    if (statusBarItem) {
        statusBarItem.dispose();
    }
    if (debounceTimer) {
        clearTimeout(debounceTimer);
    }
}
