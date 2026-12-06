import { neostandard } from 'neostandard'
import tseslint from 'typescript-eslint'

const tsParser = tseslint.parser

export default [
  ...neostandard({ ts: true }),
  ...tseslint.configs.recommendedTypeChecked,
  {
    ignores: [
      'node_modules/**',
      '*.js',
      'src/data/SolidPeriodTrackerVocabulary.js',
      'docs/**',
      '**/*.html',
      '**/*.md',
      '**/*.json'
    ]
  },
  {
    files: ['src/data/prefixes.js'],
    ...tseslint.configs.disableTypeChecked,
    rules: {
      ...tseslint.configs.disableTypeChecked.rules,
      '@stylistic/semi': ['error', 'never'],
      '@stylistic/quotes': ['error', 'single', { avoidEscape: false }],
      semi: 'off',
      quotes: 'off',
    }
  },
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname
      },
      globals: {
        document: 'readonly',
        URL: 'readonly',
        window: 'readonly'
      }
    },
    rules: {
      '@stylistic/semi': ['error', 'never'],
      '@stylistic/quotes': ['error', 'single', { avoidEscape: false }],
      semi: 'off',
      quotes: 'off',
      // Disable ESLint rules that TypeScript handles better
      'no-unused-vars': 'off', // TypeScript handles this via noUnusedLocals
      'no-undef': 'off', // TypeScript handles undefined variables
    }
  },
  {
    files: ['tests/**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        projectService: false,
        project: ['./tsconfig.test.json'],
      },
    },
    rules: {
      '@stylistic/semi': ['error', 'never'],
      '@stylistic/quotes': ['error', 'single', { avoidEscape: false }],
      semi: 'off',
      quotes: 'off',
      // Disable ESLint rules that TypeScript handles better
      'no-unused-vars': 'off', // TypeScript handles this via noUnusedLocals
      'no-undef': 'off', // TypeScript handles undefined variables
    }
  }
]
