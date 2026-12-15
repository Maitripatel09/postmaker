module.exports = {
  __esModule: true,
  default: {
    requestPermission: jest.fn(async () => ({ authorizationStatus: 1 })),
    createChannel: jest.fn(async () => 'default'),
  },
  AndroidImportance: { HIGH: 4 },
};
