export const AUDIT_ACTIONS = [
  "MCP_SYNC",
  "MCP_DIFF",
  "MCP_PUSH",
  "MCP_ACCESS_DENIED",
  "ENV_FILE_CREATED",
  "ENV_FILE_UPDATED",
  "ENV_FILE_VIEWED",
  "ENV_ROLLBACK",
  "PROJECT_UNLOCKED",
  "UNLOCK_FAILED",
  "PROJECT_LOCKED",
  "MCP_TOKEN_CREATED",
  "MCP_TOKEN_REVOKED",
  "USER_LOGIN",
  "USER_REGISTERED",
  "USER_ROLE_UPDATED"
];

export const AUDIT_SOURCE_OPTIONS = [
  { value: "ALL", label: "Todos" },
  { value: "WEB", label: "WEB" },
  { value: "MCP", label: "MCP" }
] as const;
