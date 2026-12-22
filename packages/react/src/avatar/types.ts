import type { DataValues, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/avatar";
import type { Avatar, AvatarFallback, AvatarImage } from "@ui-sdk/react/avatar";
import type { ComponentProps } from "react";
import type { Classed } from "../classes.ts";

type AvatarSpecProps = SpecProps<typeof spec>;

export type AvatarSize = NonNullable<AvatarSpecProps["size"]>;

export type AvatarPresence = NonNullable<DataValues<(typeof spec)["data"]>["presence"]>;

export type AvatarRootProps = AvatarSpecProps &
  Classed<Omit<ComponentProps<typeof Avatar>, keyof AvatarSpecProps>>;

export type AvatarImageProps = Classed<ComponentProps<typeof AvatarImage>>;

export type AvatarFallbackProps = Classed<ComponentProps<typeof AvatarFallback>>;

export interface AvatarProps extends Omit<AvatarRootProps, "children"> {
  name: string;
  src?: string | undefined;
  presence?: AvatarPresence;
}
