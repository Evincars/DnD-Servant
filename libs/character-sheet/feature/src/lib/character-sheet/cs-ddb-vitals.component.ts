import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup } from '@angular/forms';
import { MatTooltip } from '@angular/material/tooltip';
import { merge } from 'rxjs';
import { AbilityBonusForm, ArmorClassForm, SpeedAndHealingDicesForm } from '@dn-d-servant/character-sheet-util';
import { DiceRollerService } from '@dn-d-servant/ui';
import { applyHitPointChange, parseHitPoints } from './hit-points.util';

type HpField = 'current' | 'max' | 'temp';

const toInt = (raw: string | null | undefined): number | null => {
  const n = parseInt((raw ?? '').replace(/\s/g, ''), 10);
  return isNaN(n) ? null : n;
};

/**
 * Čistý 2 (D&D Beyond-like) vitals: speed box for the abilities row, plus the
 * initiative, armor class and hit point boxes. Host is `display: contents`, so
 * every box is a direct flex item of the surrounding abilities row.
 */
@Component({
  selector: 'cs-ddb-vitals',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatTooltip],
  host: { style: 'display: contents' },
  template: `
    <!-- Speed (Beyond: WALKING 35 ft. SPEED) -->
    <div class="dv-box dv-speed">
      <span class="dv-cap">Rychlost</span>
      <span class="dv-big">{{ speed().value || '—' }}</span>
      <span class="dv-cap dv-cap--sub">{{ speed().label }}</span>
    </div>

    <div class="dv-group">
      <!-- Initiative: click rolls d20 + modifier -->
      <div class="dv-init">
        <span class="dv-cap">Iniciativa</span>
        <button type="button" class="dv-init-btn" (click)="rollInitiative()" matTooltip="Hodit iniciativu (k20 + oprava)">
          <svg class="dv-init-shape" viewBox="0 0 92 52" preserveAspectRatio="none" aria-hidden="true">
            <path d="M12 1.5h68L90.5 26 80 50.5H12L1.5 26z" />
            <path class="dv-inner" d="M15 6h62l8.5 20-8.5 20H15L6.5 26z" />
          </svg>
          <span class="dv-init-value">{{ abilityBonusForm().controls.iniciativa.value || '—' }}</span>
        </button>
      </div>

      <!-- Armor class shield -->
      <div class="dv-ac" [matTooltip]="acTooltip()">
        <svg class="dv-ac-shape" viewBox="0 0 80 92" aria-hidden="true">
          <path d="M40 2 76 13v30c0 22-15 38-36 47C19 81 4 65 4 43V13z" />
          <path class="dv-inner" d="M40 8 70 17v26c0 18-12 32-30 40C22 75 10 61 10 43V17z" />
        </svg>
        <span class="dv-ac-cap">Obranné</span>
        <span class="dv-ac-value">{{ armorClass() ?? '—' }}</span>
        <span class="dv-ac-cap">číslo</span>
      </div>

      <!-- Hit points -->
      <div class="dv-box dv-hp">
        <div class="dv-hp-adjust">
          <button type="button" class="dv-hp-btn dv-hp-btn--heal" (click)="adjust(1)" [disabled]="!canAdjust()">Léčit</button>
          <input
            class="dv-hp-amount"
            type="number"
            min="0"
            inputmode="numeric"
            aria-label="Počet bodů výdrže"
            [value]="amount()"
            (input)="amount.set($any($event.target).value)"
            (keydown.enter)="$event.preventDefault()"
          />
          <button type="button" class="dv-hp-btn dv-hp-btn--dmg" (click)="adjust(-1)" [disabled]="!canAdjust()">Zranit</button>
        </div>

        <div class="dv-hp-values">
          @for (f of hpFields; track f.id) {
            @if (f.id === 'max') {
              <span class="dv-hp-slash">/</span>
            }
            <div class="dv-hp-col">
              <span class="dv-cap">{{ f.label }}</span>
              @if (editing() === f.id) {
                <input
                  #editor
                  class="dv-hp-edit"
                  type="number"
                  [value]="hpValue(f.id) ?? ''"
                  (keydown.enter)="$event.preventDefault(); commit(f.id, $any($event.target).value)"
                  (keydown.escape)="editing.set(null)"
                  (blur)="commit(f.id, $any($event.target).value)"
                />
              } @else {
                <button type="button" class="dv-hp-value" [class.dv-hp-value--temp]="f.id === 'temp'" (click)="edit(f.id)" [matTooltip]="'Upravit: ' + f.label">
                  {{ hpValue(f.id) ?? '--' }}
                </button>
              }
            </div>
          }
        </div>
        <span class="dv-hp-title">Body výdrže</span>
      </div>
    </div>
  `,
  styles: `
    :host {
      --dv-red: #c53131;
      --dv-red-bright: #f05a61;
      --dv-ink: #e7e2db;
      --dv-muted: #aaa39b;
    }

    .dv-cap {
      color: #fff;
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.07em;
      line-height: 1.1;
      text-align: center;
      text-transform: uppercase;
    }

    .dv-cap--sub {
      color: var(--dv-muted);
      font-size: 9px;
    }

    .dv-box {
      box-sizing: border-box;
      border: 1px solid transparent;
      border-image: url('/character-sheets/ddb-box.svg') 20 fill / 14px / 0 stretch;
    }

    /* ── Speed: same footprint as an ability box ── */
    .dv-speed {
      order: 3;
      display: flex;
      flex: 0 0 84px;
      height: 96px;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 3px;
      padding: 8px 6px;
    }

    .dv-big {
      color: #fff;
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      font-size: 26px;
      line-height: 1;
    }

    /* ── Initiative · AC · HP travel together ── */
    .dv-group {
      order: 5;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      margin-left: auto;
    }

    svg path {
      fill: #10151a;
      fill-opacity: 0.88;
      stroke: var(--dv-red);
      stroke-width: 1.6;
      vector-effect: non-scaling-stroke;
    }

    svg path.dv-inner {
      fill: none;
      stroke-opacity: 0.4;
      stroke-width: 1;
    }

    .dv-init {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }

    .dv-init-btn {
      position: relative;
      width: 92px;
      height: 52px;
      padding: 0;
      border: 0;
      background: none;
      cursor: pointer;

      &:hover path:not(.dv-inner) {
        stroke: var(--dv-red-bright);
      }

      &:focus-visible {
        outline: 1px solid var(--dv-red-bright);
        outline-offset: 2px;
      }
    }

    .dv-init-shape,
    .dv-ac-shape {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }

    .dv-init-value {
      position: relative;
      display: inline-block;
      min-width: 48px;
      padding: 2px 6px;
      border: 1px solid rgba(231, 226, 219, 0.55);
      border-radius: 2px;
      color: #fff;
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      font-size: 22px;
      line-height: 1.2;
    }

    .dv-ac {
      position: relative;
      display: flex;
      width: 80px;
      height: 92px;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding-bottom: 6px;
      box-sizing: border-box;

      > span {
        position: relative;
      }
    }

    .dv-ac-cap {
      color: var(--dv-muted);
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      font-size: 9px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .dv-ac-value {
      color: #fff;
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      font-size: 26px;
      line-height: 1.05;
    }

    /* ── Hit points ── */
    .dv-hp {
      position: relative;
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 96px;
      padding: 8px 14px 20px 10px;
    }

    .dv-hp-adjust {
      display: flex;
      width: 62px;
      flex-direction: column;
      gap: 4px;
    }

    .dv-hp-btn {
      height: 20px;
      padding: 0;
      border: 1px solid var(--dv-red);
      border-radius: 2px;
      background: rgba(8, 12, 16, 0.7);
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      font-size: 9px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      cursor: pointer;

      &:disabled {
        opacity: 0.45;
        cursor: default;
      }
    }

    .dv-hp-btn--heal {
      color: #4fd06b;

      &:hover:not(:disabled) {
        background: rgba(79, 208, 107, 0.14);
      }
    }

    .dv-hp-btn--dmg {
      color: var(--dv-red-bright);

      &:hover:not(:disabled) {
        background: rgba(197, 49, 49, 0.2);
      }
    }

    .dv-hp-amount {
      height: 22px;
      padding: 0 4px;
      border: 1px solid rgba(176, 184, 192, 0.3);
      border-radius: 2px;
      background: rgba(8, 12, 16, 0.75);
      color: #fff;
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      font-size: 13px;
      text-align: center;
      outline: none;
      appearance: textfield;

      &:focus {
        border-color: var(--dv-red);
      }

      &::-webkit-inner-spin-button,
      &::-webkit-outer-spin-button {
        appearance: none;
        margin: 0;
      }
    }

    .dv-hp-values {
      display: flex;
      align-items: flex-end;
      gap: 6px;
    }

    .dv-hp-col {
      display: flex;
      min-width: 42px;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }

    .dv-hp-slash {
      padding-bottom: 4px;
      color: var(--dv-muted);
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      font-size: 24px;
    }

    .dv-hp-value {
      min-width: 44px;
      padding: 0 2px;
      border: 0;
      border-bottom: 1px dashed transparent;
      background: none;
      color: #fff;
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      font-size: 28px;
      line-height: 1.15;
      cursor: pointer;

      &:hover {
        border-bottom-color: rgba(231, 226, 219, 0.4);
      }
    }

    .dv-hp-value--temp {
      color: var(--dv-muted);
    }

    .dv-hp-edit {
      width: 56px;
      height: 34px;
      padding: 0 2px;
      border: 1px solid var(--dv-red);
      border-radius: 2px;
      background: rgba(8, 12, 16, 0.85);
      color: #fff;
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      font-size: 22px;
      text-align: center;
      outline: none;
    }

    .dv-hp-title {
      position: absolute;
      bottom: 7px;
      left: 82px;
      right: 14px;
      color: #fff;
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-align: center;
      text-transform: uppercase;
    }

    @media (max-width: 575px) {
      .dv-group {
        justify-content: center;
        margin-left: 0;
        width: 100%;
      }
    }
  `,
})
export class CsDdbVitalsComponent {
  readonly speedForm = input.required<FormGroup<SpeedAndHealingDicesForm>>();
  readonly armorForm = input.required<FormGroup<ArmorClassForm>>();
  readonly abilityBonusForm = input.required<FormGroup<AbilityBonusForm>>();
  readonly speedHighlight = input<'light' | 'medium' | 'heavy' | ''>('');
  /** Bumped by the parent after derived values are written with `emitEvent: false`. */
  readonly refresh = input(0);

