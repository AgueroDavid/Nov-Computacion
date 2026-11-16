const { createDefaultEsmPreset } = require("ts-jest");

module.exports = {
  ...createDefaultEsmPreset(),
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/**/*.test.ts"],
};
