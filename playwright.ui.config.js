module.exports = {
  testDir: "./e2e-ui",
  fullyParallel: false,
  timeout: 30000,
  use: {
    baseURL: "http://localhost:3000",
    browserName: "chromium",
  },
  reporter: [["list"]],
};