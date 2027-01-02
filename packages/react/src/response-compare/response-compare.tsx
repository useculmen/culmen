"use client";

import { responseCompareMessages, type ComparedResponse } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { useState } from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type { ResponseCompareProps } from "./types.ts";

export function ResponseCompare<Response extends ComparedResponse>({
  responses,
  children,
  primary,
  onPrimaryChange,
  className,
  ...rest
}: ResponseCompareProps<Response>) {
  const { t } = useMessages(responseCompareMessages);
  const [picked, setPicked] = useState<string>();
  const shown =
    [picked, primary].find((id) => responses.some((response) => response.id === id)) ??
    responses[0]?.id;
  return (
    <div {...rest} className={classes("culmen-response-compare", className)} role="group">
      {responses.length > 1 && (
        <div
          className="culmen-response-compare__switch"
          role="group"
          aria-label={t("responseCompare.switch")}
        >
          {responses.map(({ id, label }) => (
            <button
              key={id}
              className="culmen-response-compare__choice"
              type="button"
              aria-pressed={shown === id}
              onClick={() => setPicked(id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="culmen-response-compare__responses">
        {responses.map((response) => {
          const { id, label, description } = response;
          const isPrimary = primary === id;
          const action = t(isPrimary ? "responseCompare.used" : "responseCompare.use");
          return (
            <div
              key={id}
              className="culmen-response-compare__response"
              role="group"
              aria-label={label}
              data-shown={shown === id ? "" : undefined}
              data-primary={isPrimary ? "" : undefined}
            >
              <div className="culmen-response-compare__header">
                <span className="culmen-response-compare__name">{label}</span>
                {description && (
                  <span className="culmen-response-compare__description">{description}</span>
                )}
                {onPrimaryChange && (
                  <Button
                    className="culmen-response-compare__use"
                    variant="ghost"
                    size="sm"
                    aria-pressed={isPrimary}
                    aria-label={t("responseCompare.useNamed", { action, name: label })}
                    onClick={(event) =>
                      onPrimaryChange(
                        isPrimary ? null : id,
                        changeFrom("item-press", event.nativeEvent),
                      )
                    }
                  >
                    {action}
                  </Button>
                )}
              </div>
              <div className="culmen-response-compare__body">{children(response)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
