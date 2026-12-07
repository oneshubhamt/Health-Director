/**
 * The app shell for a person whose settings were read (PLAN §5): the tab bar the presentation names (none
 * in Simple, where the For family door at the very bottom leads to settings), the screen the address
 * names, plain lines for what start-up found, and the undo line at the foot of the screen.
 *
 * - **Routing:** the address names a screen (`kit/routes.ts`). A tap on a tab marks it at once, then the
 *   screen's code is fetched (the first time) and drawn: "instant, then true". A slower load that a later
 *   tap overtook is dropped. After a move, focus goes to the new screen's heading.
 * - **Writing:** a screen asks `act` to run a command. A setting is shown at once, saved behind it, and
 *   then the page is set again from what was stored, so a refused or failed save never stays on screen.
 * - **Following:** when the settings change (here or in another tab), the look, the tab bar and the
 *   screen are drawn again from the stored settings; a screen the new presentation lacks goes home.
 */

import { paintFromSettings } from '../core/first-paint.ts';
import { RULES } from '../core/rules.ts';
import type { Session } from '../app/session.ts';
import type { StartNotice } from '../app/start-up.ts';
import type { ProfileEntry } from '../domain/profile.ts';
import type { SettingValues } from '../domain/settings.ts';
import type { MirrorStatus } from '../domain/startup-mirror.ts';
import type { Command } from '../domain/store.ts';
import { button, el, focusHeading } from './kit/dom.ts';
import { applyFirstPaint } from './kit/first-paint.ts';
import { icon } from './kit/icons.ts';
import { hashOf, resolve, tabFor, type ScreenId } from './kit/routes.ts';
import { wordsFor, type TextKey, type WordList } from './kit/words/words.ts';
import { labelOf, needsOf, SCREENS } from './places/registry.ts';
import type { Preview, ScreenView, StoreNeed } from './places/screen.ts';
import type { Preset } from './presentations/preset.ts';
import { PRESETS } from './presentations/presets.ts';

export interface ShellParts {
  /** The page's root element, which carries the look. */
  readonly page: HTMLElement;
  readonly container: HTMLElement;
  readonly session: Session;
  readonly profile: ProfileEntry;
  /** What reading the startup mirror found, kept on the page for diagnostics. */
  readonly mirror: MirrorStatus;
  readonly notices: readonly StartNotice[];
  readonly report: (where: string, error: unknown) => void;
}

/** Lines at the top of the screen, each shown while what it says holds, until closed. */
type NoticeKey = 'notice.read-only' | 'notice.device-read-only' | 'notice.behind' | 'notice.persistence';

const START_NOTICES: { readonly [K in StartNotice]: NoticeKey | null } = {
  'read-only': 'notice.read-only',
  'device-read-only': 'notice.device-read-only',
  behind: 'notice.behind',
  // These two stop start-up before the shell is made (`root.ts`).
  'settings-held': null,
  'settings-incomplete': null,
};

export class AppShell {
  private readonly parts: ShellParts;
  private settings: SettingValues;
  private screen: ScreenId | null = null;
  /** Raised by every move; a screen loaded for an older one is not drawn. */
  private generation = 0;
  private readonly closed = new Set<NoticeKey>();
  private undoLabel: TextKey | null = null;
  private undoTimer: ReturnType<typeof setTimeout> | undefined;
  private problem: TextKey | null = null;

  private readonly noticesArea = el('div', { class: 'notices' });
  private readonly main = el('main', { id: 'screen' });
  private readonly door = el('p', { class: 'family-door' });
  private readonly foot = el('div', { class: 'foot', role: 'status', 'aria-live': 'polite' });
  private readonly tabs = el('nav', { class: 'tabs' });

  constructor(parts: ShellParts, settings: SettingValues) {
    this.parts = parts;
    this.settings = settings;
  }

  private get preset(): Preset {
    return PRESETS[this.settings.presentation];
  }

  private get words(): WordList {
    return wordsFor(this.settings.lang);
  }

  /** Draws the shell and the screen the address names, and follows the address from then on. */
  async start(): Promise<void> {
    this.parts.container.replaceChildren(this.noticesArea, this.main, this.door, this.foot, this.tabs);
    this.applyLook();
    this.drawChrome();
    window.addEventListener('hashchange', () => {
      this.route(true).catch((error: unknown) => {
        this.parts.report('route', error);
      });
    });
    await this.route(false);
  }

  /** Reads the settings again, as stored, and draws everything from them. */
  async follow(): Promise<void> {
    const stored = await this.parts.session.settings();
    if (stored === null) return;
    this.settings = stored;
    this.applyLook();
    this.drawChrome();
    await this.route(false);
  }

  /** Whether a change to `stores` (from another tab) touches what the current screen needs. */
  needsAny(stores: readonly string[]): boolean {
    if (this.screen === null) return false;
    const needs: readonly StoreNeed[] = needsOf(this.screen, this.preset.today);
    return needs.some((need) => stores.includes(need));
  }

  private applyLook(): void {
    applyFirstPaint(this.parts.page, paintFromSettings(this.settings, this.parts.profile.id, this.parts.mirror));
  }

  // ── Routing ────────────────────────────────────────────────────────────────────────────────

  private async route(moved: boolean): Promise<void> {
    const resolved = resolve(window.location.hash, this.preset);
    if (resolved.replace) window.history.replaceState(window.history.state, '', hashOf(resolved.screen));
    this.screen = resolved.screen;
    this.markTab();
    this.drawDoor();
    await this.drawScreen(moved);
  }

