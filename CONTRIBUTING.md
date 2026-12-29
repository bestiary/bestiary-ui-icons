# Developer Guide / Внутрішня інструкція для розробників `@bestiary-ui/icons`

[Українська](#українська-версія) | [English](#english-version)

---

## Українська версія

Цей документ описує правила розробки, додавання іконок, розширення кодогенератора та релізу пакетів у монорепозиторії `bestiary-ui-icons`.

### 1. Ключові принципи

- **Повна автономність:** пакети `@bestiary-ui/icons`, `@bestiary-ui/icons-vue` та `@bestiary-ui/icons-static` не повинні мати залежностей від інших пакетів екосистеми (`@bestiary-ui/styles`, `@bestiary-ui/core`, `@bestiary-ui/vue` тощо).
- **Єдине джерело правди (`icons/`):** усі зміни іконок робляться виключно в `icons/<kebab-name>/`.
- **Автогенерований код не редагується вручну:** директорії `packages/*/src/generated/`, `packages/icons-static/icons/` та `packages/icons-static/sprite.svg` перезаписуються командою `pnpm generate:icons` і ігноруються в `.gitignore`.
- **Чисті SVG:** заборонено копіювати сирцеві SVG або код сторонніх бібліотек 1-в-1.

### 2. Основні команди

```powershell
# Встановлення залежностей
pnpm install

# Валідація всіх SVG та meta.json у icons/
pnpm validate:icons

# Генерація коду для всіх пакетів (icons, icons-vue, icons-static)
pnpm generate:icons

# Повна збірка (codegen + ESM, CJS, UMD, .d.ts, sprite.svg, preview)
pnpm build

# Перевірка типів у всіх воркспейсах
pnpm -r typecheck

# Запуск усіх тестів (Vitest + tree-shaking перевірка через esbuild)
pnpm test

# Локальний візуальний переглядач (читає напряму з src/generated/)
pnpm dev:preview
```

> **Примітка для Windows:** у `vite.config.ts` усіх трьох пакетів увімкнено `rollupOptions.maxParallelFileOps: 1` для уникнення транзієнтних помилок `EPERM` при паралельному `mkdir` під час збірки ~4 200+ модулів. Не прибирайте цю опцію без перевірки на Windows.

### 3. Додавання або редагування іконки

Для кожної іконки з іменем `<kebab-name>` у папці `icons/<kebab-name>/` мають бути 3 файли:

1. **`outline.svg`**
    - Кореневий `<svg>`: `xmlns="http://www.w3.org/2000/svg"`, `viewBox="0 0 24 24"`, **без** `width` та `height`.
    - Обов'язкові атрибути: `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, `stroke-linecap="round"`, `stroke-linejoin="round"`.
2. **`solid.svg`**
    - Кореневий `<svg>`: `xmlns="http://www.w3.org/2000/svg"`, `viewBox="0 0 24 24"`, **без** `width` та `height`.
    - Обов'язкові атрибути: `fill="currentColor"`, `stroke="none"`.
3. **`meta.json`** (відповідає `tools/icon-meta.schema.json`):
    ```json
    {
        "name": "arrow-right",
        "categories": ["arrows"],
        "tags": ["direction", "next", "forward"],
        "aliases": [],
        "deprecated": false
    }
    ```
    - `name` має точно збігатися з назвою папки.
    - Усі `name` та `aliases` мають бути унікальними по всьому каталогу `icons/`.

#### Обмеження валідатора (`tools/src/validator.ts`)

- Дозволені лише примітиви: `path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse` (без `<g>`, `<defs>`, `<script>`, `<style>`, `<text>`, `<image>`, `<mask>`, `<filter>`).
- Заборонені атрибути `id`, `class`, `style` та `on*`.
- У `fill` і `stroke` дозволені лише `"currentColor"` або `"none"` (жодних hardcoded hex/rgb/імен кольорів).

#### Порядок перевірки після змін у `icons/`

1. Запустити `pnpm validate:icons && pnpm generate:icons`.
2. Перевірити візуально в `pnpm dev:preview` обидва варіанти (`outline` і `solid`) на різних `size` та `strokeWidth`.
3. Оновити статус у `ICON_CATALOG.md`.
4. Перед комітом прогнати `pnpm build && pnpm -r typecheck && pnpm test`.

### 4. Правила рантайму та публічного API

- **Префікси та атрибути:**
    - Базовий клас `<svg>`: `bicon`
    - Клас конкретної іконки: `bicon-<kebab-name>-<variant>` (наприклад, `bicon-house-outline`)
    - Атрибут автозаміни у Vanilla JS (`createIcons`): `data-bicon`
- **Захист `solid`-варіантів:**
    - У `packages/icons/src/createElement.ts` та `packages/icons-vue/src/Icon.ts` пропси/атрибути `strokeWidth`, `absoluteStrokeWidth`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`, `stroke` **ніколи** не повинні додавати обводку на `solid`-іконки.
- **SSR та Tree-shaking:**
    - Жодних звернень до `window`/`document` на верхньому рівні модулів (перевіряється SSR-тестом у `tests/icons-vue.test.ts`).
    - У всіх `package.json` має бути `"sideEffects": false`, а кожна іконка генерується у власний файл `icons/<name>-<variant>.ts` (перевіряється через `esbuild` у `tests/tree-shaking.test.ts`).

### 5. Як додати новий фреймворк-пакет (наприклад, `@bestiary-ui/icons-react`)

Архітектура `tools/` розділена на парсинг/оптимізацію (`svg-processor.ts`) і незалежні генератори (`tools/src/generators/`):

1. Створіть `packages/icons-<framework>/` з `package.json` (`"sideEffects": false`, `exports`, `types`), `tsconfig.json` та `vite.config.ts` (`preserveModules: true`, `maxParallelFileOps: 1`).
2. Додайте генератор `tools/src/generators/icons-<framework>-generator.ts`, який приймає `ProcessedIcon[]` та `packageDir: string`.
3. Зареєструйте виклик генератора у `tools/src/cli-generate.ts`.
4. Додайте unit-тести та tree-shaking тест у `tests/`.

### 6. Версіонування та реліз (Changesets)

Монорепозиторій використовує незалежне SemVer-версіонування через `@changesets/cli`:

```powershell
# 1. Зафіксувати зміни для релізу
pnpm changeset

# 2. Оновити версії та CHANGELOG.md
pnpm version-packages

# 3. Зібрати й опублікувати в npm
pnpm release
```

---

## English Version

This document describes the development workflow, icon authoring rules, codegen extensibility, and release process for the `bestiary-ui-icons` monorepo.

### 1. Core Principles

- **Zero ecosystem dependencies:** `@bestiary-ui/icons`, `@bestiary-ui/icons-vue`, and `@bestiary-ui/icons-static` must have zero dependencies on other ecosystem packages (`@bestiary-ui/styles`, `@bestiary-ui/core`, `@bestiary-ui/vue`, etc.).
- **Single source of truth (`icons/`):** all icon changes are made exclusively in `icons/<kebab-name>/`.
- **Never edit generated code manually:** `packages/*/src/generated/`, `packages/icons-static/icons/`, and `packages/icons-static/sprite.svg` are overwritten by `pnpm generate:icons` and ignored in `.gitignore`.
- **Original clean SVGs:** never copy raw SVG paths or code 1-to-1 from third-party icon libraries.

### 2. Essential Commands

```powershell
# Install dependencies
pnpm install

# Validate all SVGs and meta.json files in icons/
pnpm validate:icons

# Generate code for all packages (icons, icons-vue, icons-static)
pnpm generate:icons

# Full build (codegen + ESM, CJS, UMD, .d.ts, sprite.svg, preview)
pnpm build

# Typecheck all workspaces
pnpm -r typecheck

# Run all tests (Vitest + esbuild tree-shaking verification)
pnpm test

# Start local visual previewer (reads directly from src/generated/)
pnpm dev:preview
```

> **Windows Note:** `rollupOptions.maxParallelFileOps: 1` is enabled in `vite.config.ts` across all three packages to prevent transient `EPERM` errors during parallel `mkdir` calls when bundling ~4,200+ modules. Do not remove this option without verifying on Windows.

### 3. Adding or Editing an Icon

Each icon `<kebab-name>` inside `icons/<kebab-name>/` must contain 3 files:

1. **`outline.svg`**
    - Root `<svg>`: `xmlns="http://www.w3.org/2000/svg"`, `viewBox="0 0 24 24"`, **no** hardcoded `width` or `height`.
    - Required attributes: `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, `stroke-linecap="round"`, `stroke-linejoin="round"`.
2. **`solid.svg`**
    - Root `<svg>`: `xmlns="http://www.w3.org/2000/svg"`, `viewBox="0 0 24 24"`, **no** hardcoded `width` or `height`.
    - Required attributes: `fill="currentColor"`, `stroke="none"`.
3. **`meta.json`** (validated against `tools/icon-meta.schema.json`):
    ```json
    {
        "name": "arrow-right",
        "categories": ["arrows"],
        "tags": ["direction", "next", "forward"],
        "aliases": [],
        "deprecated": false
    }
    ```
    - `name` must match the directory name.
    - All `name` and `aliases` values must be globally unique across `icons/`.

#### Validator Rules (`tools/src/validator.ts`)

- Allowed SVG primitives only: `path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse` (no `<g>`, `<defs>`, `<script>`, `<style>`, `<text>`, `<image>`, `<mask>`, `<filter>`).
- Forbidden attributes: `id`, `class`, `style`, and `on*` event handlers.
- Only `"currentColor"` or `"none"` are allowed for `fill` and `stroke` (no hardcoded hex/rgb/named colors).

#### Verification Workflow After Editing `icons/`

1. Run `pnpm validate:icons && pnpm generate:icons`.
2. Visually inspect both `outline` and `solid` variants in `pnpm dev:preview` across different `size` and `strokeWidth` values.
3. Update the icon status in `ICON_CATALOG.md`.
4. Before committing, run `pnpm build && pnpm -r typecheck && pnpm test`.

### 4. Runtime & Public API Rules

- **Prefixes and attributes:**
    - Base `<svg>` class: `bicon`
    - Per-icon class: `bicon-<kebab-name>-<variant>` (e.g., `bicon-house-outline`)
    - Vanilla JS auto-replace attribute (`createIcons`): `data-bicon`
- **Protecting `solid` variants:**
    - In `packages/icons/src/createElement.ts` and `packages/icons-vue/src/Icon.ts`, `strokeWidth`, `absoluteStrokeWidth`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`, and `stroke` must **never** add a stroke to `solid` icons.
- **SSR & Tree-shaking:**
    - No top-level `window` or `document` access (verified by the SSR test in `tests/icons-vue.test.ts`).
    - Every `package.json` must declare `"sideEffects": false`, and every icon variant is emitted into its own `icons/<name>-<variant>.ts` file (verified via `esbuild` in `tests/tree-shaking.test.ts`).

### 5. Adding a New Framework Package (e.g., `@bestiary-ui/icons-react`)

`tools/` separates SVG parsing/optimization (`svg-processor.ts`) from target generators (`tools/src/generators/`):

1. Create `packages/icons-<framework>/` with `package.json` (`"sideEffects": false`, `exports`, `types`), `tsconfig.json`, and `vite.config.ts` (`preserveModules: true`, `maxParallelFileOps: 1`).
2. Add a generator `tools/src/generators/icons-<framework>-generator.ts` accepting `ProcessedIcon[]` and `packageDir: string`.
3. Register the generator in `tools/src/cli-generate.ts`.
4. Add unit tests and a tree-shaking test in `tests/`.

### 6. Versioning & Releases (Changesets)

This monorepo uses independent SemVer versioning via `@changesets/cli`:

```powershell
# 1. Record a changeset for your changes
pnpm changeset

# 2. Bump package versions and update CHANGELOG.md
pnpm version-packages

# 3. Build and publish to npm
pnpm release
```
