// Configuración de Jest + React Testing Library
module.exports = {
  testEnvironment: 'jsdom', // simula el navegador (document, window, localStorage)
  setupFiles: ['<rootDir>/jest.polyfills.cjs'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  transform: { '^.+\\.[jt]sx?$': 'babel-jest' },
  moduleNameMapper: {
    '\\.css$': 'identity-obj-proxy',
    // entorno.js usa import.meta.env (propio de Vite) → en pruebas se usa una versión fija
    '^(.*/)?entorno(\\.js)?$': '<rootDir>/src/servicios/__mocks__/entorno.js',
  },
  testMatch: ['<rootDir>/src/**/*.test.{js,jsx}'],
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    '!src/main.jsx',
    '!src/servicios/fuenteFirebase.js', // requiere conexión real a Firebase
    '!src/**/__mocks__/**',
    '!src/pruebas/**',
  ],
  coverageReporters: ['text-summary', 'lcov', 'json-summary'],
  coverageThreshold: { global: { lines: 50, statements: 50 } },
}
