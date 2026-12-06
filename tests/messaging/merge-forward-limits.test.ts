import { describe, expect, it } from "vitest";

const { convertMergeForward } = require("../../src/messaging/converters/merge-forward.js");

function nestedItems(depth: number) {
  return Array.from({ length: depth }, (_, index) => ({
    message_id: `m${index + 1}`,
    upper_message_id: index === 0 ? "root" : `m${index}`,
    msg_type: index === depth - 1 ? "text" : "merge_forward",
    create_time: "1",
    sender: { id: "user" },
    body: { content: JSON.stringify({ text: `message-${index + 1}` }) },
  }));
}

async function convert(items: unknown[], batchResolveNames?: (ids: string[]) => Promise<void>) {
  return convertMergeForward("{}", {
    messageId: "root",
    mentions: new Map(),
    mentionsByOpenId: new Map(),
    batchResolveNames,
    fetchSubMessages: async () => items,
    convertMessageContent: async (raw: string) => ({ content: JSON.parse(raw).text, resources: [] }),
  });
}

describe("merge-forward resource limits", () => {
  it("truncates deeply nested trees instead of recursing without bound", async () => {
    const result = await convert(nestedItems(40));
    expect(result.content).toContain("forwarded message tree truncated");
  });

  it("detects cycles in the nested message graph", async () => {
    const items = [
      { message_id: "m1", upper_message_id: "root", msg_type: "merge_forward", sender: { id: "user" }, body: { content: "{}" } },
      { message_id: "root", upper_message_id: "m1", msg_type: "merge_forward", sender: { id: "user" }, body: { content: "{}" } },
    ];
    const result = await convert(items);
    expect(result.content).toContain("forwarded message tree truncated");
  });

  it("caps the number of processed items", async () => {
    let resolvedSenderCount = 0;
    const items = Array.from({ length: 1100 }, (_, index) => ({
      message_id: `m${index}`,
      upper_message_id: "root",
      msg_type: "text",
      create_time: "1",
      sender: { sender_type: "user", id: `user-${index}` },
      body: { content: JSON.stringify({ text: `message-${index}` }) },
    }));
    const result = await convert(items, async (ids) => { resolvedSenderCount = ids.length; });
    expect(result.content).toContain("forwarded message tree truncated");
    expect(result.content).not.toContain("message-1099");
    expect(resolvedSenderCount).toBe(1000);
  });
});
