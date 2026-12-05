import { Button } from "@components/Button";
import { Typography } from "@mutualzz/ui-native";
import { type PropsWithChildren, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { useOnboarding } from "./Onboarding.context";

interface Props extends PropsWithChildren {
  title: string;
  description?: string;
  canSave?: boolean;
  scrollable?: boolean;
  onSave?: () => Promise<boolean>;
}

export const OnboardingStepLayout = ({
  title,
  description,
  canSave = true,
  scrollable = true,
  onSave,
  children,
}: Props) => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const { isFirstStep, isLastStep, isMoving, goBack, goNext } = useOnboarding();
  const [isSaving, setIsSaving] = useState(false);
  const isBusy = isSaving || isMoving;

  const handleNext = async () => {
    if (isBusy || !canSave) return;
    if (onSave) {
      setIsSaving(true);
      const saved = await onSave().catch(() => false);
      setIsSaving(false);
      if (!saved) return;
    }
    goNext();
  };

  const body = (
    <>
      {description ? (
        <Typography level="body-md">{description}</Typography>
      ) : null}
      {children}
    </>
  );

  return (
    <View style={styles.container} accessibilityLabel={title}>
      {scrollable ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {body}
        </ScrollView>
      ) : (
        <View style={styles.flex}>
          {description ? (
            <View style={styles.description}>
              <Typography level="body-md">{description}</Typography>
            </View>
          ) : null}
          {children}
        </View>
      )}
      <View style={styles.actions}>
        {isFirstStep ? (
          <View />
        ) : (
          <Button variant="plain" disabled={isBusy} onPress={goBack}>
            {tCommon("back")}
          </Button>
        )}
        <View style={styles.trailing}>
          <Button variant="plain" disabled={isBusy} onPress={goNext}>
            {t("onboarding.skip")}
          </Button>
          <Button
            color="primary"
            variant="solid"
            loading={isBusy}
            disabled={isBusy || !canSave}
            onPress={() => void handleNext()}
          >
            {isLastStep ? tCommon("finish") : t("onboarding.next")}
          </Button>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: 20,
    gap: 20,
  },
  description: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  trailing: {
    flexDirection: "row",
    gap: 8,
  },
});
