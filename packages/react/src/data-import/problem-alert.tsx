"use client";

import { useId, type ReactNode } from "react";
import { Actions, Root, Title } from "../alert/alert.tsx";
import { Button } from "../button/button.tsx";
import { useImport } from "./context.ts";

export function ProblemAlert({
  title,
  onRetry,
  children,
}: {
  title: string | undefined;
  onRetry?: (() => void) | undefined;
  children?: ReactNode;
}) {
  const { t, isDisabled } = useImport();
  const id = useId();
  return (
    <Root
      className="culmen-data-import__missing"
      variant="danger"
      role="group"
      aria-labelledby={id}
      tabIndex={-1}
    >
      <Title id={id}>{title}</Title>
      {children}
      {onRetry && (
        <Actions>
          <Button
            className="culmen-data-import__retry"
            size="sm"
            variant="outline"
            disabled={isDisabled}
            onClick={onRetry}
          >
            {t("dataImport.retry")}
          </Button>
        </Actions>
      )}
    </Root>
  );
}
