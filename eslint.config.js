// ESLint flat config (ESLint 10) for a static three.js browser game.
//
// Layers of protection, in order of importance:
//   1. correctness   js/recommended + promise + n + unicorn + sonarjs
//   2. architecture  no-restricted-imports (sim must stay pure)
//   3. style         prettier (formatting is Prettier's job, not ESLint's)
//
// The import graph is declared once here so every future file is checked automatically.
import js from '@eslint/js';
import globals from 'globals';
import promise from 'eslint-plugin-promise';
import n from 'eslint-plugin-n';
import unicorn from 'eslint-plugin-unicorn';
import sonarjs from 'eslint-plugin-sonarjs';
import jsdoc from 'eslint-plugin-jsdoc';
import security from 'eslint-plugin-security';
import vitest from '@vitest/eslint-plugin';
import html from '@html-eslint/eslint-plugin';
import jsonc from 'eslint-plugin-jsonc';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier';

export default defineConfig([
  {
    name: 'lumen/ignores',
    ignores: ['dist/**', 'dev-dist/**', 'node_modules/**', 'coverage/**'],
  },

  // ---- Base: JavaScript -----------------------------------------------------
  {
    name: 'lumen/js',
    files: ['**/*.{js,mjs}'],
    extends: [
      js.configs.recommended,
      promise.configs['flat/recommended'],
      n.configs['flat/recommended-module'],
      unicorn.configs.recommended,
      sonarjs.configs.recommended,
      prettier,
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.es2024 },
    },
    rules: {
      // Architecture-critical hygiene.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['three/examples/*', 'three/src/*'],
              message: 'Import addons from three/addons/* (public path), not internals.',
            },
          ],
        },
      ],
      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
      'no-warning-comments': ['warn', { terms: ['todo', 'fixme', 'hack'], location: 'start' }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-const': 'error',
      'no-var': 'error',
      'object-shorthand': 'error',
      'prefer-template': 'error',
      'no-param-reassign': 'error',
      'no-implicit-coercion': 'error',

      // n: app code is bundled by Vite and runs in the browser, not resolved by Node.
      'n/no-missing-import': 'off',
      'n/no-unpublished-import': 'off',
      'n/no-extraneous-import': 'off',
      'n/no-unsupported-features/node-builtins': 'off',

      // unicorn: keep the bug-catching rules, drop the taste-only ones.
      // Every rule kept here must be satisfiable without harming readability.
      'unicorn/prevent-abbreviations': 'off',
      'unicorn/no-null': 'off',
      'unicorn/filename-case': ['error', { cases: { kebabCase: true } }],
      'unicorn/no-array-callback-reference': 'off',
      'unicorn/prefer-number-properties': 'off',
      // JSDoc `*` prefixes and single-line block comments are house style, not bugs.
      'unicorn/no-asterisk-prefix-in-documentation-comments': 'off',
      'unicorn/single-line-block-comment-style': 'off',
      // mulberry32 relies on 32-bit bit tricks (`| 0`, `^=`, hex constants): keep them explicit.
      'unicorn/prefer-math-trunc': 'off',
      'unicorn/operator-assignment': 'off',
      'unicorn/numeric-separators-style': 'off',
      // Exhaustive `[...set]` is intentional: listeners may unsubscribe during emit.
      'unicorn/no-useless-spread': 'off',

      // sonarjs: cognitive complexity ceiling keeps functions small.
      'sonarjs/cognitive-complexity': ['error', 12],
      'sonarjs/no-duplicate-string': ['warn', { threshold: 5 }],

      // jsdoc is opt-in per layer (see below), not global.
      'jsdoc/require-jsdoc': 'off',
    },
  },

  // ---- Architecture boundary: sim/core stay pure ----------------------------
  // `sim` and `core` must never touch the DOM, three.js or browser storage,
  // so they run unchanged in Node tests and can be ported to a server later.
  {
    name: 'lumen/pure-layers',
    files: ['src/sim/**/*.js', 'src/core/**/*.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['three', 'three/*'], message: 'Pure layers cannot import three.js.' },
            {
              group: ['**/render/*', '**/player/*', '**/ui/*', '**/platform/*'],
              message: 'Pure layers cannot import view/input/platform code.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'Use platform adapters outside sim/core.' },
        { name: 'document', message: 'Use platform adapters outside sim/core.' },
        { name: 'localStorage', message: 'Use platform/storage.js.' },
      ],
    },
  },
  {
    name: 'lumen/sim-no-random',
    files: ['src/sim/**/*.js'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use the seeded Rng from core/rng.js.' },
      ],
    },
  },

  // ---- Render layer: three.js allowed, but no direct sim mutation ----------
  {
    name: 'lumen/render',
    files: ['src/render/**/*.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/sim/rules*', '**/sim/game-sim*'],
              message: 'Render must only read sim state, never mutate it.',
            },
          ],
        },
      ],
    },
  },

  // ---- Documentation on public exports -------------------------------------
  {
    name: 'lumen/jsdoc-src',
    files: ['src/**/*.js'],
    plugins: { jsdoc },
    settings: { jsdoc: { mode: 'jsdoc' } },
    rules: {
      'jsdoc/require-jsdoc': [
        'warn',
        {
          publicOnly: true,
          require: { FunctionDeclaration: true, ClassDeclaration: true, MethodDefinition: true },
          contexts: ['ExportNamedDeclaration > FunctionDeclaration'],
        },
      ],
      'jsdoc/require-description': 'warn',
      'jsdoc/require-param': 'warn',
      'jsdoc/require-returns': 'warn',
    },
  },

  // ---- Security (browser code, not configs) --------------------------------
  {
    name: 'lumen/security',
    files: ['src/**/*.js'],
    plugins: { security },
    rules: {
      ...security.configs.recommended.rules,
      // Bounded indices on arrays/maps (grid maths, registry lookup) are not injection.
      // Keep it on for code that parses untrusted input (save files, URLs).
      'security/detect-object-injection': 'off',
    },
  },

  // ---- Node-side tooling: configs and scripts -------------------------------
  {
    name: 'lumen/node-tooling',
    files: ['*.config.js', 'scripts/**/*.{js,mjs}', 'tests/**/*.js'],
    languageOptions: { globals: { ...globals.node } },
  },

  // ---- Tests -----------------------------------------------------------------
  {
    name: 'lumen/tests',
    files: ['tests/**/*.test.js'],
    extends: [vitest.configs.recommended],
    languageOptions: { globals: { ...vitest.environments.env.globals } },
  },

  // ---- HTML -------------------------------------------------------------------
  {
    name: 'lumen/html',
    files: ['**/*.html'],
    plugins: { html },
    extends: ['html/recommended'],
    language: 'html/html',
    rules: { 'html/indent': ['error', 2] },
  },

  // ---- JSON (data files: levels, themes, manifest...) -------------------------
  {
    name: 'lumen/json',
    files: ['**/*.json', '**/*.jsonc', '**/*.json5'],
    ignores: ['package-lock.json'],
    extends: [jsonc.configs['flat/recommended-with-json']],
  },
]);
