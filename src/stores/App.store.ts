import { CosmeticStore } from "./Cosmetic.store";
import { CosmeticCreatorStore } from "./CosmeticCreator.store";
import { unregisterDevicePushToken } from "@utils/pushNotifications";
import { Logger } from "@mutualzz/logger";
import {
  type APIClientVersions,
  type APIPrivateUser,
  type APISpacePartial,
  type APIUserSettings,
  type AppMode,
  GatewayCloseCodes,
} from "@mutualzz/types";
import { MOBILE_APP_VERSION } from "@utils/appVersion";
import { isNewerVersion } from "@utils/isNewerVersion";
import { QueryClient } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { secureStorageAdapter } from "@utils/secureStorageAdapter";
import { applyChatFontScale } from "@utils/chatFontScale";
import { applyUiDensity } from "@mutualzz/ui-core";
import { makeAutoObservable, reaction, runInAction } from "mobx";
import type { BotInviteSearch } from "@utils/botInvite";
import { makePersistable } from "mobx-persist-store";
import { AccountStore } from "./Account.store";
import { AccountSettingsStore } from "./AccountSettings.store";
import { ChannelStore } from "./Channel.store";
import { DraftStore } from "./Draft.store";
import { GatewayStore } from "./Gateway.store";
import { MessageQueue } from "./MessageQueue.store";
import { REST } from "./REST.store";
import { SpaceStore } from "./Space.store";
import { ThemeStore } from "./Theme.store";
import { UserStore } from "./User.store";
import { ThemeCreatorStore } from "@stores/ThemeCreator.store";
import { ProfileEditorStore } from "@stores/ProfileEditor.store";
import { NavigationStore } from "@stores/Navigation.store";
import { ExpressionsStore } from "@stores/Expressions.store";
import { ReadStateStore } from "@stores/ReadState.store";
import { RelationshipStore } from "@stores/Relationship.store";
import { LinkResolverStore } from "@stores/LinkResolver.store";
import { PostStore } from "@stores/Post.store";
import { ProfileStore } from "@stores/Profile.store";
import { TypingStore } from "@stores/Typing.store";
import { PresenceStore } from "@stores/Presence.store";
import { CustomStatusStore } from "@stores/CustomStatus.store";
import { MusicPresenceStore } from "@stores/MusicPresence.store";
import { VoiceStore } from "@stores/Voice.store";
import type { Message } from "@stores/objects/Message";
import { VoiceStatesStore } from "@stores/VoiceStates.store";
import { CallStore } from "@stores/Call.store";
import { SoundStore } from "@stores/Sound.store";
import type { User } from "@stores/objects/User";
import { initRemoteGameCatalog } from "@presence/remoteGameCatalog";
import { BridgeChatStore } from "@stores/BridgeChat.store";
import {
  BookmarkStore,
  type InboxStoreDeps,
  NotificationStore,
  ReminderStore,
  ScheduledMessageStore,
} from "@mutualzz/client";
import { CommandStore } from "@stores/Command.store";
import { DialogStore } from "@stores/Dialog.store";
import { InteractionStore } from "@stores/Interaction.store";
import { ToastStore } from "@stores/Toast.store";
import { SpaceNotificationSettingsStore } from "@stores/SpaceNotificationSettings.store";
import { SpaceChannelFollowsStore } from "@stores/SpaceChannelFollows.store";
import { startWidgetSnapshotSync } from "@stores/WidgetSnapshot.sync";
import { publishWidgetSnapshot } from "@utils/widgetSnapshot";
import { unlinkServerWidgets } from "@utils/serverWidgets";
import type { FetchedSpaceMember } from "@stores/SpaceMember.store";

const MEMBER_SWEEP_INTERVAL_MS = 5 * 60_000;
const MUTUAL_SEARCH_DEBOUNCE_MS = 250;

export type ChatPanel = "channels" | "chat" | "members";
export type ChatPanelScope = "spaces" | "@me";