  private readonly _dice = inject(DiceRollerService);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _valueTick = signal(0);
  readonly _tick = computed(() => this._valueTick() + this.refresh());

  readonly hpFields: readonly { id: HpField; label: string }[] = [
    { id: 'current', label: 'Aktuální' },
    { id: 'max', label: 'Max' },
    { id: 'temp', label: 'Dočasné' },
  ];

  readonly editing = signal<HpField | null>(null);
  readonly amount = signal('');
  private readonly _editor = viewChild<ElementRef<HTMLInputElement>>('editor');

  readonly speed = computed(() => {
    this._tick();
    const c = this.speedForm().controls;
    switch (this.speedHighlight()) {
      case 'medium':
        return { value: c.stredni.value, label: 'střední naložení' };
      case 'heavy':
        return { value: c.tezke.value, label: 'těžké naložení' };
      default:
        return { value: c.lehke.value, label: 'lehké naložení' };
    }
  });

  readonly armorClass = computed(() => {
    this._tick();
    const c = this.armorForm().controls;
    const base = toInt(c.zbroj.value) ?? toInt(c.bezeZbroje.value);
    if (base === null) return null;
    return base + (toInt(c.jine.value) ?? 0);
  });

  readonly acTooltip = computed(() => {
    this._tick();
    const c = this.armorForm().controls;
    const base = toInt(c.zbroj.value) !== null ? `zbroj ${c.zbroj.value}` : `bez zbroje ${c.bezeZbroje.value || '—'}`;
    return `OČ = ${base}${c.jine.value ? ` + jiné ${c.jine.value}` : ''}`;
  });

