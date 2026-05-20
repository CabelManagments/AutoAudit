import { Rule } from './types';

export const RULES: Rule[] = [
    {
        id: "sql-injection",
        name: "SQL Injection",
        cwe: "CWE-89",
        severity: "critical",
        promptTemplate: `Analyze this code for SQL Injection vulnerabilities.

Look for:
- String concatenation in SQL queries
- User input directly in queries
- Missing parameterized queries/prepared statements
- Dynamic table/column names from user input

Code to analyze:
{code}`
    },
    {
        id: "xss",
        name: "Cross-Site Scripting",
        cwe: "CWE-79",
        severity: "high",
        promptTemplate: `Analyze this code for XSS vulnerabilities.

Look for:
- Unsafe innerHTML/innerText usage (JavaScript)
- Missing HTML escaping
- User input rendered directly in templates
- DOM manipulation with unsanitized data

Code to analyze:
{code}`
    },
    {
        id: "path-traversal",
        name: "Path Traversal",
        cwe: "CWE-22",
        severity: "high",
        promptTemplate: `Analyze this code for Path Traversal vulnerabilities.

Look for:
- File operations with user-controlled paths
- Missing path sanitization (../, ..\\)
- Directory listing vulnerabilities
- Symlink following issues

Code to analyze:
{code}`
    },
    {
        id: "command-injection",
        name: "Command Injection",
        cwe: "CWE-78",
        severity: "critical",
        promptTemplate: `Analyze this code for Command Injection vulnerabilities.

Look for:
- Shell execution with user input
- Missing input validation on system calls
- Dangerous functions (exec, system, eval, popen)
- Unescaped arguments in shell commands

Code to analyze:
{code}`
    },
    {
        id: "insecure-deserialization",
        name: "Insecure Deserialization",
        cwe: "CWE-502",
        severity: "high",
        promptTemplate: `Analyze this code for Insecure Deserialization vulnerabilities.

Look for:
- Deserialization of untrusted data
- Uses of pickle (Python), unserialize (PHP), readObject (Java)
- Missing type validation
- Gadget chains possibilities

Code to analyze:
{code}`
    }
];
