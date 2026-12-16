import { Screen } from "@components/Screen/Screen";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { SettingsHeader } from "@components/UserSettings/SettingsHeader";
import { SettingsIconTile } from "@components/UserSettings/SettingsIconTile";
import { SettingsIdentityCard } from "@components/UserSettings/SettingsIdentityCard";
import {
  userSettingsCategories,
  userSettingsFooterLinks,
} from "@components/UserSettings/userSettingsPages";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { LifebuoyIcon, ShieldIcon, SignOutIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Linking, ScrollView, StyleSheet, View } from "react-native";

const IDENTITY_AVATAR_SIZE = 44;

const SettingsIndex = () => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();
  const { navigate } = useAppNavigation();
  const account = app.account;

  if (!account) return null;

  const openLink = (url: string) => {
    Linking.openURL(url).catch(() => undefined);
  };

  return (
    <Screen style={styles.screen}>
      <SettingsHeader title={t("title")} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <SettingsIdentityCard
          icon={<UserAvatar user={account} size={IDENTITY_AVATAR_SIZE} />}
          title={account.displayName}
          titleNameStyle={
            app.users.get(account.id)?.displayNameStyle ??
            account.displayNameStyle
          }
          titleUserId={account.id}
          subtitle={`@${account.username}`}
          accentColor={account.accentColor}
          onPress={() => navigate("/settings/profile")}
        />
        <SheetSections>
          {userSettingsCategories.map((category) => (
            <SheetSection key={category.id} label={t(category.titleKey)}>
              {category.pages.map((page) => (
                <SheetRow
                  key={page.id}
                  label={t(page.titleKey)}
                  start={<SettingsIconTile Icon={page.Icon} />}
                  caret
                  onPress={() => navigate(page.href)}
                />
              ))}
            </SheetSection>
          ))}
          <SheetSection>
            <SheetRow
              label={t("helpAndSupport")}
              start={<SettingsIconTile Icon={LifebuoyIcon} />}
              caret
              onPress={() => navigate("/settings/support")}
            />
            {account.isStaff && (
              <SheetRow
                label={t("staffPanel")}
                start={<SettingsIconTile Icon={ShieldIcon} />}
                caret
                onPress={() => navigate("/staff")}
              />
            )}
            <SheetRow
              label={t("logOut")}
              start={<SettingsIconTile Icon={SignOutIcon} danger />}
              danger
              onPress={() => void app.logout()}
            />
          </SheetSection>
        </SheetSections>
        <View style={styles.links}>
          {userSettingsFooterLinks.map((footerLink) => (
            <Typography
              key={footerLink.url}
              level="body-xs"
              accessibilityRole="link"
              style={{ color: theme.colors.info }}
              onPress={() => openLink(footerLink.url)}
            >
              {t(footerLink.labelKey)}
            </Typography>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
};

export default observer(SettingsIndex);

const styles = StyleSheet.create({
  screen: {
    flexDirection: "column",
    alignItems: "stretch",
    borderTopWidth: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 32,
    gap: 16,
  },
  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 10,
    rowGap: 4,
    paddingHorizontal: 4,
  },
});
