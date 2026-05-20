import * as vscode from 'vscode';
import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import { AnalysisResult, Vulnerability, Config, Rule } from './types';
import { RULES } from './rules';

// Кэш результатов анализа (хеш файла → результат)
const analysisCache = new Map<string, { hash: string, result: AnalysisResult, timestamp: number }>();
const CACHE_TTL = 60000; // 60 секунд

export class CodeAnalyzer {
    private genAI: GoogleGenerativeAI | null = null;
    private model: GenerativeModel | null = null;
    private config: Config;

    constructor(apiKey: string, modelName: string) {
        this.config = {
            apiKey: apiKey,
            model: modelName,
            maxTokens: vscode.workspace.getConfiguration('autoaudit').get('maxTokens', 8192),
            temperature: vscode.workspace.getConfiguration('autoaudit').get('temperature', 0.3)
        };
        
        if (apiKey && apiKey.trim().length > 0) {
            this.genAI = new GoogleGenerativeAI(apiKey);
            this.model = this.genAI.getGenerativeModel({ 
                model: modelName,
                generationConfig: {
                    maxOutputTokens: this.config.maxTokens,
                    temperature: this.config.temperature
                }
            });
        }
    }

    // Вычисляем хеш кода для кэширования
    private getCodeHash(code: string): string {
        let hash = 0;
        for (let i = 0; i < code.length; i++) {
            const char = code.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString(36);
    }

    async analyze(code: string, language: string, forceRefresh: boolean = false): Promise<AnalysisResult> {
        const startTime = Date.now();
        const codeHash = this.getCodeHash(code);

        // Проверяем кэш
        if (!forceRefresh && analysisCache.has(codeHash)) {
            const cached = analysisCache.get(codeHash)!;
            if (Date.now() - cached.timestamp < CACHE_TTL) {
                console.log(`Cache hit for code hash ${codeHash}`);
                return cached.result;
            } else {
                analysisCache.delete(codeHash);
            }
        }

        if (!this.model) {
            return {
                success: false,
                vulnerabilities: [],
                error: 'API key not configured. Run "AutoAudit: Configure API Key" first.'
            };
        }

        try {
            // Строим единый промпт для всех 5 правил
            const rulesDescription = RULES.map(rule => 
                `${rule.id}: ${rule.name} (${rule.cwe}, severity: ${rule.severity})`
            ).join('\n');

            // Получаем краткое описание правил
            const rulesDetail = RULES.map(rule => rule.promptTemplate.split('\n')[0]).join('\n');

            const systemPrompt = `You are a security expert analyzing code for vulnerabilities.
Language: ${language}

Rules to check:
${rulesDescription}

${rulesDetail}

Return ONLY valid JSON array. No explanation before or after.
Each item in array must have:
{
  "ruleId": string (one of: ${RULES.map(r => r.id).join(', ')}),
  "line": number (1-indexed, or 0 if uncertain),
  "column": number (1-indexed, default 1),
  "endLine": number (default same as line),
  "endColumn": number (default 100),
  "message": string (short description),
  "suggestion": string (code fix suggestion)
}

If no vulnerabilities found, return empty array [].

Code to analyze:
\`\`\`${language}
${code}
\`\`\`
`;

            const result = await this.model.generateContent(systemPrompt);
            const response = await result.response;
            let text = response.text();
            
            // Очищаем ответ от markdown и пояснений
            text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '');
            const jsonMatch = text.match(/\[[\s\S]*\]/);
            
            let vulnerabilities: Vulnerability[] = [];
            
            if (jsonMatch) {
                try {
                    const parsed = JSON.parse(jsonMatch[0]);
                    if (Array.isArray(parsed)) {
                        vulnerabilities = parsed.map(item => {
                            const rule = RULES.find(r => r.id === item.ruleId);
                            return {
                                line: Math.max(1, item.line || 1),
                                column: Math.max(1, item.column || 1),
                                endLine: item.endLine || item.line || 1,
                                endColumn: item.endColumn || 100,
                                severity: rule?.severity || 'medium',
                                ruleId: item.ruleId,
                                message: item.message || `Potential ${item.ruleId} vulnerability detected`,
                                suggestion: item.suggestion || 'Review this code for security issues',
                                cweId: rule?.cwe
                            };
                        });
                    }
                } catch (e) {
                    console.error('JSON parse error:', e);
                }
            }

            const analysisResult: AnalysisResult = {
                success: true,
                vulnerabilities,
                modelUsed: this.config.model,
                latencyMs: Date.now() - startTime
            };

            // Сохраняем в кэш
            analysisCache.set(codeHash, {
                hash: codeHash,
                result: analysisResult,
                timestamp: Date.now()
            });

            return analysisResult;
        } catch (error: any) {
            return {
                success: false,
                vulnerabilities: [],
                error: error.message || 'Analysis failed'
            };
        }
    }

    // Очистка кэша (при изменении настроек)
    clearCache() {
        analysisCache.clear();
    }

    updateApiKey(apiKey: string) {
        if (apiKey && apiKey.trim().length > 0) {
            this.genAI = new GoogleGenerativeAI(apiKey);
            this.model = this.genAI.getGenerativeModel({ 
                model: this.config.model,
                generationConfig: {
                    maxOutputTokens: this.config.maxTokens,
                    temperature: this.config.temperature
                }
            });
            this.clearCache();
        } else {
            this.genAI = null;
            this.model = null;
        }
    }
}