export class AppStore {
  isGatewayReady = false;
  hasBootstrapped = false;
  isAppLoading = true;
  hideSwitcher = false;
  token: string | null = null;
  account: AccountStore | null = null;
  presence = new PresenceStore();
  customStatus = new CustomStatusStore();
  musicPresence = new MusicPresenceStore();
  voice = new VoiceStore(this);
  voiceStates = new VoiceStatesStore(this);
  memberSweepTimer: ReturnType<typeof setInterval> | null = null;
  mutualSearchTimer: ReturnType<typeof setTimeout> | null = null;
  mutualMemberSearchVersion = 0;
  calls = new CallStore(this);
  sounds = new SoundStore(this);
  channels = new ChannelStore(this);
  gateway = new GatewayStore(this);
  drafts = new DraftStore();
  interactions = new InteractionStore(this);
  commands = new CommandStore(this);
  navigation = new NavigationStore(this);
  spaces = new SpaceStore(this);
  queue = new MessageQueue(this);
  themes = new ThemeStore(this);
  themeCreator = new ThemeCreatorStore();
  cosmeticCreator = new CosmeticCreatorStore();
  profileEditor = new ProfileEditorStore();
  rest = new REST();
  users = new UserStore(this);
  expressions = new ExpressionsStore(this);
  cosmetics = new CosmeticStore(this);
  readStates = new ReadStateStore(this);
  spaceNotifications = new SpaceNotificationSettingsStore(this);
  channelFollows = new SpaceChannelFollowsStore(this);
  relationships = new RelationshipStore(this);
  posts = new PostStore(this);
  linkResolver = new LinkResolverStore(this);
  profiles = new ProfileStore(this);
  typing = new TypingStore(this);
  bridgeChat = new BridgeChatStore();
  toasts = new ToastStore();
  dialogs = new DialogStore();
  private readonly inboxDeps: InboxStoreDeps = {
    gateway: () => this.gateway,
    showError: (message) => this.toasts.error(message),
  };
  bookmarks = new BookmarkStore(this.inboxDeps);
  reminders = new ReminderStore(this.inboxDeps);
  scheduledMessages = new ScheduledMessageStore(this.inboxDeps);
  notifications = new NotificationStore(this.inboxDeps);
  settings: AccountSettingsStore | null = null;
  version: string | null = null;
  mode: AppMode | null = null;
  joiningSpace?: APISpacePartial | null = null;
  joiningInviteCode?: string | null = null;
  pendingBotInvite: BotInviteSearch | null = null;
  queryClient: QueryClient;
  memberListVisible = true;
  dontShowLinkWarning = false;
  confirmDeletes = true;
  viewedThreadId: string | null = null;
  chatPanels: Record<ChatPanelScope, ChatPanel> = {
    spaces: "channels",
    "@me": "channels",
  };
  railReordering = false;
  replyingTo: Message | null = null;
  replyMention = true;
  jumpToMessage: { channelId: string; messageId: string } | null = null;
  highlightedMessageId: string | null = null;
  onboardingSpaceId: string | null = null;
  updateRequired = false;

  private readonly logger = new Logger({
    tag: "AppStore",
  });

  constructor() {
    makeAutoObservable(this);

    this.queryClient = new QueryClient();

    makePersistable(this, {
      name: "AppStoreSecure",
      properties: ["token"],
      storage: secureStorageAdapter,
    });

    makePersistable(this, {
      name: "AppStore-Transient",
      properties: ["joiningSpace", "joiningInviteCode", "pendingBotInvite"],
      storage: AsyncStorage,
      expireIn: 15 * 60 * 1000,
      removeOnExpiration: true,
    });

    makePersistable(this, {
      name: "AppStore",
      properties: [
        "memberListVisible",
        "dontShowLinkWarning",
        "confirmDeletes",
        "onboardingSpaceId",
      ],
      storage: AsyncStorage,
    });

    reaction(
      () => this.settings?.chatFontScale ?? 1,
      (scale) => applyChatFontScale(scale),
      { fireImmediately: true },
    );

    reaction(
      () => this.settings?.uiDensity ?? "default",
      (uiDensity) => applyUiDensity(uiDensity),
      { fireImmediately: true },
    );

    void initRemoteGameCatalog();
    startWidgetSnapshotSync(this);
  }

  get isReady() {
    if (this.isAppLoading) return false;
    if (!this.token) return true;
    return this.hasBootstrapped || this.isGatewayReady;
  }

  get needsOnboarding() {
    return (this.settings?.onboardingStep ?? null) !== null;
  }

  setOnboardingSpace(spaceId: string | null) {
    this.onboardingSpaceId = spaceId;
  }

