import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = {
  checkMessageGate: vi.spyOn(require("../../src/messaging/inbound/gate.js"), "checkMessageGate"),
  getLarkAccount: vi.spyOn(require("../../src/core/accounts.js"), "getLarkAccount"),
  resolveUserName: vi.spyOn(require("../../src/messaging/inbound/user-name-cache.js"), "resolveUserName"),
  resolveFeishuGroupConfig: vi.spyOn(require("../../src/messaging/inbound/policy.js"), "resolveFeishuGroupConfig"),
  dispatchToAgent: vi.spyOn(require("../../src/messaging/inbound/dispatch.js"), "dispatchToAgent"),
};
const { handleFeishuReaction } = require("../../src/messaging/inbound/reaction-handler.js");

describe("reaction admission", () => {
  const account = { accountId: "main", appId: "cli_test", config: { reactionNotifications: "own" } };
  const params = () => ({
    cfg: { channels: { feishu: account.config } },
    accountId: "main",
    botOpenId: "ou_bot",
    event: { reaction_type: { emoji_type: "THUMBSUP" }, message_id: "m1", chat_id: "oc_group", chat_type: "group", user_id: { open_id: "ou_member" } },
    runtime: { log: vi.fn(), error: vi.fn() },
    chatHistories: new Map(),
    preResolved: { msg: { content: "hello" }, chatId: "oc_group", chatType: "group" },
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.checkMessageGate.mockReset();
    mocks.getLarkAccount.mockReturnValue(account);
    mocks.resolveUserName.mockResolvedValue({ name: "Member" });
    mocks.resolveFeishuGroupConfig.mockReturnValue({});
    mocks.dispatchToAgent.mockResolvedValue(undefined);
  });

  it("applies the standard group/sender policy before dispatch", async () => {
    mocks.checkMessageGate.mockResolvedValue({ allowed: false, reason: "sender_not_allowed" });

    await handleFeishuReaction(params());

    expect(mocks.checkMessageGate).toHaveBeenCalledWith(expect.objectContaining({
      accountFeishuCfg: account.config,
      mentionSatisfied: true,
    }));
    expect(mocks.dispatchToAgent).not.toHaveBeenCalled();
  });

  it("dispatches admitted reactions", async () => {
    mocks.checkMessageGate.mockResolvedValue({ allowed: true });

    await handleFeishuReaction(params());

    expect(mocks.dispatchToAgent).toHaveBeenCalledTimes(1);
  });
});
