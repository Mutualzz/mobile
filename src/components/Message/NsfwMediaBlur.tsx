import type { PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import { SafetyReviewCover } from "./SafetyReviewCover";

type Props = PropsWithChildren<{
  active?: boolean;
  borderRadius?: number;
}>;

export const NsfwMediaBlur = ({ active, borderRadius, children }: Props) => {
  const { t } = useTranslation("chat");

  if (!active) return <>{children}</>;

  return (
    <SafetyReviewCover
      borderRadius={borderRadius}
      label={t("nsfwMedia.label")}
      labelColor="danger"
    >
      {children}
    </SafetyReviewCover>
  );
};
