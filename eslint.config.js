/*
 * ESLint flat config: correctness rules and JSDoc on exported functions.
 * Author: Marcus Grant
 * Created: 2026-12-10
 * License: AGPL-3.0-or-later
 */

import js from '@eslint/js';
import globals from 'globals';
import jsdoc from 'eslint-plugin-jsdoc';

export default [
  { ignores: ['_site/', '.cache/'] },
  js.configs.recommended,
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
    },
  },
];
