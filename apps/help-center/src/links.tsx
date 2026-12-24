import { ButtonLink } from "@culmen/react/button-link";
import { Link } from "@culmen/react/link";
import { createLink } from "@tanstack/react-router";

export const PageLink = createLink(Link);

export const PageButton = createLink(ButtonLink);
