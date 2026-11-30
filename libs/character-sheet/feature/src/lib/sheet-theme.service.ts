import { computed, DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';
import { APP_BACKGROUND_KEY, CS_SPELLS_FIRST_KEY, LocalStorageService, UI_STYLE_KEY } from '@dn-d-servant/util';

export type DarkTheme = 'dark' | 'sirien' | 'night';
export type Theme = 'light' | DarkTheme;

/** Whole-app look plus the optional image-free responsive sheet layout. */
export type UiStyle = 'ornate' | 'plain' | 'beyond';

export interface AppBackground {
  readonly id: string;
  readonly label: string;
  /** Full-size wallpaper */
  readonly src: string;
  /** Small 240×135 preview for the settings dialog */
  readonly thumb: string;
}

/** Wallpapers selectable in Settings → Pozadí aplikace. */
export const APP_BACKGROUNDS: readonly AppBackground[] = [
  { id: 'default', label: 'Brána', src: '/wallpaper-1.webp', thumb: '/backgrounds/thumbs/default.webp' },
  { id: 'background-1', label: 'Les', src: '/backgrounds/background-1.png', thumb: '/backgrounds/thumbs/background-1.webp' },
  { id: 'background-2', label: 'Ledová síň', src: '/backgrounds/background-2.jpg', thumb: '/backgrounds/thumbs/background-2.webp' },
  { id: 'background-3', label: 'Bojiště', src: '/backgrounds/background-3.jpg', thumb: '/backgrounds/thumbs/background-3.webp' },
  { id: 'background-4', label: 'Věž', src: '/backgrounds/background-4.jpg', thumb: '/backgrounds/thumbs/background-4.webp' },
];

const STORAGE_KEY = 'sheet-theme';
const LEGACY_KEY = 'sheet-theme-dark';

@Injectable({ providedIn: 'root' })
export class SheetThemeService {
  private readonly ls = inject(LocalStorageService);

  readonly theme = signal<Theme>(this._initialTheme());

  /** True for every dark variant (backwards-compatible). */
  readonly darkMode = computed(() => this.theme() !== 'light');

  /**
   * When true, the spells page (third-page / kouzla) is rendered before
   * the appearance page (second-page / vzhled). Default: false.
   */
  readonly spellsFirst = signal<boolean>(this.ls.getDataSync<boolean>(CS_SPELLS_FIRST_KEY) ?? false);

  /** UI style applied as a matching class on <html>. */
  readonly uiStyle = signal<UiStyle>(this.ls.getDataSync<UiStyle>(UI_STYLE_KEY) ?? 'ornate');

  /** Selected app wallpaper, exposed to CSS as `--app-bg-image` on <html>. */
  readonly backgrounds = APP_BACKGROUNDS;
  readonly background = signal<string>(this._initialBackground());

  private readonly _doc = inject(DOCUMENT);

  constructor() {
    effect(() => {
      const style = this.uiStyle();
      this._doc.documentElement.classList.toggle('ui-plain', style === 'plain');
      this._doc.documentElement.classList.toggle('ui-beyond', style === 'beyond');
    });

    effect(() => {
      const bg = APP_BACKGROUNDS.find(b => b.id === this.background()) ?? APP_BACKGROUNDS[0];
      this._doc.documentElement.style.setProperty('--app-bg-image', `url('${bg.src}')`);
    });
  }

  setBackground(id: string): void {
    if (!APP_BACKGROUNDS.some(b => b.id === id)) return;
    this.background.set(id);
    this.ls.setDataSync(APP_BACKGROUND_KEY, id);
  }

  private _initialBackground(): string {
    const stored = this.ls.getDataSync<string>(APP_BACKGROUND_KEY);
    return APP_BACKGROUNDS.find(b => b.id === stored)?.id ?? APP_BACKGROUNDS[0].id;
  }

  setUiStyle(style: UiStyle): void {
    this.uiStyle.set(style);
    this.ls.setDataSync(UI_STYLE_KEY, style);
  }

  setTheme(theme: Theme): void {
    this.theme.set(theme);
    this.ls.setDataSync(STORAGE_KEY, theme);
  }

  /** Legacy toggle: switches between light and the default dark variant. */
  toggle(): void {
    this.setTheme(this.darkMode() ? 'light' : 'dark');
  }

  toggleSpellsFirst(): void {
    const next = !this.spellsFirst();
    this.spellsFirst.set(next);
    this.ls.setDataSync(CS_SPELLS_FIRST_KEY, next);
  }

  private _initialTheme(): Theme {
    const stored = this.ls.getDataSync<Theme>(STORAGE_KEY);
    if (stored) return stored;
    // Migrate from old boolean-only key
    if (this.ls.getDataSync<boolean>(LEGACY_KEY) === true) return 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
