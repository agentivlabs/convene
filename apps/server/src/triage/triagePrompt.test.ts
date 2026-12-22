import { assert, it } from "@effect/vitest";

import { TRIAGE_PLAYBOOK } from "./triagePrompt.ts";

it("uses Convene triage guidance without upstream t3code endpoints", () => {
  assert.include(TRIAGE_PLAYBOOK, "Convene");
  assert.include(TRIAGE_PLAYBOOK, "https://github.com/agentivlabs/convene");
  assert.notInclude(TRIAGE_PLAYBOOK, "pingdotgg/t3code");
  assert.notInclude(TRIAGE_PLAYBOOK, "t3.codes");
});
