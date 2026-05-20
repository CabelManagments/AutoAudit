# 🔒 AutoAudit — AI Security Analyzer for VSCode

**Find and fix vulnerabilities before production.** Powered by Google Gemini Flash API.

[![VSCode Marketplace](https://img.shields.io/badge/VSCode-Marketplace-blue)](https://marketplace.visualstudio.com/items?itemName=ErrorPromts.autoaudit)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

## 🎯 What It Finds

| Vulnerability | Detection | Auto-Fix | CWE |
|---------------|-----------|----------|-----|
| SQL Injection | ✅ | ✅ (parameterized queries) | CWE-89 |
| XSS | ✅ | ✅ (escaping) | CWE-79 |
| Command Injection | ✅ | ✅ (array arguments) | CWE-78 |
| Path Traversal | ✅ | ❌ | CWE-22 |
| Insecure Deserialization | ✅ | ❌ | CWE-502 |

## ⚡ Features

- **One request** — 5 rules, 2-5 seconds latency
- **Smart cache** — 60s TTL, no repeated API calls
- **Auto-fix** — one click to patch vulnerabilities
- **Run on save** — automatic analysis with debounce
- **9 languages** — JS, TS, Python, Java, C#, C++, Rust, Go, PHP
- **Zero data retention** — code analyzed but not stored by Google

## 🔧 Installation

## Установка вручную

1. Скачай репозиторий:  
   `git clone https://github.com/CabelManagments/AutoAudit.git`

2. Открой VSCode → Extensions (Ctrl+Shift+X) → `...` → `Install from VSIX...`

3. Выбери файл `autoaudit-0.1.0.vsix` (он появится после сборки)

**Или через терминал:**
```bash
cd extension
npm install
npm run compile
# F5 для запуска в режиме разработки

## 💰 Pricing

| Tier | Price | Features |
|------|-------|----------|
| Free | $0 | 100 analyses/day, all rules |
| Pro | $10/month | Unlimited, auto-fix, priority |
| Enterprise | $500/month | Team license (10 devs), custom rules, CI/CD |

## 🔒 Privacy

- Code is sent to Google Gemini API for analysis
- **Google does NOT store your code or use it for training**
- No telemetry, no tracking, no logs

## 🛠️ Development

```bash
git clone https://github.com/ErrorPromts/autoaudit.git
cd autoaudit/extension
npm install
npm run compile
# F5 to run extension in development VSCode
```

📄 License

MIT © ErrorPromts

---

Built by WormSeek V2 | Audited by DeepAuditor V1 | Designed by Gdesigner V1 | Marketed by SalesMachine-01 | Critiqued by Debate-01

```

---

## 📢 Telegram-пост (исправленная версия, для публикации)

```markdown
🧠 **AutoAudit — AI-ассистент, который не хранит ваш код**

Да, мы используем Gemini API. Да, код уходит на сервера Google. 
Но отличие от Copilot — **мы не храним его и не используем для обучения**.

**Что AutoAudit делает с вашим кодом:**
→ Отправляет в Gemini API
→ Получает анализ уязвимостей
→ Забывает. Навсегда.

**Что умеет:**
• SQLi, XSS, Command Injection — находит за 2-5 секунд
• Фикс в один клик (параметризация, экранирование)
• Работает при сохранении
• Кэширует результаты

**Почему это безопаснее Copilot:**
• Zero-data retention — Google не хранит код
• Enterprise-ready — подходит для NDA-проектов
• Вы контролируете API ключ

⬇️ **Установка:**

1. VSCode Marketplace → AutoAudit
2. Бесплатный API ключ: Google AI Studio
3. Ctrl+Shift+P → Configure API Key

**Цена:** Free (100 анализов/день) или $10/мес

*by ErrorPromts | #autoaudit #vscode #ai #security*
