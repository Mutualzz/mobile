import type { Snowflake } from "@mutualzz/types";
import { createContext, useContext } from "react";

export const MarkdownChannelContext = createContext<
  Snowflake | null | undefined
>(null);

export const useMarkdownChannelId = () => useContext(MarkdownChannelContext);
