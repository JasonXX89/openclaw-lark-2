/** Compatibility types for the OpenClaw Plugin SDK barrel removed from package exports. */
declare module 'openclaw/plugin-sdk' {
    export type ChannelMessageActionAdapter = import('openclaw/plugin-sdk/channel-contract').ChannelMessageActionAdapter;
    export type ChannelPlugin<TAccount = unknown> = import('openclaw/plugin-sdk/core').ChannelPlugin<TAccount>;
    export type ClawdbotConfig = import('openclaw/plugin-sdk/core').OpenClawConfig;
    export type OpenClawConfig = import('openclaw/plugin-sdk/core').OpenClawConfig;
    export type OpenClawPluginApi = import('openclaw/plugin-sdk/core').OpenClawPluginApi;
    export type PluginRuntime = import('openclaw/plugin-sdk/core').PluginRuntime;
    export type ReplyPayload = import('openclaw/plugin-sdk/core').ReplyPayload;
    export type RuntimeEnv = import('openclaw/plugin-sdk/runtime').RuntimeEnv;
    export type WizardPrompter = import('openclaw/plugin-sdk/core').WizardPrompter;
}
