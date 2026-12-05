module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  parserOptions: { ecmaVersion: 2020, sourceType: 'module' },
  ignorePatterns: ['dist', '.eslintrc.cjs'],
  rules: {
    'prefer-const': 'error',
    'no-var': 'error',
  },
}
