/** The control that opens the page in another language: a menu in the org bar, a list in the menu sheet. */

import { Button } from "@codefast/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@codefast/ui/dropdown-menu";
import { SheetClose, SheetHeader, SheetTitle } from "@codefast/ui/sheet";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, LanguagesIcon, XIcon } from "lucide-react";
import type { JSX } from "react";

import type { LanguageChoice } from "#frame/use-language-choices";
import { useLanguageChoices } from "#frame/use-language-choices";
import { openAddress, useOverlay } from "#lib/overlay";
import { useMessages } from "#messages/context";
import { LANGUAGES } from "#messages/languages";

/** A language by its own name, and that the page is not translated into it yet, in the words of the page. */
function LanguageName({ choice: { current, name, untranslated } }: { readonly choice: LanguageChoice }): JSX.Element {
  const { language, languages } = useMessages();

  return (
    <span className="flex flex-1 flex-col">
      {name}
      {/* The note at the top of the page says it of the language the page is open in. */}
      {untranslated && !current ? (
        <span className="text-xs font-normal text-muted-foreground" lang={language}>
          {languages.untranslated}
        </span>
      ) : null}
    </span>
  );
}

/**
 * The org bar's language menu, on a site in several languages: picking one opens the same page in it.
 *
 * @remarks
 * It loads a new document, since a router speaks the one language of its address.
 *
 * @since 0.0.4
 */
export function LanguageMenu(): JSX.Element | null {
  const { language, languages } = useMessages();
  const choices = useLanguageChoices();
  const code = language.toUpperCase();
  const overlay = useOverlay("language");

  return choices.length === 0 ? null : (
    <DropdownMenu {...overlay}>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={languages.current(LANGUAGES[language].name, code)}
          className="px-1.5 max-md:hidden"
          size="sm"
          variant="ghost"
        >
          <LanguagesIcon aria-hidden />
          <span aria-hidden className="font-mono text-xs">
            {code}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>{languages.title}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={language}
          onValueChange={(value) => {
            const choice = choices.find((candidate) => candidate.language === value);

            // The menu also reports a pick of the language that is open, which only closes it.
            if (choice?.current === false) {
              openAddress(choice.href);
            }
          }}
        >
          {choices.map((choice) => (
            <DropdownMenuRadioItem key={choice.language} lang={choice.language} value={choice.language}>
              <LanguageName choice={choice} />
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Moves the focus to an element as it appears. One function, or React would call it again on every render. */
function focusOnMount(element: HTMLElement | null): void {
  element?.focus();
}

/**
 * Props for {@link LanguageRow}.
 *
 * @since 0.0.4
 */
export interface LanguageRowProps {
  /** Whether the row takes the focus as it appears: when the reader comes back from {@link LanguageList}. */
  readonly focused: boolean;
  readonly onOpen: () => void;
}

/**
 * The menu sheet's row that names the language of the page and opens {@link LanguageList}, on a site in several
 * languages.
 *
 * @since 0.0.4
 */
export function LanguageRow({ focused, onOpen }: LanguageRowProps): JSX.Element | null {
  const { language, languages } = useMessages();
  const choices = useLanguageChoices();

  return choices.length === 0 ? null : (
    <Button
      className="hit-area justify-start gap-2"
      ref={focused ? focusOnMount : undefined}
      variant="outline"
      onClick={onOpen}
    >
      <LanguagesIcon aria-hidden />
      {languages.title}{" "}
      <span className="ms-auto font-normal text-muted-foreground" lang={language}>
        {LANGUAGES[language].name}
      </span>
      <ChevronRightIcon aria-hidden className="rtl:-scale-x-100" />
    </Button>
  );
}

/**
 * Props for {@link LanguageList}.
 *
 * @since 0.0.4
 */
export interface LanguageListProps {
  /** Puts the menu back in the sheet. */
  readonly onBack: () => void;
  /** Closes the sheet as a language is picked. */
  readonly onPick: () => void;
}

/**
 * The languages of the page as links, which take the menu's place in the sheet. The heading takes the focus, so a screen
 * reader says what is open now.
 *
 * @since 0.0.4
 */
export function LanguageList({ onBack, onPick }: LanguageListProps): JSX.Element {
  const { languages, menu } = useMessages();
  const choices = useLanguageChoices();

  return (
    <>
      <SheetHeader className="h-14 flex-row items-center gap-1 border-b border-border ps-2 pe-3">
        <Button aria-label={menu.back} className="hit-area" size="icon" variant="ghost" onClick={onBack}>
          <ChevronLeftIcon aria-hidden className="rtl:-scale-x-100" />
        </Button>
        <SheetTitle className="me-auto rounded-sm text-sm font-medium" ref={focusOnMount} tabIndex={-1}>
          {languages.title}
        </SheetTitle>
        <SheetClose aria-label={menu.close} className="hit-area" size="icon" variant="ghost">
          <XIcon aria-hidden />
        </SheetClose>
      </SheetHeader>
      <nav aria-label={languages.title} className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-3">
        {choices.map((choice) => (
          <a
            key={choice.language}
            aria-current={choice.current ? "page" : undefined}
            className="flex min-h-8 items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium hover:bg-muted aria-[current]:bg-muted"
            href={choice.href}
            hrefLang={choice.language}
            lang={choice.language}
            onClick={(event) => {
              // The page is open in this language already; loading it again would only lose the reader's place.
              if (choice.current) {
                event.preventDefault();
              }

              onPick();
            }}
          >
            <LanguageName choice={choice} />
            {choice.current ? <CheckIcon aria-hidden className="size-4 shrink-0" /> : null}
          </a>
        ))}
      </nav>
    </>
  );
}
