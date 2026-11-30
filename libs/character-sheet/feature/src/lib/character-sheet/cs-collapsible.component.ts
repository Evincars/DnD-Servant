import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MatIcon } from '@angular/material/icon';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { SheetThemeService } from '../sheet-theme.service';

/**
 * Transparent wrapper on desktop (display:contents).
 * On mobile/tablet (≤1359px) renders as a collapsible card with a header button.
 * Open/collapsed state is persisted to localStorage.
 *
 * Uses a single <ng-content> to avoid Angular's content-projection-in-conditional limitation.
 * Visibility is controlled purely by CSS (display:none on the content wrapper when closed).
 */
@Component({
  selector: 'cs-collapsible',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon, CdkDragHandle],
  hostDirectives: [{ directive: CdkDrag, inputs: ['cdkDragDisabled'] }],
  host: {
    // On desktop: completely transparent — no box added to the layout.
    // On responsive: block card that can be toggled.
    '[style.display]': 'responsive() ? "block" : "contents"',
    '[class.cs-collapsible--responsive]': 'responsive()',
    '[class.cs-collapsible--open]': 'isOpen()',
    '[class.cs-collapsible--closed]': '!isOpen()',
    '[class.theme-dark]': 'sheetTheme.darkMode()',
  },
  template: `
    @if (responsive()) {
      <button type="button" class="cs-coll-header" (click)="toggle()">
        <mat-icon
          class="cs-coll-drag-handle"
          cdkDragHandle
          (click)="$event.stopPropagation()"
          (pointerdown)="$event.stopPropagation()"
        >drag_indicator</mat-icon>
        @if (_displayIcon()) {
          <mat-icon class="cs-coll-icon">{{ _displayIcon() }}</mat-icon>
        }
        <span class="cs-coll-title">{{ _displayTitle() }}</span>
        <mat-icon class="cs-coll-chevron">
          {{ isOpen() ? 'expand_less' : 'expand_more' }}
        </mat-icon>
      </button>
    }
    <!-- Content is always projected here; CSS hides it when collapsed on responsive -->
    <div class="cs-coll-body">
      <ng-content />
    </div>
  `,
  styles: `
    /* ── Responsive card shell ────────────────────────────────────────── */
    :host.cs-collapsible--responsive {
      display: block;
      border-radius: 8px;
      overflow: hidden;
      margin-bottom: 6px;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14);
      border: 1px solid rgba(180, 130, 50, 0.22);
      background: rgba(255, 248, 230, 0.97);
    }

    /* ── Extra breathing room after the very last collapsible card ──── */
    :host.cs-collapsible--responsive:last-of-type {
      margin-bottom: 32px;
    }

    /* ── Header button ───────────────────────────────────────────────── */
    .cs-coll-header {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 14px;
      background: rgba(200, 160, 60, 0.08);
      border: none;
      border-bottom: 1px solid rgba(180, 130, 50, 0.18);
      cursor: pointer;
      gap: 8px;
      font-family: 'Mikadan', sans-serif;
      font-size: 13px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      font-weight: bold;
      color: #5a3a10;
      text-align: left;
      transition: background 0.15s;

      &:hover {
        background: rgba(200, 160, 60, 0.16);
      }
    }

    :host.cs-collapsible--open .cs-coll-header {
      border-bottom-color: rgba(180, 130, 50, 0.18);
    }

    :host.cs-collapsible--closed .cs-coll-header {
      border-bottom: none;
    }

    .cs-coll-title { flex: 1; }

    .cs-coll-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      line-height: 18px;
      flex-shrink: 0;
      color: rgba(140, 90, 20, 0.7);
      margin-right: 8px;
    }

    .cs-coll-chevron {
      font-size: 20px;
      width: 20px;
      height: 20px;
      line-height: 20px;
      flex-shrink: 0;
      color: rgba(120, 80, 20, 0.7);
    }

    /* ── Drag handle ─────────────────────────────────────────────────── */
    .cs-coll-drag-handle {
      font-size: 18px;
      width: 18px;
      height: 18px;
      line-height: 18px;
      flex-shrink: 0;
      color: rgba(140, 90, 20, 0.35);
      cursor: grab;
      touch-action: none;
      margin-right: 4px;
      transition: color 0.15s;

      &:hover {
        color: rgba(140, 90, 20, 0.7);
      }

      &:active {
        cursor: grabbing;
      }
    }

    /* ── CDK Drag preview & placeholder ──────────────────────────────── */
    :host.cdk-drag-preview {
      border-radius: 8px;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
      opacity: 0.92;
      background: rgba(255, 248, 230, 0.97);
      border: 1px solid rgba(180, 130, 50, 0.4);
    }

    :host.cdk-drag-preview.theme-dark {
      background: rgba(16, 10, 4, 0.97);
      border-color: rgba(200, 160, 60, 0.35);
    }

    :host.cdk-drag-placeholder {
      opacity: 0;
    }

    :host.cdk-drag-animating {
      transition: transform 200ms cubic-bezier(0, 0, 0.2, 1);
    }

    /* ── Body: hidden when collapsed on responsive ───────────────────── */
    :host.cs-collapsible--responsive.cs-collapsible--closed .cs-coll-body {
      display: none;
    }

    .cs-coll-body {
      /* no padding here — child components carry their own 12 px internal padding */
    }

    :host.cs-collapsible--responsive .cs-coll-body {
      /* side + vertical inset so content doesn't butt the card border */
      padding: 6px 8px;
    }

    /* ── Hide inner section title when collapsible header already shows it ── */
    :host.cs-collapsible--responsive ::ng-deep .cs-section-title {
      display: none !important;
    }

    /* ── Dark theme ──────────────────────────────────────────────────── */
    :host.cs-collapsible--responsive.theme-dark {
      background: rgba(16, 10, 4, 0.97);
      border-color: rgba(200, 160, 60, 0.2);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.55);
    }

    :host.theme-dark .cs-coll-header {
      color: #e8c96a;
      border-bottom-color: rgba(200, 160, 60, 0.15);
      background: rgba(200, 160, 60, 0.06);

      &:hover {
        background: rgba(200, 160, 60, 0.14);
      }
    }

    :host.theme-dark .cs-coll-chevron {
      color: rgba(200, 160, 60, 0.7);
    }

    :host.theme-dark .cs-coll-icon {
      color: rgba(200, 160, 60, 0.7);
    }

    :host.theme-dark .cs-coll-drag-handle {
      color: rgba(200, 160, 60, 0.3);

      &:hover {
        color: rgba(200, 160, 60, 0.65);
      }
    }

    /* ── Čistý 2: Beyond tile — ornamental 9-slice frame, caption at the bottom ── */
    :host-context(html.ui-beyond) {
      display: flex !important;
      flex-direction: column-reverse;
      margin-bottom: 0;
      overflow: visible;
      padding: 10px 12px 4px;
      border: 1px solid transparent;
      border-image: url('/character-sheets/ddb-box.svg') 20 fill / 20px / 0 stretch;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
    }

    /* Columns space the tiles with their own gap — no extra margin after the last tile */
    :host-context(html.ui-beyond).cs-collapsible--responsive:last-of-type {
      margin-bottom: 0;
    }

    :host-context(html.ui-beyond) .cs-coll-header {
      justify-content: center;
      gap: 6px;
      padding: 6px 8px 6px;
      border: 0;
      border-top: 1px solid rgba(176, 184, 192, 0.16);
      background: transparent;
      color: #fff;
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    :host-context(html.ui-beyond).cs-collapsible--closed .cs-coll-header {
      border-top: 0;
    }

    :host-context(html.ui-beyond) .cs-coll-title {
      flex: 0 1 auto;
    }

    :host-context(html.ui-beyond) .cs-coll-header:hover {
      background: transparent;
      color: #f05a61;
    }

    :host-context(html.ui-beyond) .cs-coll-icon,
    :host-context(html.ui-beyond) .cs-coll-drag-handle {
      display: none;
    }

    :host-context(html.ui-beyond) .cs-coll-chevron {
      width: 16px;
      height: 16px;
      font-size: 16px;
      line-height: 16px;
      color: #c53131;
    }

    :host-context(html.ui-beyond) .cs-coll-body {
      padding: 2px 0 4px;
    }

    :host-context(html.ui-beyond).theme-dark {
      background: transparent;
      box-shadow: none;
    }

    /* Nested collapsible inside the Beyond tab panel: plain sub-box, header on top */
    :host-context(html.ui-beyond .ddb-panel) {
      flex-direction: column;
      margin: 4px 0 12px;
      padding: 0 10px;
      border: 1px solid rgba(176, 184, 192, 0.2);
      border-image: none;
      border-radius: 2px;
      background: rgba(8, 12, 16, 0.35);
    }

    :host-context(html.ui-beyond .ddb-panel) .cs-coll-header {
      justify-content: space-between;
      border-top: 0;
      padding: 8px 0;
    }

    :host-context(html.ui-beyond .ddb-panel).cs-collapsible--open .cs-coll-header {
      border-bottom: 1px solid rgba(176, 184, 192, 0.16);
    }
  `,
})
export class CsCollapsibleComponent {
  readonly title = input.required<string>();
  readonly storageKey = input.required<string>();
  readonly icon = input<string>('');
  /** Override title displayed only on responsive (≤1359px). Falls back to title() if empty. */
  readonly responsiveTitle = input<string>('');
  /** Override icon displayed only on responsive (≤1359px). Falls back to icon() if empty. */
  readonly responsiveIcon = input<string>('');
  /** When no localStorage entry exists, this determines the initial state. Default: true (open). */
  readonly defaultOpen = input<boolean>(true);
  /** Forces the responsive card presentation used by the image-free sheet layout. */
  readonly alwaysResponsive = input<boolean>(false);
  /**
   * Set to false to permanently disable drag on this collapsible even in responsive mode.
   * Use this whenever cs-collapsible is nested inside another section that is itself a drag
   * item, so it does not register as a spurious extra item in the parent CdkDropList.
   */
  readonly draggable = input<boolean>(true);

