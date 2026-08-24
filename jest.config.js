//config for security testing
module.exports = {
  testEnvironment: "node",
  testMatch: ["**/tests/**/*.spec.js"],
  verbose: true,
  // keep tests serial to avoid rate limiter flakiness
  runInBand: true,
  // give a bit more time for network
  testTimeout: 15000
};
