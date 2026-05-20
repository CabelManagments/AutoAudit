export interface Vulnerability {
    line: number;
    column: number;
    endLine: number;
    endColumn: number;
    severity: 'critical' | 'high' | 'medium' | 'low';
    ruleId: string;
    message: string;
    suggestion: string;
    cweId?: string;
}

export interface AnalysisResult {
    success: boolean;
    vulnerabilities: Vulnerability[];
    error?: string;
    modelUsed?: string;
    latencyMs?: number;
}

export interface Rule {
    id: string;
    name: string;
    cwe: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    promptTemplate: string;
}

export interface Config {
    apiKey: string;
    model: string;
    maxTokens: number;
    temperature: number;
}
