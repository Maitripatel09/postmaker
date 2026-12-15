/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));
jest.mock('react-native-view-shot', () => {
  const React = require('react');
  const RN = require('react-native');
  return React.forwardRef((props: any, ref: any) => (
    <RN.View ref={ref} {...props} />
  ));
});
jest.mock('@react-native-camera-roll/camera-roll', () => ({
  CameraRoll: { save: jest.fn(async () => undefined) },
}));
jest.mock('react-native-share', () => ({
  __esModule: true,
  default: { open: jest.fn(async () => undefined) },
}));
jest.mock('@react-native-community/image-editor', () => ({
  __esModule: true,
  default: { cropImage: jest.fn(async () => 'file://cropped.jpg') },
}));
jest.mock('react-native-video', () => 'Video');
jest.mock('react-native-image-crop-picker', () => ({
  __esModule: true,
  default: {
    openCropper: jest.fn(async () => ({ path: 'file://cropped.jpg' })),
  },
}));

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
