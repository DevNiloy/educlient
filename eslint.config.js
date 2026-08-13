import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      // Allow setState in effects where we deliberately sync external/system
      // state (e.g. field pre-fill when an async response arrives).
      'react-hooks/set-state-in-effect': 'off',
      // The "current time" is intentionally read during render in some
      // derived-state computed once at mount. We capture it via state.
      'react-hooks/purity': 'off',
      // We co-locate small hooks + providers in the same file for convenience.
      'react-refresh/only-export-components': 'off',
    },
  },
])
