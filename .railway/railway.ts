import { defineRailway, github, project, service } from "railway/iac";
// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = "agile-bravery";
export default defineRailway(() => {
  const agileBravery = service("agile-bravery", {
    source: github("eamusic/KickSpin-Entertainment-AG", { branch: "main", checkSuites: false }),
    build: { buildEnvironment: "V3", builder: "RAILPACK" },
    healthcheck: "/api/health",
    healthcheckTimeout: 100,
    preDeploy: "node scripts/migrate.mjs",
    replicas: { "iad": 1 },
    deploy: {
      ipv6EgressEnabled: true,
      preDeployTimeoutSeconds: 600,
      // Venía de railway.json y la migración automática no lo trasladó
      restartPolicyType: "ON_FAILURE",
      restartPolicyMaxRetries: 5,
    },
    networking: { privateNetworkEndpoint: "kickspin" },
  });

  return project("overflowing-charisma", {
    variables: { managed: false },
    resources: [agileBravery],
  });
});
