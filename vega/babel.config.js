// SPDX-License-Identifier: GPL-2.0-only
module.exports = {
  presets: [['module:@react-native/babel-preset', {useTransformReactJSXExperimental: true}]],
  plugins: [
    ['@babel/plugin-transform-react-jsx', {runtime: 'automatic'}],
    // Must be last. Gesture handler and the stack navigator need Reanimated/Worklets.
    '@amazon-devices/react-native-reanimated/plugin',
  ],
};
