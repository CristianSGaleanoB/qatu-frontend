// frontend/jest.config.js
export default {
  testEnvironment: 'jest-environment-jsdom', // Usa jsdom para tests de frontend
  transform: {}, // Desactiva la transformación por defecto de Jest para ESM
  testMatch: ['<rootDir>/tests/**/*.test.js'], // Define dónde buscar tus tests
  moduleFileExtensions: ['js', 'json', 'node'],
  moduleNameMapper: {
    // Vite loads these; Node cannot import them.
    '\\.css$': '<rootDir>/tests/stubs/asset.js',
    '\\.html$': '<rootDir>/tests/stubs/asset.js',
    // Puedes añadir alias si los usas en tu proyecto Vite, por ejemplo:
    // '^@/(.*)$': '<rootDir>/src/$1',
  },
  // Si tienes variables de entorno de Vite que necesites en los tests
  // puedes mockear import.meta.env aquí o en un setupFile
  globals: {
    'import.meta.env': {
      VITE_FIREBASE_API_KEY: 'mock-api-key',
      VITE_FIREBASE_AUTH_DOMAIN: 'mock-auth-domain',
      VITE_FIREBASE_PROJECT_ID: 'mock-project-id',
      VITE_FIREBASE_STORAGE_BUCKET: 'mock-storage-bucket',
      VITE_FIREBASE_MESSAGING_SENDER_ID: 'mock-messaging-sender-id',
      VITE_FIREBASE_APP_ID: 'mock-app-id',
      VITE_FIREBASE_MEASUREMENT_ID: 'mock-measurement-id',
    },
  },
  setupFilesAfterEnv: ['<rootDir>/tests/jest.setup.js'], // Archivo de setup global
  collectCoverage: false, // Desactivado por defecto, activar si se requiere
  // forceExit: true, // Si hay problemas con handles abiertos
  // detectOpenHandles: true,
};
