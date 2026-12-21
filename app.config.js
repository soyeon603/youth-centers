const base = require('./app.json').expo;

module.exports = () => ({
  ...base,
  name: '청소년·청년 센터',
  ios: { ...base.ios, bundleIdentifier: 'com.example.youthcenters', infoPlist: { NSLocationWhenInUseUsageDescription: '내 주변 센터를 보여주기 위해 위치를 사용합니다.', LSApplicationQueriesSchemes: ['nmap'] } },
  android: { ...base.android, package: 'com.example.youthcenters', permissions: ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION'] },
  plugins: [
    ['expo-build-properties', { android: { usesCleartextTraffic: false } }],
    'expo-location',
  ],
});
