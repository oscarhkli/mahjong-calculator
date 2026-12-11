import js from '@eslint/js';
import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import prettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import sonarjs from 'eslint-plugin-sonarjs';
import maxCommentLines from './eslint-rules/max-comment-lines.js';

const TS = ['src/**/*.{ts,tsx}', 'vite.config.ts', 'e2e/**/*.ts', 'playwright.config.ts'];
const JS = ['eslint-rules/**/*.js'];

const SCORING_PATHS = [
  { name: 'react', message: 'scoring is pure and imports no UI code' },
  { name: 'react-dom', message: 'scoring is pure and imports no UI code' },
];

const SCORING_PATTERNS = [
  { group: ['react-dom/*'], message: 'scoring is pure and imports no UI code' },
  { group: ['**/ui/*'], message: 'scoring sits below the UI' },
];

const FIXTURE_PATTERN = {
  group: ['**/scoring/fixture', './fixture'],
  message: 'only tests import the scoring fixture',
};

const BAN_INNER_HTML = {
  selector: 'JSXAttribute[name.name="dangerouslySetInnerHTML"]',
  message: 'Render text through React, never turn a string into HTML.',
};

const TEXT_ATTRIBUTES = '/^(aria-label|alt|title|placeholder)$/';

const BAN_LITERAL_TEXT = [
  {
    selector: 'JSXText[value=/\\S/]',
    message: 'Show text from the dictionary, never write it in a component.',
  },
  {
    selector:
      ':matches(JSXElement, JSXFragment) > JSXExpressionContainer > :matches(Literal, TemplateLiteral)',
    message: 'Show text from the dictionary, never write it in a component.',
  },
  {
    selector: `JSXAttribute[name.name=${TEXT_ATTRIBUTES}] > :matches(Literal, TemplateLiteral)`,
    message: 'Take this attribute from the dictionary, never write it in a component.',
  },
  {
    selector: `JSXAttribute[name.name=${TEXT_ATTRIBUTES}] > JSXExpressionContainer > :matches(Literal, TemplateLiteral)`,
    message: 'Take this attribute from the dictionary, never write it in a component.',
  },
];

const E2E_BANS = [
  {
    selector: 'CallExpression[callee.property.name=/^getBy(?!(Role|Text)$)/]',
    message: 'Find elements as a user does, with getByRole or getByText.',
  },
  {
    selector: 'CallExpression[callee.property.name=/^(evaluate|waitForSelector)/]',
    message: 'Act through the page as a user does, never run code in it.',
  },
  {
    selector: 'CallExpression[callee.property.name=/^(locator|\\$\\$?)$/]',
    message: 'Find elements as a user does, with getByRole or getByText.',
  },
  {
    selector: 'CallExpression[callee.property.name=/^(screenshot|toHaveScreenshot)$/]',
    message: 'Assert on text and roles, not pixels, so a CSS change keeps the journeys.',
  },
  {
    selector: 'MemberExpression[object.name="test"][property.name=/^(skip|fixme|only)$/]',
    message: 'Every journey runs every time.',
  },
  {
    selector:
      'MemberExpression[object.object.name="test"][object.property.name="describe"][property.name=/^(skip|fixme|only)$/]',
    message: 'Every journey runs every time.',
  },
];

const E2E_SPEC_BANS = [
  ...E2E_BANS,
  {
    selector: 'Property[key.name="force"]',
    message: 'Click through e2e/screen.ts, the only file that may force a click.',
  },
  {
    selector: 'CallExpression[callee.property.name="goto"]',
    message: 'Open pages through e2e/screen.ts.',
  },
];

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
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      'sonarjs/cognitive-complexity': ['error', 15],
      'no-inline-comments': 'error',
      'no-nested-ternary': 'error',
      'no-unneeded-ternary': 'error',
      eqeqeq: ['error', 'always'],
      'no-param-reassign': 'error',
      '@typescript-eslint/no-shadow': 'error',
      'sonarjs/no-nested-conditional': 'error',
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'no-eval': 'error',
      'no-script-url': 'error',
      complexity: ['error', 10],
      '@typescript-eslint/strict-boolean-expressions': 'error',
      '@typescript-eslint/prefer-readonly': 'error',
      'local/max-comment-lines': ['error', { max: 2, declarationMax: 0 }],
    },
  },
  { files: JS, ...tsPlugin.configs['flat/disable-type-checked'] },
  {
    files: JS,
    plugins: { sonarjs, local: { rules: { 'max-comment-lines': maxCommentLines } } },
    rules: {
      'sonarjs/cognitive-complexity': ['error', 15],
      'local/max-comment-lines': ['error', { max: 2, declarationMax: 0 }],
      'no-inline-comments': 'error',
    },
  },
  {
    files: ['src/scoring/fixture.ts'],
    rules: {
      '@typescript-eslint/consistent-type-assertions': 'off',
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
    files: ['src/**/*.tsx'],
    ignores: ['**/*.test.tsx'],
    rules: { 'no-restricted-syntax': ['error', BAN_INNER_HTML, ...BAN_LITERAL_TEXT] },
  },
  {
    files: ['e2e/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', ...E2E_BANS] },
  },
  {
    files: ['e2e/**/*.spec.ts'],
    rules: { 'no-restricted-syntax': ['error', ...E2E_SPEC_BANS] },
  },
  {
    files: ['src/scoring/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: SCORING_PATHS, patterns: [...SCORING_PATTERNS, FIXTURE_PATTERN] },
      ],
    },
  },
  {
    files: ['src/scoring/**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', { paths: SCORING_PATHS, patterns: SCORING_PATTERNS }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/scoring/**', '**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [FIXTURE_PATTERN] }],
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
