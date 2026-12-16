import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Languages, Moon, Search, Sun } from 'lucide-react';
import { Dialog, Kbd } from '../ui';
import type { Language } from '../../../types';
import { goTo, visibleGroups } from './routeMap';
import { LANGUAGE_NAMES, SHELL_COPY_V12 } from './shellCopy';
import { useShell } from './ShellContext';

type Command = { id: string; group: string; label: string; keywords: string; icon: React.ReactNode; run: () => void };

/**
 * Ctrl/⌘ K quick jump: every authorized destination plus theme and language.
 * Combobox + listbox pattern; arrow keys move the active option, Enter runs it.
 */
export function CommandMenu({ lang, authenticated, onSelectTab, onSetLang }: {
  lang: Language;
  authenticated: boolean;
  onSelectTab: (id: string) => void;
  onSetLang: (lang: Language) => void;
}) {
  const { commandOpen, setCommandOpen, theme, toggleTheme, showAdmin } = useShell();
  const copy = SHELL_COPY_V12[lang];
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [setCommandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    setQuery('');
    setActive(0);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }, [commandOpen]);

  const commands = useMemo<Command[]>(() => {
    const close = () => setCommandOpen(false);
    const destinations = visibleGroups(authenticated, showAdmin).flatMap(group => group.items.map(item => {
      const Icon = item.icon;
      return {
        id: `go-${item.id}`,
        group: copy.destinations,
        label: item.labels[lang],
        keywords: `${Object.values(item.labels).join(' ')} ${group.labels[lang]} ${item.id}`,
        icon: <Icon />,
        run: () => { close(); goTo(item.id, onSelectTab); },
      };
    }));
    const actions: Command[] = [
      { id: 'theme', group: copy.actions, label: theme === 'dark' ? copy.light : copy.dark, keywords: 'theme тема тақырып dark light', icon: theme === 'dark' ? <Sun /> : <Moon />, run: () => { toggleTheme(); close(); } },
      ...(['ru', 'kk', 'en'] as const).filter(code => code !== lang).map(code => ({
        id: `lang-${code}`, group: copy.actions, label: `${copy.languageAction}: ${LANGUAGE_NAMES[code]}`, keywords: `language язык тіл ${code}`, icon: <Languages />, run: () => { onSetLang(code); close(); },
      })),
    ];
    return [...destinations, ...actions];
  }, [authenticated, showAdmin, lang, theme, copy, onSelectTab, onSetLang, setCommandOpen, toggleTheme]);

  const needle = query.trim().toLocaleLowerCase();
  const results = needle ? commands.filter(command => `${command.label} ${command.keywords}`.toLocaleLowerCase().includes(needle)) : commands;
  const current = Math.min(active, Math.max(results.length - 1, 0));
  const optionId = (index: number) => `${listId}-option-${index}`;

  let lastGroup = '';
  return (
    <Dialog open={commandOpen} onClose={() => setCommandOpen(false)} title={copy.searchLabel} closeLabel={copy.close} size="md" className="v12-command">
      <div className="v12-command__field">
        <Search aria-hidden="true" />
        <input
          ref={inputRef}
          className="v12-command__input"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results.length ? optionId(current) : undefined}
          aria-autocomplete="list"
          aria-label={copy.searchLabel}
          placeholder={copy.searchPlaceholder}
          value={query}
          onChange={event => { setQuery(event.target.value); setActive(0); }}
          onKeyDown={event => {
            if (event.key === 'ArrowDown') { event.preventDefault(); setActive((current + 1) % Math.max(results.length, 1)); }
            else if (event.key === 'ArrowUp') { event.preventDefault(); setActive((current - 1 + results.length) % Math.max(results.length, 1)); }
            else if (event.key === 'Enter' && results[current]) { event.preventDefault(); results[current].run(); }
          }}
        />
      </div>
      <ul id={listId} role="listbox" aria-label={copy.searchLabel} className="v12-command__list">
        {results.length === 0 && <li className="v12-command__empty" role="presentation">{copy.noResults}</li>}
        {results.map((command, index) => {
          const heading = command.group !== lastGroup ? command.group : null;
          lastGroup = command.group;
          return (
            <React.Fragment key={command.id}>
              {heading && <li role="presentation" className="v12-command__group">{heading}</li>}
              <li
                id={optionId(index)}
                role="option"
                aria-selected={index === current}
                className="v12-command__option"
                onMouseMove={() => setActive(index)}
                onClick={() => command.run()}
              >
                <span className="v12-command__icon" aria-hidden="true">{command.icon}</span>
                <span className="v12-command__label">{command.label}</span>
                {index === current && <CornerDownLeft className="v12-command__enter" aria-hidden="true" />}
              </li>
            </React.Fragment>
          );
        })}
      </ul>
      <p className="v12-command__hint" aria-hidden="true"><Kbd>↑</Kbd><Kbd>↓</Kbd> <Kbd>Enter</Kbd> <Kbd>Esc</Kbd></p>
    </Dialog>
  );
}
