import type { NavFolder, NavNode } from "@internal/docs-content/manifest";
import { useLocation } from "@tanstack/react-router";
import type { JSX } from "react";

import { API_PATH, apiPageList } from "#data/api-loader";
import { COMMAND_GROUPS, commandList, isCommandPath } from "#data/command-loader";
import { COMMANDS_PATH } from "#data/command-paths";
import { useDocs } from "#data/docs-context";
import { pageLabel } from "#data/page-kind";
import { isPresetPath, presetList } from "#data/preset-loader";
import { PRESETS_PATH } from "#data/preset-paths";
import { useMessages } from "#messages/context";
import { englishLang } from "#messages/languages";
import type { Messages } from "#messages/table";
import { SiteLink } from "#parts/site-link";
import { isInSection } from "#site/site-config";

/**
 * An entry of a sidebar navigation. Its focus ring sits inside the row, clear of the rows above and below.
 *
 * @since 0.0.1
 */
export const SIDEBAR_LINK_CLASS =
  "flex min-h-8 items-center gap-2 rounded-md px-2 py-1.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium aria-[current=page]:text-sidebar-accent-foreground";

/** A page the nav links; `lang` is the language of its title, where it is not the shell's. */
interface NavLink {
  readonly lang?: string | undefined;
  readonly title: string;
  readonly url: string;
}

/**
 * One block of the nav: an optional heading and the pages under it; `lang` is the language of them all, where it is not
 * the shell's.
 */
interface NavGroup {
  readonly lang?: string | undefined;
  readonly links: ReadonlyArray<NavLink>;
  readonly title?: string | undefined;
}

function containsUrl(node: NavNode, pathname: string): boolean {
  return node.type === "page"
    ? node.url === pathname
    : node.url === pathname || node.children.some((child) => containsUrl(child, pathname));
}

/**
 * Flattens `nodes` into groups: loose pages first in one untitled group, then one titled group per folder, a nested
 * folder's pages under its own heading.
 */
function groupsOf(nodes: ReadonlyArray<NavNode>, messages: Messages): Array<NavGroup> {
  const loose: Array<NavLink> = [];
  const folders: Array<NavGroup> = [];

  for (const node of nodes) {
    if (node.type === "page") {
      loose.push({ lang: node.lang, title: pageLabel(node), url: node.url });
    } else {
      const [own, ...nested] = groupsOf(node.children, messages);
      const links = own?.title === undefined ? (own?.links ?? []) : [];
      const index = node.url === undefined ? [] : [{ title: messages.nav.overview(node.title), url: node.url }];

      if (index.length + links.length > 0) {
        folders.push({ links: [...index, ...links], title: node.title });
      }

      folders.push(...(own?.title === undefined ? nested : [own, ...nested]));
    }
  }

  return loose.length > 0 ? [{ links: loose }, ...folders] : folders;
}

/**
 * The groups the nav shows at `pathname`: the tree of the top-level folder (a package-bar tab such as Guides) the page
 * is in, led by that folder's own page ("All guides") when it has one; elsewhere, the whole tree.
 *
 * @since 0.0.1
 */
export function navGroups(tree: ReadonlyArray<NavNode>, pathname: string, messages: Messages): Array<NavGroup> {
  const nodes = tree.filter((node) => node.type === "folder" || node.url !== "/");
  const branch = nodes.find((node): node is NavFolder => node.type === "folder" && containsUrl(node, pathname));

  if (branch === undefined) {
    return groupsOf(nodes, messages);
  }

  const groups = groupsOf(branch.children, messages);

  return branch.url === undefined
    ? groups
    : [{ links: [{ title: messages.nav.all(branch.title), url: branch.url }] }, ...groups];
}

/** The API tab's groups: the overview, then each category's pages in outline order. */
function apiNavGroups({ language, nav }: Messages): Array<NavGroup> {
  const lang = englishLang(language);
  const groups: Array<NavGroup> = [{ links: [{ title: nav.apiOverview, url: API_PATH }] }];

  for (const page of apiPageList()) {
    const last = groups.at(-1);

    if (last?.title === page.category) {
      groups[groups.length - 1] = { ...last, links: [...last.links, { title: page.title, url: page.url }] };
    } else {
      groups.push({ lang, links: [{ title: page.title, url: page.url }], title: page.category });
    }
  }

  return groups;
}

/**
 * The Commands tab's groups: the index, then each group's commands in reference order.
 *
 * @since 0.0.1
 */
export function commandNavGroups({ language, nav }: Messages): Array<NavGroup> {
  const commands = commandList();
  const lang = englishLang(language);

  return [
    { links: [{ title: nav.allCommands, url: COMMANDS_PATH }] },
    ...COMMAND_GROUPS.map((group) => ({
      lang,
      links: commands
        .filter((command) => command.group === group.id)
        .map((command) => ({ title: command.name, url: command.url })),
      title: group.title,
    })).filter((group) => group.links.length > 0),
  ];
}

/**
 * The Presets tab's groups: the index, then the presets, then the build overlays, each in reference order.
 *
 * @since 0.0.1
 */
export function presetNavGroups({ nav }: Messages): Array<NavGroup> {
  const presets = presetList();
  const links = (overlay: boolean) =>
    presets
      .filter((preset) => (preset.overlays !== undefined) === overlay)
      .map((preset) => ({ title: preset.name, url: preset.url }));

  return [
    { links: [{ title: nav.allPresets, url: PRESETS_PATH }] },
    ...[
      { links: links(false), title: nav.presets },
      { links: links(true), title: nav.overlays },
    ].filter((group) => group.links.length > 0),
  ];
}

/**
 * Props for {@link DocsNav}.
 *
 * @since 0.0.1
 */
export interface DocsNavProps {
  readonly className?: string | undefined;
  /** Closes a containing sheet after a link is followed. */
  readonly onNavigate?: (() => void) | undefined;
}

/**
 * The docs tree from `meta.json` for the tab the reader is in, its folders as sentence-case headings; the site's home
 * page is left out, as the package bar's Overview tab already links it.
 *
 * @since 0.0.1
 */
export function DocsNav({ className, onNavigate }: DocsNavProps): JSX.Element | null {
  const { pathname } = useLocation();
  const messages = useMessages();
  const { manifest } = useDocs();
  const groups = isInSection(API_PATH, pathname)
    ? apiNavGroups(messages)
    : isCommandPath(pathname)
      ? commandNavGroups(messages)
      : isPresetPath(pathname)
        ? presetNavGroups(messages)
        : navGroups(manifest.tree, pathname, messages);

  if (groups.length === 0) {
    return null;
  }

  return (
    <nav aria-label={messages.nav.title} className={className}>
      <ul className="flex flex-col gap-5">
        {groups.map((group, index) => (
          <li key={group.title ?? `group-${String(index)}`} className="flex flex-col gap-1" lang={group.lang}>
            {group.title === undefined ? null : (
              <span className="px-2 pb-1 text-xs font-medium text-muted-foreground">{group.title}</span>
            )}
            <ul className="flex flex-col gap-1">
              {group.links.map((link) => (
                <li key={link.url}>
                  <SiteLink className={SIDEBAR_LINK_CLASS} lang={link.lang} to={link.url} onClick={onNavigate}>
                    {link.title}
                  </SiteLink>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  );
}