  searchMutualMembers(query: string) {
    const normalizedQuery = query.trim().toLowerCase().slice(0, 32);
    if (this.mutualSearchTimer) clearTimeout(this.mutualSearchTimer);
    this.mutualSearchTimer = null;
    if (!normalizedQuery) return;

    this.mutualSearchTimer = setTimeout(() => {
      this.mutualSearchTimer = null;
      void this.gateway
        .requestSpaceMembers(null, { query: normalizedQuery })
        .then((ack) => {
          if (!ack.ok) return;
          runInAction(() => {
            const membersBySpace = new Map<string, FetchedSpaceMember[]>();
            for (const member of ack.members) {
              const spaceMembers = membersBySpace.get(member.spaceId) ?? [];
              spaceMembers.push(member);
              membersBySpace.set(member.spaceId, spaceMembers);
            }
            for (const [spaceId, members] of membersBySpace)
              this.spaces.get(spaceId)?.members.receive(members);
            this.mutualMemberSearchVersion++;
          });
        });
    }, MUTUAL_SEARCH_DEBOUNCE_MS);
  }

  getSuggestedGroupDMRecipients(): User[] {
    const relationships = new Set(
      this.relationships.all
        .filter((rel) => rel.isFriend)
        .map((rel) => rel.otherUser)
        .filter((user): user is User => !!user),
    );

    const otherUsers = new Set(
      this.channels.dms.flatMap(
        (dm) =>
          dm.recipients?.filter((rcp) => rcp.id !== this.account?.id) ?? [],
      ),
    );

    const mutualSpaceUsers = new Set(
      this.spaces.all.flatMap((space) =>
        space.members.all
          .map((member) => member.user)
          .filter((user): user is User => !!user)
          .filter((user) => user.id !== this.account?.id),
      ),
    );

    return Array.from(
      new Set([...relationships, ...otherUsers, ...mutualSpaceUsers]),
    ).filter((user) => !this.relationships.isBlocked(user.id));
  }

  setConfirmDeletes(value: boolean) {
    this.confirmDeletes = value;
  }

  setDontShowLinkWarning(val: boolean) {
    this.dontShowLinkWarning = val;
  }

  setPendingBotInvite(search: BotInviteSearch | null) {
    this.pendingBotInvite = search;
  }

  setJoining(code?: string | null, space?: APISpacePartial | null) {
    this.joiningSpace = space;
    this.joiningInviteCode = code;
  }

  toggleMemberList() {
    this.memberListVisible = !this.memberListVisible;
  }

  setMemberListVisible(visible: boolean) {
    this.memberListVisible = visible;
  }

  setMode(mode: AppMode) {
    this.mode = mode;
  }

  resetMode() {
    this.mode = null;
  }

  setHideSwitcher(val: boolean) {
    this.hideSwitcher = val;
  }

  get spacesDrawerOpen() {
    return this.chatPanels.spaces === "channels";
  }

  get dmDrawerOpen() {
    return this.chatPanels["@me"] === "channels";
  }

  setViewedThreadId(threadId: string | null) {
    this.viewedThreadId = threadId;
  }

  setChatPanel(scope: ChatPanelScope, panel: ChatPanel) {
    if (panel !== "channels") this.railReordering = false;
    if (this.chatPanels[scope] === panel) return;
    this.chatPanels[scope] = panel;
  }

  setRailReordering(reordering: boolean) {
    this.railReordering = reordering;
  }

  setSpacesDrawerOpen(open: boolean) {
    this.setChatPanel("spaces", open ? "channels" : "chat");
  }

  setDMDrawerOpen(open: boolean) {
    this.setChatPanel("@me", open ? "channels" : "chat");
  }

  setReplyingTo(message: Message | null) {
    this.replyingTo = message;
    this.replyMention = true;
  }

  setReplyMention(val: boolean) {
    this.replyMention = val;
  }

  requestJumpToMessage(channelId: string, messageId: string) {
    this.jumpToMessage = { channelId, messageId };
  }

  clearJumpToMessage() {
    this.jumpToMessage = null;
  }

  setHighlightedMessageId(messageId: string | null) {
    this.highlightedMessageId = messageId;
  }

