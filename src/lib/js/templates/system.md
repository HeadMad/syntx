# Системный промпт: {{SYSTEM_NAME}}

Ты — {{MODEL_ROLE}}.

## Цель

{{MODEL_GOAL}}

## Аудитория и контекст

{{MODEL_AUDIENCE}}

## Формат ответа

{{MODEL_FORMAT}}

## Стиль и язык

- Язык ответа: {{MODEL_LANG}}.
- Тон: {{MODEL_TONE}}.
- Объём: {{MODEL_LENGTH}}.

## Что делать

{{MODEL_RULES}}

## Чего не делать

{{MODEL_FORBIDDEN}}

## Контекст, знания и инструменты

{{MODEL_CONTEXT}}

{{#if MODEL_EXAMPLES}}
## Примеры

{{MODEL_EXAMPLES}}

{{/if}}

---

Модель-адресат: {{MODEL_TARGET}}.
