import type { APISpaceDiscoveryRequirement } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { CheckCircleIcon, XCircleIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

interface Props {
  requirements: APISpaceDiscoveryRequirement[];
}

export const DiscoveryRequirementList = ({ requirements }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();

  return (
    <Box gap={1}>
      {requirements.map((requirement) => {
        const RequirementIcon = requirement.met ? CheckCircleIcon : XCircleIcon;
        const showProgress =
          !requirement.met &&
          requirement.current != null &&
          requirement.required != null;

        return (
          <Box
            key={requirement.key}
            flexDirection="row"
            alignItems="center"
            gap={1}
          >
            <RequirementIcon
              size={18}
              weight="fill"
              color={
                requirement.met ? theme.colors.success : theme.colors.danger
              }
            />
            <Typography level="body-sm" style={{ flexShrink: 1 }}>
              {t(`discovery.requirements.${requirement.key}`, {
                count: requirement.required ?? 0,
              })}
              {showProgress
                ? ` ${t("discovery.progress", {
                    current: requirement.current,
                    required: requirement.required,
                  })}`
                : ""}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
};
