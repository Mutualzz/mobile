import { Fragment, type ReactNode } from "react";

export const nameToken = (index: number) => `⁣${index}⁣`;

const TOKEN_PATTERN = /⁣(\d+)⁣/;

export const interpolateNodes = (
  template: string,
  nodes: ReactNode[],
  renderText: (text: string) => ReactNode = (text) => text,
) =>
  template
    .split(TOKEN_PATTERN)
    .map((part, index) =>
      index % 2 === 1 ? (
        <Fragment key={index}>{nodes[Number(part)]}</Fragment>
      ) : (
        <Fragment key={index}>{part ? renderText(part) : null}</Fragment>
      ),
    );
