// Amplía app.json con lo que depende del entorno de compilación.
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    package: 'com.spotbook.mobile',
    config: {
      googleMaps: { apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY },
    },
  },
  plugins: [
    ...(config.plugins ?? []),
    // Android bloquea http por defecto; solo se habilita si el backend configurado usa http.
    [
      'expo-build-properties',
      {
        android: {
          usesCleartextTraffic: (process.env.EXPO_PUBLIC_API_URL ?? '').startsWith('http://'),
        },
      },
    ],
  ],
});
