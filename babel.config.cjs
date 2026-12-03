// Babel solo lo usa Jest para entender JSX y módulos ES.
// Vite no lee este archivo (usa su propio compilador, esbuild).
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
}