  readonly sheetTheme = inject(SheetThemeService);
  private readonly cdkDrag = inject(CdkDrag);

  /** Resolved title — uses responsiveTitle when in responsive mode if provided */
  readonly _displayTitle = computed(() => (this.responsive() && this.responsiveTitle()) ? this.responsiveTitle() : this.title());
  /** Resolved icon — uses responsiveIcon when in responsive mode if provided */
  readonly _displayIcon = computed(() => (this.responsive() && this.responsiveIcon()) ? this.responsiveIcon() : this.icon());

  private readonly _breakpoints = inject(BreakpointObserver);
  private readonly _responsiveBreakpoint = toSignal(
    this._breakpoints.observe('(max-width: 1359px)').pipe(map(r => r.matches)),
    { initialValue: false },
  );
  readonly responsive = computed(() => this.alwaysResponsive() || this._responsiveBreakpoint());

  readonly isOpen = signal(true);

  constructor() {
    // Disable drag on desktop, enable on responsive — but only when this collapsible
    // is a real top-level drag item (draggable=true, the default).
    effect(() => {
      this.cdkDrag.disabled = !this.responsive() || !this.draggable();
    });

    // Initialise from localStorage once the storageKey input is available.
    effect(() => {
      const key = this.storageKey();
      const def = this.defaultOpen();
      const stored = localStorage.getItem(`cs-section-${key}`);
      untracked(() => {
        this.isOpen.set(stored !== null ? stored !== 'false' : def);
      });
    });
  }

  toggle(): void {
    this.setOpen(!this.isOpen());
  }

  setOpen(open: boolean): void {
    this.isOpen.set(open);
    try {
      localStorage.setItem(`cs-section-${this.storageKey()}`, String(open));
    } catch {
      // Storage quota exceeded or blocked in private mode
    }
  }
}
