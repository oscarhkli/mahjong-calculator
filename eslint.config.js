import js from '@eslint/js';
import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import prettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import sonarjs from 'eslint-plugin-sonarjs';
import maxCommentLines from './eslint-rules/max-comment-lines.js';

const TS = ['src/**/*.{ts,tsx}', 'vite.config.ts'];
const JS = ['eslint-rules/**/*.js'];

const BAN_INNER_HTML = {
  selector: 'JSXAttribute[name.name="dangerouslySetInnerHTML"]',
  message: 'Render text through React, never turn a string into HTML.',
};

export default [
  { linterOptions: { noInlineConfig: true } },
  js.configs.recommended,
  ...tsPlugin.configs['flat/strict-type-checked'],
  ...tsPlugin.configs['flat/stylistic-type-checked'],
  {
    files: TS,
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
      sonarjs,
      local: { rules: { 'max-comment-lines': maxCommentLines } },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      'sonarjs/cognitive-complexity': ['error', 15],
      'no-inline-comments': 'error',
      'local/max-comment-lines': ['error', { max: 2 }],
    },
  },
  { files: JS, ...tsPlugin.configs['flat/disable-type-checked'] },
  {
    files: JS,
    plugins: { sonarjs, local: { rules: { 'max-comment-lines': maxCommentLines } } },
    rules: {
      'sonarjs/cognitive-complexity': ['error', 15],
      'local/max-comment-lines': ['error', { max: 2 }],
      'no-inline-comments': 'error',
    },
  },
  {
    files: ['src/**/*.test.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
  {
    files: ['src/**/*.tsx'],
    plugins: { 'jsx-a11y': jsxA11y, 'react-hooks': reactHooks },
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'no-restricted-syntax': ['error', BAN_INNER_HTML],
    },
  },
  {
    files: ['src/scoring/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'scoring is pure and imports no UI code' },
            { name: 'react-dom', message: 'scoring is pure and imports no UI code' },
          ],
          patterns: [
            { group: ['react-dom/*'], message: 'scoring is pure and imports no UI code' },
            { group: ['**/ui/*'], message: 'scoring sits below the UI' },
          ],
        },
      ],
    },
  },
  prettier,
  {
    files: [...TS, ...JS],
    rules: {
      curly: ['error', 'all'],
    },
  },
];
