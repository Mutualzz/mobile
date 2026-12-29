import { Box, Button, Typography, useTheme } from "@mutualzz/ui-native";
import {
  formatBytes,
  MAX_ATTACHMENT_SIZE,
  resolvePickedAttachmentName,
} from "@utils/attachments";
import { withJxlType } from "@utils/jxl";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { ImageIcon, UploadSimpleIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  allowsMedia,
  type FileRule,
  isAllowedFile,
  isMediaKind,
  type PickedFile,
  pickerTypesFor,
} from "./botModalAnswers";

const mediaTypesFor = ({ fileTypes }: FileRule): ImagePicker.MediaType[] => {
  const types: ImagePicker.MediaType[] = [];
  if (!fileTypes || fileTypes.includes("image")) types.push("images");
  if (!fileTypes || fileTypes.includes("video")) types.push("videos");
  return types;
};

interface Props {
  rule: FileRule;
  files: PickedFile[];
  maxValues: number;
  chooseLabel: string;
  onChange: (files: PickedFile[]) => void;
}

export const FilePicker = ({
  rule,
  files,
  maxValues,
  chooseLabel,
  onChange,
}: Props) => {
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const { theme } = useTheme();
  const [problem, setProblem] = useState<string | null>(null);
  const remaining = maxValues - files.length;

  const findProblem = (file: PickedFile) => {
    if (!isAllowedFile(rule, file))
      return t("commands.problems.fileType", {
        value: rule.fileTypes
          ?.map((fileType) =>
            isMediaKind(fileType)
              ? t(`commands.fileKinds.${fileType}`)
              : fileType,
          )
          .join(", "),
      });
    return (file.size ?? 0) > MAX_ATTACHMENT_SIZE
      ? t("commands.problems.fileTooBig", {
          value: formatBytes(MAX_ATTACHMENT_SIZE),
        })
      : null;
  };

  const addFiles = (added: PickedFile[]) => {
    const problems = added.map(findProblem);
    const allowed = added.filter((_file, index) => !problems[index]);

    setProblem(problems.find((found) => found !== null) ?? null);
    if (allowed.length > 0)
      onChange([...files, ...allowed].slice(0, maxValues));
  };

  const pickPhotos = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: mediaTypesFor(rule),
      allowsMultipleSelection: remaining > 1,
      selectionLimit: remaining,
      quality: 1,
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });
    if (result.canceled) return;

    addFiles(
      result.assets.map((asset) => {
        const isVideo = asset.type === "video";
        const type = asset.mimeType ?? (isVideo ? "video/mp4" : "image/jpeg");
        const name = resolvePickedAttachmentName(asset.fileName, type, isVideo);
        return {
          uri: asset.uri,
          name,
          type: withJxlType(type, name),
          size: asset.fileSize,
        };
      }),
    );
  };

  const pickFiles = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: pickerTypesFor(rule),
      multiple: remaining > 1,
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;

    addFiles(
      result.assets.map(({ uri, name, mimeType, size }) => ({
        uri,
        name,
        type: withJxlType(mimeType ?? "application/octet-stream", name),
        size,
      })),
    );
  };

  return (
    <Box gap={1.5}>
      {files.map((file, index) => (
        <Box
          key={`${file.uri}-${index}`}
          flexDirection="row"
          alignItems="center"
          gap={2}
        >
          <Typography level="body-sm" truncate="single" style={{ flex: 1 }}>
            {file.name}
          </Typography>
          {file.size !== undefined && (
            <Typography level="body-xs" textColor="muted">
              {formatBytes(file.size)}
            </Typography>
          )}
          <Button
            size="sm"
            variant="plain"
            color="danger"
            accessibilityLabel={`${tCommon("remove")} ${file.name}`}
            onPress={() =>
              onChange(files.filter((_file, position) => position !== index))
            }
          >
            {tCommon("remove")}
          </Button>
        </Box>
      ))}
      <Box flexDirection="row" flexWrap="wrap" gap={1.5}>
        {allowsMedia(rule) && (
          <Button
            size="sm"
            variant="outlined"
            color="neutral"
            disabled={remaining <= 0}
            startDecorator={<ImageIcon weight="fill" />}
            onPress={() => void pickPhotos()}
          >
            {t("scheduledMessages.uploadPhotos")}
          </Button>
        )}
        <Button
          size="sm"
          variant="outlined"
          color="neutral"
          disabled={remaining <= 0}
          startDecorator={<UploadSimpleIcon weight="bold" />}
          onPress={() => void pickFiles()}
        >
          {chooseLabel}
        </Button>
      </Box>
      {problem && (
        <Typography
          accessibilityRole="alert"
          level="body-sm"
          textColor={theme.colors.danger}
        >
          {problem}
        </Typography>
      )}
    </Box>
  );
};
