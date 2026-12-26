import type { InjectedTagProps, TagName, TagProps } from "@internal/docs-content/vocabulary";
import type { ComponentType, ReactNode } from "react";

type Injected<Name extends TagName> = Name extends keyof InjectedTagProps ? InjectedTagProps[Name] : unknown;

/**
 * One component for each of the named tags, typed so `tsc` fails on a missing tag or a prop the vocabulary does not
 * declare.
 *
 * @since 0.0.1
 */
export type TagComponents<Names extends TagName> = {
  readonly [Name in Names]: ComponentType<TagProps<Name> & Injected<Name> & { readonly children?: ReactNode }>;
};
