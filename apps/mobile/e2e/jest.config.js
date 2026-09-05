/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  rootDir: '..',
  testMatch: ['<rootDir>/e2e/steps/**/*.steps.ts'],
  setupFilesAfterEnv: ['<rootDir>/e2e/jest.setup.ts'],
  // El preset de jest-expo solo transforma paquetes RN/Expo conocidos; jest-cucumber depende de
  // @cucumber/gherkin y @cucumber/messages, que a su vez traen una copia de uuid resuelta como
  // ESM bajo las customExportConditions de react-native/jest/react-native-env.js — sin agregarlos
  // acá, Jest falla al parsear su sintaxis `export ... from`.
  transformIgnorePatterns: [
    '/node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|@cucumber/.*|uuid)',
    '/node_modules/react-native-reanimated/plugin/',
  ],
  // Módulos nativos sin implementación bajo Jest/Node — ver e2e/mocks/*.
  moduleNameMapper: {
    '^expo-secure-store$': '<rootDir>/e2e/mocks/expo-secure-store.ts',
    '^expo-location$': '<rootDir>/e2e/mocks/expo-location.ts',
    '^react-native-maps$': '<rootDir>/e2e/mocks/react-native-maps.tsx',
    // react-native/jest/react-native-env.js fija customExportConditions = ['require',
    // 'react-native'] en el testEnvironment, y el export "./node" de msw es explícitamente null
    // bajo la condición "react-native" (msw/lib/node depende de node:http, incompatible con
    // Hermes en una app real — pero acá corremos sobre Node real bajo Jest). Se apunta directo al
    // build CJS concreto (la copia de msw resuelta para apps/mobile por npm, pinneada en
    // package.json a la versión exacta 2.11.0 — ver research.md §1, nota sobre `rettime`) para
    // saltear esa resolución condicional.
    '^msw/node$': '<rootDir>/node_modules/msw/lib/node/index.js',
    '\\.css$': '<rootDir>/e2e/mocks/style-mock.js',
  },
};
