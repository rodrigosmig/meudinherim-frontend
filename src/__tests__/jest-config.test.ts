/** @jest-environment node */
import config from "../../jest.config";

describe("jest.config", () => {
  it("permite testes em src/services sem incluir no coverage", () => {
    expect(config.testPathIgnorePatterns).not.toContain(
      "<rootDir>/src/services/",
    );
    expect(config.coveragePathIgnorePatterns).toContain("/src/services/");
  });
});
