// ESLint (flat config) pour le frontend principal (React 18 + Vite).
// Objectif prioritaire : attraper les références non définies — notamment les
// composants JSX dont l'import manque (react/jsx-no-undef) — après les refactors.
import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  {
    ignores: ['build/', 'dist/', 'node_modules/', 'public/', '*.config.js', 'src/serviceWorkerRegistration.js'],
  },
  js.configs.recommended,
  {
    files: ['src/**/*.{js,jsx}'],
    plugins: { react, 'react-hooks': reactHooks },
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, process: 'readonly' },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: 'detect' } },
    rules: {
      // Les vraies protections contre les imports manquants :
      'no-undef': 'error',
      'react/jsx-no-undef': 'error',
      'react/jsx-uses-vars': 'error',
      'react/jsx-uses-react': 'error',
      // JSX transform automatique (Vite) : React n'a pas à être en scope.
      'react/react-in-jsx-scope': 'off',
      // Bruit hérité du legacy → warnings non bloquants (pas d'échec CI dessus).
      // caughtErrors:'none' : un binding catch(error) non utilisé est stylistique,
      // pas un bug — on ne le signale pas.
      'no-unused-vars': [
        'warn',
        { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
      // Un catch vide (ignore volontaire) est acceptable.
      'no-empty': ['warn', { allowEmptyCatch: true }],
      'no-irregular-whitespace': 'warn',
      'no-cond-assign': 'warn',
      'no-control-regex': 'off',
      'no-prototype-builtins': 'off',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'off',
    },
  },
];
