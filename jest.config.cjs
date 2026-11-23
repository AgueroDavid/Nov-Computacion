const { createDefaultEsmPreset } = require("ts-jest");

module.exports = {
  ...createDefaultEsmPreset(),
  testEnvironment: "node",
  setupFiles: ["<rootDir>/tests/setup-test-db.ts"],
  testMatch: ["<rootDir>/tests/**/*.test.ts"],
};
