jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

const mockSecureStoreMap = new Map();

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (key) => mockSecureStoreMap.get(key) || null),
  setItemAsync: jest.fn(async (key, value) => {
    if (!/^[a-zA-Z0-9._-]+$/.test(key)) {
      throw new Error("Invalid key provided to SecureStore.");
    }
    mockSecureStoreMap.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key) => {
    mockSecureStoreMap.delete(key);
  }),
  __clearStore: () => mockSecureStoreMap.clear(),
}));

jest.mock("expo-crypto", () => {
  const crypto = require("crypto");
  return {
    CryptoDigestAlgorithm: { SHA256: "SHA-256" },
    getRandomBytesAsync: jest.fn(async (count) => {
      return new Uint8Array(crypto.randomBytes(count));
    }),
    digestStringAsync: jest.fn(async (algo, str) => {
      return crypto.createHash("sha256").update(str).digest("hex");
    }),
  };
});