  private readonly _hp = computed(() => {
    this._tick();
    const c = this.speedForm().controls;
    return { ...parseHitPoints(c.maxBoduVydrze.value), temp: toInt(c.docasneBodyVydrze.value) };
  });

  constructor() {
    effect(() => {
      const groups = [this.speedForm(), this.armorForm(), this.abilityBonusForm()];
      merge(...groups.map(g => g.valueChanges))
        .pipe(takeUntilDestroyed(this._destroyRef))
        .subscribe(() => this._valueTick.update(v => v + 1));
    });

    // Focus the inline editor as soon as it appears
    effect(() => {
      const el = this._editor()?.nativeElement;
      if (el) {
        el.focus();
        el.select();
      }
    });
  }

  hpValue(field: HpField): number | null {
    const hp = this._hp();
    if (field === 'temp') return hp.temp && hp.temp > 0 ? hp.temp : null;
    return hp[field];
  }

  canAdjust(): boolean {
    const hp = this._hp();
    return hp.current !== null && hp.max !== null && (toInt(this.amount()) ?? 0) > 0;
  }

  edit(field: HpField): void {
    this.editing.set(field);
  }

  commit(field: HpField, raw: string): void {
    if (this.editing() !== field) return;
    this.editing.set(null);
    const value = toInt(raw);
    const c = this.speedForm().controls;
    if (field === 'temp') {
      c.docasneBodyVydrze.setValue(value && value > 0 ? String(value) : '');
      return;
    }
    if (value === null) return;
    const hp = this._hp();
    const max = field === 'max' ? Math.max(0, value) : (hp.max ?? value);
    const current = field === 'current' ? value : Math.min(hp.current ?? max, max);
    c.maxBoduVydrze.setValue(`${Math.max(0, Math.min(current, max))}/${max}`);
  }

  adjust(sign: 1 | -1): void {
    const amount = toInt(this.amount());
    const hp = this._hp();
    if (!amount || amount <= 0 || hp.current === null || hp.max === null) return;
    const next = applyHitPointChange({ current: hp.current, max: hp.max, temp: hp.temp ?? 0 }, sign * amount);
    const c = this.speedForm().controls;
    c.maxBoduVydrze.setValue(`${next.current}/${next.max}`);
    c.docasneBodyVydrze.setValue(next.temp > 0 ? String(next.temp) : '');
    this.amount.set('');
  }

  rollInitiative(): void {
    const mod = toInt(this.abilityBonusForm().controls.iniciativa.value?.replace('+', '')) ?? 0;
    this._dice.rollD20WithModifier('Iniciativa', mod);
  }
}
