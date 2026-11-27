// SPDX-License-Identifier: GPL-2.0-only
module.exports = {
  preset: 'react-native',
  testMatch: ['<rootDir>/test/**/*.test.ts?(x)'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@amazon-devices|@jellyfin/sdk|axios)/)',
  ],
};
