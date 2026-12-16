import next from "eslint-config-next";

const config = [
  ...next,
  { ignores: [".next/**", "node_modules/**", "tests/**", "scripts/**"] },
  // Long formal legal text ported from v1: plain quotes render fine and are
  // easier to keep in step with the lawyer-reviewed wording.
  {
    files: ["app/terms/**", "app/privacy/**", "app/refund/**"],
    rules: { "react/no-unescaped-entities": "off" },
  },
];

export default config;
