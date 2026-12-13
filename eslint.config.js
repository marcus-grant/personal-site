/*
 * ESLint flat config: correctness, neostandard style, and JSDoc on
 * exported functions.
 * Author: Marcus Grant
 * Created: 2026-12-10
 * License: AGPL-3.0-or-later
 * Revised: 2026-12-13
 */

import js from '@eslint/js';
import globals from 'globals';
import jsdoc from 'eslint-plugin-jsdoc';
import neostandard from 'neostandard';

export default [
  { ignores: ['_site/', '.cache/'] },
  js.configs.recommended,
  ...neostandard({ semi: true }),
  jsdoc.configs['flat/recommended-error'],
  {
    files: ['**/*.js'],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          publicOnly: true,
          require: {
            FunctionDeclaration: true,
            FunctionExpression: true,
            ArrowFunctionExpression: true,
          },
        },
      ],
      'jsdoc/require-throws': 'error',
      '@stylistic/comma-dangle': ['error', 'always-multiline'],
      '@stylistic/space-before-function-paren': [
        'error',
        {
          anonymous: 'always',
          named: 'never',
          asyncArrow: 'always',
        },
      ],
    },
  },
];
