import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { SpaceGameIcon } from "@components/Space/SpaceGameIcon";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { formatColor } from "@mutualzz/ui-core";
import { Box, InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import { SPACE_GAME_LIMIT } from "@mutualzz/validators";
import {
  findOfficialGameById,
  getOfficialGameCatalog,
} from "@presence/remoteGameCatalog";
import { PlusIcon, XIcon } from "phosphor-react-native";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { SpaceProfileField } from "./SpaceProfileField";

const SEARCH_RESULT_LIMIT = 20;
const TILE_ICON_SIZE = 36;

interface GamePickerProps {
  selectedIds: string[];
  onPick: (gameId: string) => void;
}

const GamePickerPage = ({ selectedIds, onPick }: GamePickerProps) => {
  const { t } = useTranslation("space");
  const page = useSheetPage();
  const [query, setQuery] = useState("");
  const trimmedQuery = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!trimmedQuery) return [];
    const selected = new Set(selectedIds);
    return getOfficialGameCatalog()
      .filter(
        (game) =>
          !selected.has(game.id) &&
          game.name.toLowerCase().includes(trimmedQuery),
      )
      .sort(
        (first, second) =>
          Number(!first.name.toLowerCase().startsWith(trimmedQuery)) -
            Number(!second.name.toLowerCase().startsWith(trimmedQuery)) ||
          first.name.localeCompare(second.name),
      )
      .slice(0, SEARCH_RESULT_LIMIT);
  }, [trimmedQuery, selectedIds]);

  return (
    <SheetPage>
      <Box gap={3} pb={2}>
        <InputDefault
          fullWidth
          autoFocus
          value={query}
          onChangeText={setQuery}
          placeholder={t("profile.gameSearchPlaceholder")}
          autoCorrect={false}
        />
        {trimmedQuery && results.length === 0 ? (
          <Typography
            level="body-sm"
            textColor="muted"
            style={{ textAlign: "center" }}
          >
            {t("profile.noGamesFound")}
          </Typography>
        ) : null}
        {results.length > 0 ? (
          <SheetSection>
            {results.map((game) => (
              <SheetRow
                key={game.id}
                label={game.name}
                start={<SpaceGameIcon gameId={game.id} size={28} />}
                onPress={() => {
                  onPick(game.id);
                  void page.close();
                }}
              />
            ))}
          </SheetSection>
        ) : null}
      </Box>
    </SheetPage>
  );
};

interface Props {
  gameIds: string[];
  onChange: (gameIds: string[]) => void;
  disabled?: boolean;
}

export const SpaceGamesField = ({ gameIds, onChange, disabled }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const { show } = useSheet();
  const isFull = gameIds.length >= SPACE_GAME_LIMIT;

  const openPicker = () =>
    show(
      <GamePickerPage
        selectedIds={gameIds}
        onPick={(gameId) => onChange([...gameIds, gameId])}
      />,
      { key: "space-game-picker", title: t("profile.addGame"), size: "tall" },
    );

  return (
    <SpaceProfileField
      label={t("profile.games")}
      description={t("profile.gamesHint")}
      count={{ value: gameIds.length, max: SPACE_GAME_LIMIT }}
    >
      {gameIds.length > 0 ? (
        <Box gap={1.5}>
          {gameIds.map((gameId) => {
            const name = findOfficialGameById(gameId)?.name ?? gameId;
            return (
              <Box
                key={gameId}
                flexDirection="row"
                alignItems="center"
                gap={2}
                p={1.5}
                style={{
                  borderRadius: 10,
                  backgroundColor: formatColor(theme.colors.neutral, {
                    alpha: 6,
                    format: "hexa",
                  }),
                }}
              >
                <SpaceGameIcon gameId={gameId} size={TILE_ICON_SIZE} />
                <Typography
                  level="body-sm"
                  weight={600}
                  numberOfLines={1}
                  style={{ flex: 1, minWidth: 0 }}
                >
                  {name}
                </Typography>
                <IconButton
                  padding={8}
                  size={12}
                  variant="plain"
                  color="neutral"
                  accessibilityLabel={t("profile.removeGame", { name })}
                  onPress={() =>
                    onChange(gameIds.filter((selected) => selected !== gameId))
                  }
                  disabled={disabled}
                  style={{ borderRadius: 9999 }}
                >
                  <XIcon weight="bold" />
                </IconButton>
              </Box>
            );
          })}
        </Box>
      ) : null}
      <Box flexDirection="row">
        <Button
          size="sm"
          variant="soft"
          color="neutral"
          startDecorator={<PlusIcon size={16} weight="bold" />}
          onPress={openPicker}
          disabled={disabled || isFull}
        >
          {t("profile.addGame")}
        </Button>
      </Box>
    </SpaceProfileField>
  );
};