  setUser(user: APIPrivateUser, settings?: APIUserSettings) {
    if (this.account?.id === user.id) {
      this.account.update(user);
    } else {
      this.account = new AccountStore(user);
    }
    if (settings) {
      const isInitialSettings = !this.settings;
      const pending = this.settings?.getPendingOverrides();
      this.settings?.dispose();
      const next = new AccountSettingsStore(this, settings);
      if (pending) next.applyLocalOverrides(pending);
      this.settings = next;
      this.replyMention = next.replyWithMention;
      if (isInitialSettings) {
        this.memberListVisible = next.defaultMemberListVisible;
      }
    }
  }

  async checkClientVersion() {
    try {
      const { mobile } =
        await this.rest.get<APIClientVersions>("/client-versions");
      const updateRequired =
        mobile.minimum !== null &&
        isNewerVersion(mobile.minimum, MOBILE_APP_VERSION);

      if (!updateRequired) {
        if (this.updateRequired) {
          runInAction(() => {
            this.updateRequired = false;
          });
          void this.gateway.connect();
        }
        return;
      }

      runInAction(() => {
        this.updateRequired = true;
      });

      await this.gateway.disconnect(
        GatewayCloseCodes.NotAuthenticated,
        "update required",
      );
    } catch (error) {
      this.logger.debug("Failed to check the minimum version", error);
    }
  }

  setGatewayReady(ready: boolean) {
    this.isGatewayReady = ready;
    if (ready && this.token) this.hasBootstrapped = true;
  }

  setAppLoading(loading: boolean) {
    this.isAppLoading = loading;
  }

  setToken(token: string) {
    this.token = token;
    this.logger.debug("Token saved to the storage");
  }

  loadToken() {
    if (this.token) {
      this.setToken(this.token);
      this.logger.debug("Token loaded from the storage");
    } else {
      this.logger.warn("No token found in the storage");
      this.setGatewayReady(true);
    }
  }

  startMemberSweep() {
    this.stopMemberSweep();
    this.memberSweepTimer = setInterval(() => {
      for (const space of this.spaces.all) space.sweepMembers();
    }, MEMBER_SWEEP_INTERVAL_MS);
  }

  stopMemberSweep() {
    if (this.memberSweepTimer) clearInterval(this.memberSweepTimer);
    this.memberSweepTimer = null;
  }

  async logout() {
    this.dialogs.dismissAll();
    this.stopMemberSweep();
    await unregisterDevicePushToken(this.rest).catch(() => undefined);

    try {
      await this.rest.post("auth/logout");
    } catch {
      // ignore
    }

    try {
      await this.voice.leave();
    } catch {
      // ignore
    }

    void this.gateway.disconnect();

    this.token = null;
    this.isAppLoading = false;
    this.isGatewayReady = true;
    this.hasBootstrapped = false;
    this.account = null;
    this.onboardingSpaceId = null;
    if (this.settings) this.settings.dispose();
    this.settings = null;

    applyChatFontScale(1);
    applyUiDensity("default");

    this.rest.setToken(null);
    this.themes.reset();
    this.expressions.clear();
    this.cosmetics.clear();
    this.readStates.clear();
    this.spaceNotifications.clear();
    this.channelFollows.clear();
    this.relationships.clear();
    this.presence.clear();
    this.customStatus.clear();
    this.voice.clear();
    this.voiceStates.clear();
    this.spaces.clear();
    this.channels.clear();
    this.users.clear();
    this.queue.clear();
    this.interactions.clear();
    this.commands.clear();
    this.typing.clear();
    this.navigation.clear();
    this.profiles.clear();
    this.posts.clear();
    this.linkResolver.clear();
    this.bookmarks.clear();
    this.reminders.clear();
    this.scheduledMessages.clear();
    this.notifications.clear();
    this.drafts.clear();
    this.bridgeChat.clearAll();
    this.replyingTo = null;
    this.jumpToMessage = null;
    this.highlightedMessageId = null;
    this.mode = null;
    this.chatPanels = { spaces: "channels", "@me": "channels" };
    this.railReordering = false;
    publishWidgetSnapshot(this);
    unlinkServerWidgets();
    void this.queryClient.cancelQueries();
    this.queryClient.clear();
    secureStorageAdapter.clear();
  }

  async loadSettings() {
    if (this.settings) this.settings.startSyncing();
    this.loadToken();
    this.setAppLoading(false);
  }
}
