import { SheetRow } from "@components/Sheet/SheetRow";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import type { APICosmeticSpec, Snowflake } from "@mutualzz/types";
import { Box, Divider } from "@mutualzz/ui-native";
import {
  CREATOR_COSMETIC_KINDS,
  type CreatorCosmeticKind,
} from "@stores/CosmeticCreator.store";
import { observer } from "mobx-react-lite";
import { Fragment, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { CosmeticRow } from "./CosmeticRow";
import { useEquippedState } from "./useCosmetics";

const EMPTY_SPEC: APICosmeticSpec = { layers: [] };

const KIND_LABEL_KEYS = {
  decoration: "profile.inspector.appearance.avatarDecoration",
  nameplate: "profile.inspector.appearance.nameplate",
  profileEffect: "profile.inspector.appearance.profileEffect",
  profileFrame: "profile.inspector.appearance.profileFrame",
} as const;

export const useOpenCosmeticCreator = (spaceId: Snowflake | null) => {
  const app = useAppStore();
  const { navigate } = useAppNavigation();

  return useCallback(
    (kind?: CreatorCosmeticKind) => {
      app.cosmeticCreator.setSpaceId(spaceId);
      if (kind) app.cosmeticCreator.setKind(kind);
      navigate("/settings/cosmetic-creator");
    },
    [app, navigate, spaceId],
  );
};

const EquippedCosmeticRow = observer(
  ({
    kind,
    spaceId,
    onOpen,
  }: {
    kind: CreatorCosmeticKind;
    spaceId: Snowflake | null;
    onOpen: (kind: CreatorCosmeticKind) => void;
  }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const equipped = useEquippedState(kind, spaceId);
    const cosmetic = equipped.effectiveId
      ? app.cosmetics.get(equipped.effectiveId)
      : null;

    return (
      <CosmeticRow
        grouped
        kind={kind}
        name={t(KIND_LABEL_KEYS[kind])}
        detail={cosmetic?.name ?? t(`cosmeticCreator.kindText.${kind}.none`)}
        spec={cosmetic?.spec ?? EMPTY_SPEC}
        selected={false}
        onSelect={() => onOpen(kind)}
      />
    );
  },
);

export const CosmeticsField = ({ spaceId }: { spaceId: Snowflake | null }) => {
  const { t } = useTranslation("settings");
  const openCosmeticCreator = useOpenCosmeticCreator(spaceId);

  return (
    <Box>
      {CREATOR_COSMETIC_KINDS.map((kind) => (
        <Fragment key={kind}>
          <EquippedCosmeticRow
            kind={kind}
            spaceId={spaceId}
            onOpen={openCosmeticCreator}
          />
          <Divider lineColor="muted" style={{ opacity: 0.25 }} />
        </Fragment>
      ))}
      <SheetRow
        label={t("profile.inspector.appearance.openCosmeticCreator")}
        caret
        onPress={() => openCosmeticCreator()}
      />
    </Box>
  );
};
