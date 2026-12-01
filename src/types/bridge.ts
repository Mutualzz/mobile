export interface BridgeServerSettings {
  inventorySync: boolean;
  remoteModeration: boolean;
  remoteInventoryEdit: boolean;
  banCommand: string;
  unbanCommand: string;
}

import type { BridgeServerStatus } from "@mutualzz/client";

export interface BridgeSummary {
  id: string;
  name: string;
  spaceId?: string;
  status: number;
  role?: "admin" | "member";
  createdAt?: string;
  hubConnected?: boolean;
  onlineCount?: number;
  unread?: boolean;
  lastMessageId?: string | null;
  lastAckedId?: string | null;
}

export interface PluginConfig {
  hubUrl: string;
  token: string;
  serverId: string;
}

export type BridgeDetail = BridgeSummary & {
  spaceId?: string;
  hubConnected: boolean;
  connectedServers: string[];
  servers: {
    id: string;
    serverId: string;
    displayName: string;
    lastSeenAt?: string | null;
    ownToken?: boolean;
    settings?: BridgeServerSettings;
  }[];
  discordBindings: {
    id: string;
    serverId: string;
    guildId: string;
    channelId: string;
    guildName?: string | null;
    channelName?: string | null;
    hasWebhook: boolean;
  }[];
  voiceBindings: {
    id: string;
    serverId: string;
    name: string;
    spaceId: string;
    channelId: string;
  }[];
  tokens: {
    id: string;
    name: string;
    tokenPrefix: string;
    lastUsedAt: string | null;
    createdAt: string;
  }[];
  serverStatuses?: BridgeServerStatus[];
  moderationServers?: string[];
  onlinePlayers?: {
    uuid: string;
    name: string;
    serverId: string;
    linkedUser?: {
      id: string;
      username: string;
      globalName?: string | null;
      avatar?: string | null;
    } | null;
  }[];
};

export interface MinecraftLink {
  minecraftUuid: string;
  minecraftName: string;
  discordId: string | null;
  createdAt: string;
}

export interface CreatedBridgeResult {
  id: string;
  name: string;
  pluginConfig: PluginConfig;
}

export const sanitizeServerId = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9_-]/g, "");

export const isDiscordSnowflake = (value: string) =>
  /^\d{17,20}$/.test(value.trim());

export const pluginConfigYaml = (config: PluginConfig) =>
  `hubUrl: ${config.hubUrl}\ntoken: ${config.token}\nserverId: ${config.serverId}\n`;

export const pluginConfigTemplateYaml = (serverId: string) =>
  `hubUrl: ws://localhost:3015\ntoken: YOUR_TOKEN_HERE\nserverId: ${serverId || "my-server"}\n`;