  private async drawScreen(moved: boolean): Promise<void> {
    const screen = this.screen;
    if (screen === null) return;
    this.generation += 1;
    const generation = this.generation;
    const loaded = await SCREENS[screen].load();
    if (generation !== this.generation) return;

    const focused = document.activeElement;
    const keepFocus = !moved && focused instanceof HTMLElement && focused.id !== '' && this.main.contains(focused) ? focused.id : null;
    this.main.replaceChildren();
    this.main.dataset['screen'] = screen;
    loaded.render(this.main, this.view());
    document.title = `${this.words[labelOf(screen, this.preset)]} · ${this.words['app.name']}`;
    if (moved) {
      window.scrollTo(0, 0);
      focusHeading(this.main);
    } else if (keepFocus !== null) {
      document.getElementById(keepFocus)?.focus();
    }
  }

  private view(): ScreenView {
    return {
      words: this.words,
      lang: this.settings.lang,
      preset: this.preset,
      settings: this.settings,
      profile: this.parts.profile,
      canWrite: this.parts.session.canWrite,
      href: hashOf,
      act: (label, command, preview) =>
        this.act(label, command, preview).catch((error: unknown) => {
          this.parts.report(command.name, error);
        }),
    };
  }

  // ── Writing ────────────────────────────────────────────────────────────────────────────────

  private async act(label: TextKey, command: Command<void>, preview?: Preview): Promise<void> {
    this.problem = null;
    if (preview !== undefined) {
      this.settings = { ...this.settings, ...preview };
      this.applyLook();
      this.drawChrome();
      this.markTab();
    }
    let wrote = false;
    try {
      const written = await this.parts.session.run(label, command);
      wrote = written.changes.length > 0;
    } catch (error) {
      this.parts.report(command.name, error);
      this.problem = 'save.failed';
    }
    await this.follow();
    if (wrote) this.offerUndo(label);
    else this.drawFoot();
  }

  private offerUndo(label: TextKey): void {
    this.undoLabel = label;
    clearTimeout(this.undoTimer);
    this.undoTimer = setTimeout(() => {
      this.undoLabel = null;
      this.drawFoot();
    }, RULES.undoSeconds * 1000);
    this.drawFoot();
  }

  private async undo(): Promise<void> {
    clearTimeout(this.undoTimer);
    this.undoLabel = null;
    this.problem = null;
    // The line answers at once; the undo is written behind it.
    this.drawFoot();
    focusHeading(this.main);
    try {
      if (!(await this.parts.session.undoLast())) this.problem = 'undo.failed';
    } catch (error) {
      this.parts.report('undo', error);
      this.problem = 'undo.failed';
    }
    await this.follow();
    this.drawFoot();
  }

  // ── The parts around the screen ────────────────────────────────────────────────────────────

  private drawChrome(): void {
    this.drawNotices();
    this.drawTabs();
    this.drawDoor();
    this.drawFoot();
  }

  private drawNotices(): void {
    const words = this.words;
    const showing: NoticeKey[] = [];
    for (const notice of this.parts.notices) {
      const key = START_NOTICES[notice];
      if (key !== null) showing.push(key);
    }
    if (this.parts.session.persistence === 'refused') showing.push('notice.persistence');
    this.noticesArea.replaceChildren(
      ...showing
        .filter((key) => !this.closed.has(key))
        .map((key) =>
          el('p', { class: 'notice', role: 'status', 'data-notice': key }, [
            el('span', {}, [words[key]]),
            button({ class: 'quiet' }, [words['notice.close']], () => {
              this.closed.add(key);
              this.drawNotices();
              focusHeading(this.main);
            }),
          ]),
        ),
    );
  }

  private drawTabs(): void {
    const { places } = this.preset;
    const words = this.words;
    this.parts.container.classList.toggle('with-tabs', places.length > 0);
    this.tabs.hidden = places.length === 0;
    this.tabs.setAttribute('aria-label', words['place.tabs']);
    this.tabs.replaceChildren(
      ...places.map((place) =>
        el('a', { href: hashOf(place), id: `tab-${place}`, 'data-place': place }, [
          icon(SCREENS[place].icon),
          el('span', {}, [words[labelOf(place, this.preset)]]),
        ]),
      ),
    );
    this.markTab();
  }

  /** Marks the current screen's tab at once, before its screen is drawn. */
  private markTab(): void {
    const current = this.screen === null ? null : tabFor(this.screen, this.preset);
    for (const link of this.tabs.querySelectorAll('a')) {
      if (link.dataset['place'] === current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }

  /** Where there is no tab bar, the For family door leads to settings (PLAN §5). */
  private drawDoor(): void {
    const show = this.preset.places.length === 0 && this.screen !== 'settings';
    this.door.hidden = !show;
    this.door.replaceChildren(...(show ? [el('a', { href: hashOf('settings'), id: 'family-door' }, [this.words['simple.family']])] : []));
  }

  private drawFoot(): void {
    const words = this.words;
    const parts: Node[] = [];
    if (this.problem !== null) parts.push(el('span', { class: 'problem' }, [words[this.problem]]));
    if (this.undoLabel !== null) {
      parts.push(
        el('span', {}, [words[this.undoLabel]]),
        button({ id: 'undo' }, [words['undo.button']], () => {
          this.undo().catch((error: unknown) => {
            this.parts.report('undo', error);
          });
        }),
      );
    }
    this.foot.hidden = parts.length === 0;
    this.foot.replaceChildren(...parts);
  }
}
