const JXL_TYPE = "image/jxl";

export const isJxl = (type: string, name: string) =>
  type === JXL_TYPE || /\.jxl$/i.test(name);

export const withJxlType = (type: string, name: string) =>
  isJxl(type, name) ? JXL_TYPE : type;

export const canPreviewImage = (type: string) =>
  type.startsWith("image/") && type !== JXL_TYPE;
