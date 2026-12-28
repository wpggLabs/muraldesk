import js from '@eslint/js'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'

// Flat config (ESLint 9). Three scopes:
//   - src/**       → React renderer (browser globals, JSX, hooks rules)
//   - electron/**  → Node/CommonJS main + preload
//   - public/sw.js → service worker (serviceworker + worker globals)
export default [
  { ignores: ['dist/**', 'release/**', 'node_modules/**', 'build/**'] },

  js.configs.recommended,

  // Renderer
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { react, 'react-hooks': reactHooks },
    settings: { react: { version: 'detect' } },
    rules: {
      ...react.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      // JSX transform is automatic with @vitejs/plugin-react.
      'react/react-in-jsx-scope': 'off',
      // This project doesn't ship prop-types; state shapes are documented
      // inline and a TypeScript migration is the planned long-term fix.
      'react/prop-types': 'off',
      // ignoreRestSiblings allows the idiomatic `const { src, ...rest }`
      // used to strip a field; caughtErrors 'none' allows `catch (err) {}`
      // where the error is deliberately swallowed (best-effort I/O).
      'no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', ignoreRestSiblings: true, caughtErrors: 'none' },
      ],
      // Empty catch blocks are an intentional best-effort pattern here
      // (localStorage / IDB / object-URL cleanup must never crash the app).
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },

  // Electron main + preload and Node build scripts (CommonJS, Node globals)
  {
    files: ['electron/**/*.cjs', 'scripts/**/*.cjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    rules: {
      'no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', ignoreRestSiblings: true, caughtErrors: 'none' },
      ],
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },

  // Root config files (Node/ESM: process, etc.)
  {
    files: ['*.config.js', 'vitest.setup.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.node, ...globals.browser },
    },
  },

  // Service worker
  {
    files: ['public/sw.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: { ...globals.serviceworker, ...globals.browser },
    },
  },

  // Vitest test files
  {
    files: ['**/*.test.{js,jsx}'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
]
