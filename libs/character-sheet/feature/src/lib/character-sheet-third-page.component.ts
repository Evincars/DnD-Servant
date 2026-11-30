import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, signal, Signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatTooltip } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { startWith, Subject, Subscription, switchMap, timer } from 'rxjs';
import { ProfessionForm, SpellsForm, ThirdPageForm, TopInfoForSpellSheetForm } from '@dn-d-servant/character-sheet-util';
import { JadSpellsService } from './jad-spells.service';
import { SpellDetailDialogComponent, SpellDetailDialogData } from './spell-detail-dialog.component';
import { SheetThemeService } from './sheet-theme.service';
import { CsCollapsibleComponent } from './character-sheet/cs-collapsible.component';
import { CdkDropList } from '@angular/cdk/drag-drop';
import { CsSvgSheetComponent } from './character-sheet/cs-svg-sheet.component';
import { SpellSheetService } from './spell-sheet.service';

@Component({
  selector: 'third-page',
  template: `
    <cs-svg-sheet src="character-sheets/character-sheet-3.svg" />

    <h3 class="cs-section-title">Kouzla</h3>

    <!-- ══ Informace o sesilateli sub-collapsible (transparent on desktop, collapsed on mobile) ══ -->
    <!--
      The cdkDropList wrapper below is an ISOLATION BOUNDARY.
      cs-collapsible carries CdkDrag via hostDirectives and would otherwise register as
      a spurious 12th drag item in the parent character-sheet drop-list, corrupting all
      drop indices. Wrapping it in its own cdkDropList makes CdkDrag register here instead.
      [draggable]="false" additionally disables the drag gesture on mobile so there is no
      misleading drag handle on a section that cannot be independently reordered.
    -->
    <div cdkDropList>
      <cs-collapsible title="Informace o sesilateli" storageKey="kouzla-caster-info" [defaultOpen]="false" icon="person_search" [draggable]="false" [alwaysResponsive]="sheetTheme.uiStyle() === 'beyond'">

      <!-- Character name on spell sheet (hidden on mobile/tablet via CSS) -->
      <input
        [formControl]="controls.topInfoForSpellSheet.controls.jmenoPostavy"
        class="field cs-caster-name-field"
        style="top:167px; left:472px; width:347px; text-align: center"
        placeholder="Jméno postavy"
      />

      <!-- ── Magie paktu area ── -->
      <div class="cs-pact-magic-area">
        <!-- Row 1: Stupeň pozic -->
        <div class="cs-pact-row">
          <span class="cs-pact-row-label">Stupeň pozic</span>
          <input
            [formControl]="controls.topInfoForSpellSheet.controls.stupenPozic"
            class="field cs-pact-field"
            style="top:109px; left:968px; width:82px;"
            placeholder="Stupeň pozic paktu"
          />
          <input
            [formControl]="controls.topInfoForSpellSheet.controls.checkbox1"
            type="checkbox"
            class="field checkbox third-page-checkbox cs-pact-checkbox"
            style="top:110px; left:1069px;"
          />
          <input
            [formControl]="controls.topInfoForSpellSheet.controls.checkbox2"
            type="checkbox"
            class="field checkbox third-page-checkbox cs-pact-checkbox"
            style="top:110px; left:1110px;"
          />
          <input
            [formControl]="controls.topInfoForSpellSheet.controls.checkbox3"
            type="checkbox"
            class="field checkbox third-page-checkbox cs-pact-checkbox"
            style="top:110px; left:1152px;"
          />
          <input
            [formControl]="controls.topInfoForSpellSheet.controls.checkbox4"
            type="checkbox"
            class="field checkbox third-page-checkbox cs-pact-checkbox"
            style="top:110px; left:1193px;"
          />
        </div>

        <!-- Row 2: Mystický taj -->
        <div class="cs-pact-row">
          <span class="cs-pact-row-label">Mystický taj</span>
          <input
            [formControl]="controls.topInfoForSpellSheet.controls.mystickyTaj"
            class="field cs-pact-field"
            style="top:169px; left:968px; width:82px;"
            placeholder="Mystický taj"
          />
          <input
            [formControl]="controls.topInfoForSpellSheet.controls.mystickyTajCheckbox1"
            type="checkbox"
            class="field checkbox third-page-checkbox cs-pact-checkbox"
            style="top:204px; left:1069px;"
          />
          <input
            [formControl]="controls.topInfoForSpellSheet.controls.mystickyTajCheckbox2"
            type="checkbox"
            class="field checkbox third-page-checkbox cs-pact-checkbox"
            style="top:204px; left:1111px;"
          />
          <input
            [formControl]="controls.topInfoForSpellSheet.controls.mystickyTajCheckbox3"
            type="checkbox"
            class="field checkbox third-page-checkbox cs-pact-checkbox"
            style="top:204px; left:1152px;"
          />
          <input
            [formControl]="controls.topInfoForSpellSheet.controls.mystickyTajCheckbox4"
            type="checkbox"
            class="field checkbox third-page-checkbox cs-pact-checkbox"
            style="top:204px; left:1193px;"
          />
        </div>
      </div><!-- /cs-pact-magic-area -->

      <!-- ── Profession rows grid ── -->
      <div class="cs-profession-grid">
        <span class="cs-prof-label">1. Povolání</span>
        <input
          [formControl]="controls.professionForm.controls.prvniPovolaniSesilatelskePovolani"
          class="field cs-prof-field"
          style="top:335px; left:219px; width:189px;"
          placeholder="Sesilatelské povolání"
        />
        <input
          [formControl]="controls.professionForm.controls.prvniPovolaniUroven"
          class="field cs-prof-field"
          style="top:335px; left:419px; width:70px;"
          placeholder="Úroveň"
        />
        <input
          [formControl]="controls.professionForm.controls.prvniPovolaniMaxStupenKouzel"
          class="field cs-prof-field"
          style="top:335px; left:500px; width:179px;"
          placeholder="Max. st. kouzel"
        />
        <input
          [formControl]="controls.professionForm.controls.prvniPovolaniSesilaciVlastnost"
          class="field cs-prof-field"
          style="top:335px; left:689px; width:179px;"
          placeholder="Sesilatelsá vlast."
        />
        <input
          [formControl]="controls.professionForm.controls.prvniPovolaniSOZachrany"
          class="field cs-prof-field"
          style="top:335px; left:878px; width:179px;"
          placeholder="SO záchranných hod."
        />
        <input
          [formControl]="controls.professionForm.controls.prvniPovolaniUtocnyBonus"
          class="field cs-prof-field"
          style="top:335px; left:1068px; width:149px;"
          placeholder="Útočný bonus"
        />

        <span class="cs-prof-label">2. Povolání</span>
        <input
          [formControl]="controls.professionForm.controls.druhePovolaniSesilatelskePovolani"
          class="field cs-prof-field"
          style="top:374px; left:219px; width:189px;"
          placeholder="Sesilatelské povolání"
        />
        <input
          [formControl]="controls.professionForm.controls.druhePovolaniUroven"
          class="field cs-prof-field"
          style="top:374px; left:419px; width:70px;"
          placeholder="Úroveň"
        />
        <input
          [formControl]="controls.professionForm.controls.druhePovolaniMaxStupenKouzel"
          class="field cs-prof-field"
          style="top:374px; left:500px; width:179px;"
          placeholder="Max. st. kouzel"
        />
        <input
          [formControl]="controls.professionForm.controls.druhePovolaniSesilaciVlastnost"
          class="field cs-prof-field"
          style="top:374px; left:689px; width:179px;"
          placeholder="Sesilatelsá vlast."
        />
        <input
          [formControl]="controls.professionForm.controls.druhePovolaniSOZachrany"
          class="field cs-prof-field"
          style="top:374px; left:878px; width:179px;"
          placeholder="SO záchranných hod."
        />
        <input
          [formControl]="controls.professionForm.controls.druhePovolaniUtocnyBonus"
          class="field cs-prof-field"
          style="top:374px; left:1068px; width:149px;"
          placeholder="Útočný bonus"
        />
      </div><!-- /cs-profession-grid -->

    </cs-collapsible><!-- /Informace o sesilateli -->
    </div><!-- /isolation cdkDropList -->
    <!--    ===================================================================================-->

    @if (isBeyond()) {
    <!-- ═══ Čistý 2: compact spell list — prepared · name · detail; rows appear as they are filled ═══ -->
    <div class="ddb-spell-list">
      @for (n of ddbSpellRows(); track n) {
        @let nameCtrl = spellControl(n, 'Nazev');
        <div class="ddb-spell-row">
          <input
            [formControl]="spellControl(n, 'P')"
            type="checkbox"
            class="field checkbox red-checkbox"
            matTooltip="Připraveno"
            [attr.aria-label]="'Připraveno – kouzlo ' + n"
          />
          <input
            [formControl]="nameCtrl"
            (focus)="openDropdown($event, n)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
            class="field ddb-spell-name"
            [placeholder]="nameCtrl.value ? '' : 'Přidat kouzlo…'"
          />
          <button
            type="button"
            class="ddb-spell-detail"
            [disabled]="!nameCtrl.value"
            (click)="openSpellDetail(nameCtrl.value)"
            matTooltip="Zobrazit detail kouzla"
            aria-label="Zobrazit detail kouzla"
          >
            <mat-icon>auto_stories</mat-icon>
          </button>
        </div>
      }
    </div>
    } @else {
    <!--    ROW 1-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r1P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:505px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:505px; left:1224px;">
      <button type="button" class="spell-move-btn" disabled (click)="moveSpellRow(1, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(1, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r1S"
      class="field spell-row"
      style="top:505px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r1Nazev"
      (focus)="openDropdown($event, 1)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row"
      style="top:505px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:505px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r1Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r1Utok"
      class="field spell-row"
      style="top:505px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r1DobaSesilani"
      class="field spell-row"
      style="top:505px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r1Slozky"
      class="field spell-row"
      style="top:505px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r1Dosah"
      class="field spell-row"
      style="top:505px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r1Trvani"
      class="field spell-row"
      style="top:505px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r1Poznamka"
      class="field spell-row"
      style="top:505px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(1)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r1Str"
      class="field spell-row"
      style="top:505px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 2-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r2P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:541px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:541px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(2, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(2, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r2S"
      class="field spell-row"
      style="top:541px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r2Nazev"
      (focus)="openDropdown($event, 2)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row"
      style="top:541px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:541px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r2Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r2Utok"
      class="field spell-row"
      style="top:541px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r2DobaSesilani"
      class="field spell-row"
      style="top:541px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r2Slozky"
      class="field spell-row"
      style="top:541px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r2Dosah"
      class="field spell-row"
      style="top:541px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r2Trvani"
      class="field spell-row"
      style="top:541px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r2Poznamka"
      class="field spell-row"
      style="top:541px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(2)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r2Str"
      class="field spell-row"
      style="top:541px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 3-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r3P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:577px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:577px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(3, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(3, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r3S"
      class="field spell-row"
      style="top:577px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r3Nazev"
      (focus)="openDropdown($event, 3)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:577px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:577px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r3Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r3Utok"
      class="field spell-row"
      style="top:577px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r3DobaSesilani"
      class="field spell-row"
      style="top:577px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r3Slozky"
      class="field spell-row"
      style="top:577px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r3Dosah"
      class="field spell-row"
      style="top:577px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r3Trvani"
      class="field spell-row"
      style="top:577px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r3Poznamka"
      class="field spell-row"
      style="top:577px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(3)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r3Str"
      class="field spell-row"
      style="top:577px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 4-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r4P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:613px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:613px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(4, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(4, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r4S"
      class="field spell-row"
      style="top:613px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r4Nazev"
      (focus)="openDropdown($event, 4)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:613px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:613px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r4Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r4Utok"
      class="field spell-row"
      style="top:613px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r4DobaSesilani"
      class="field spell-row"
      style="top:613px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r4Slozky"
      class="field spell-row"
      style="top:613px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r4Dosah"
      class="field spell-row"
      style="top:613px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r4Trvani"
      class="field spell-row"
      style="top:613px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r4Poznamka"
      class="field spell-row"
      style="top:613px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(4)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r4Str"
      class="field spell-row"
      style="top:613px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 5-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r5P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:650px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:650px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(5, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(5, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r5S"
      class="field spell-row"
      style="top:650px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r5Nazev"
      (focus)="openDropdown($event, 5)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:650px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:650px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r5Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r5Utok"
      class="field spell-row"
      style="top:650px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r5DobaSesilani"
      class="field spell-row"
      style="top:650px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r5Slozky"
      class="field spell-row"
      style="top:650px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r5Dosah"
      class="field spell-row"
      style="top:650px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r5Trvani"
      class="field spell-row"
      style="top:650px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r5Poznamka"
      class="field spell-row"
      style="top:650px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(5)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r5Str"
      class="field spell-row"
      style="top:650px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 6-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r6P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:686px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:686px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(6, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(6, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r6S"
      class="field spell-row"
      style="top:686px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r6Nazev"
      (focus)="openDropdown($event, 6)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:686px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:686px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r6Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r6Utok"
      class="field spell-row"
      style="top:686px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r6DobaSesilani"
      class="field spell-row"
      style="top:686px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r6Slozky"
      class="field spell-row"
      style="top:686px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r6Dosah"
      class="field spell-row"
      style="top:686px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r6Trvani"
      class="field spell-row"
      style="top:686px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r6Poznamka"
      class="field spell-row"
      style="top:686px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(6)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r6Str"
      class="field spell-row"
      style="top:686px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 7-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r7P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:722px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:722px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(7, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(7, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r7S"
      class="field spell-row"
      style="top:722px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r7Nazev"
      (focus)="openDropdown($event, 7)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:722px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:722px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r7Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r7Utok"
      class="field spell-row"
      style="top:722px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r7DobaSesilani"
      class="field spell-row"
      style="top:722px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r7Slozky"
      class="field spell-row"
      style="top:722px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r7Dosah"
      class="field spell-row"
      style="top:722px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r7Trvani"
      class="field spell-row"
      style="top:722px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r7Poznamka"
      class="field spell-row"
      style="top:722px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(7)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r7Str"
      class="field spell-row"
      style="top:722px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 8-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r8P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:758px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:758px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(8, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(8, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r8S"
      class="field spell-row"
      style="top:758px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r8Nazev"
      (focus)="openDropdown($event, 8)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:758px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:758px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r8Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r8Utok"
      class="field spell-row"
      style="top:758px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r8DobaSesilani"
      class="field spell-row"
      style="top:758px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r8Slozky"
      class="field spell-row"
      style="top:758px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r8Dosah"
      class="field spell-row"
      style="top:758px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r8Trvani"
      class="field spell-row"
      style="top:758px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r8Poznamka"
      class="field spell-row"
      style="top:758px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(8)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r8Str"
      class="field spell-row"
      style="top:758px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 9-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r9P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:794px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:794px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(9, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(9, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r9S"
      class="field spell-row"
      style="top:794px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r9Nazev"
      (focus)="openDropdown($event, 9)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:794px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:794px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r9Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r9Utok"
      class="field spell-row"
      style="top:794px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r9DobaSesilani"
      class="field spell-row"
      style="top:794px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r9Slozky"
      class="field spell-row"
      style="top:794px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r9Dosah"
      class="field spell-row"
      style="top:794px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r9Trvani"
      class="field spell-row"
      style="top:794px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r9Poznamka"
      class="field spell-row"
      style="top:794px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(9)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r9Str"
      class="field spell-row"
      style="top:794px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 10-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r10P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:831px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:831px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(10, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(10, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r10S"
      class="field spell-row"
      style="top:831px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r10Nazev"
      (focus)="openDropdown($event, 10)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:831px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:831px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r10Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r10Utok"
      class="field spell-row"
      style="top:831px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r10DobaSesilani"
      class="field spell-row"
      style="top:831px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r10Slozky"
      class="field spell-row"
      style="top:831px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r10Dosah"
      class="field spell-row"
      style="top:831px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r10Trvani"
      class="field spell-row"
      style="top:831px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r10Poznamka"
      class="field spell-row"
      style="top:831px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(10)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r10Str"
      class="field spell-row"
      style="top:831px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 11-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r11P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:867px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:867px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(11, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(11, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r11S"
      class="field spell-row"
      style="top:867px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r11Nazev"
      (focus)="openDropdown($event, 11)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:867px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:867px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r11Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r11Utok"
      class="field spell-row"
      style="top:867px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r11DobaSesilani"
      class="field spell-row"
      style="top:867px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r11Slozky"
      class="field spell-row"
      style="top:867px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r11Dosah"
      class="field spell-row"
      style="top:867px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r11Trvani"
      class="field spell-row"
      style="top:867px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r11Poznamka"
      class="field spell-row"
      style="top:867px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(11)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r11Str"
      class="field spell-row"
      style="top:867px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 12-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r12P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:903px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:903px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(12, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(12, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r12S"
      class="field spell-row"
      style="top:903px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r12Nazev"
      (focus)="openDropdown($event, 12)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:903px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:903px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r12Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r12Utok"
      class="field spell-row"
      style="top:903px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r12DobaSesilani"
      class="field spell-row"
      style="top:903px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r12Slozky"
      class="field spell-row"
      style="top:903px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r12Dosah"
      class="field spell-row"
      style="top:903px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r12Trvani"
      class="field spell-row"
      style="top:903px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r12Poznamka"
      class="field spell-row"
      style="top:903px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(12)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r12Str"
      class="field spell-row"
      style="top:903px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 13-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r13P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:939px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:939px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(13, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(13, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r13S"
      class="field spell-row"
      style="top:939px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r13Nazev"
      (focus)="openDropdown($event, 13)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:939px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:939px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r13Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r13Utok"
      class="field spell-row"
      style="top:939px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r13DobaSesilani"
      class="field spell-row"
      style="top:939px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r13Slozky"
      class="field spell-row"
      style="top:939px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r13Dosah"
      class="field spell-row"
      style="top:939px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r13Trvani"
      class="field spell-row"
      style="top:939px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r13Poznamka"
      class="field spell-row"
      style="top:939px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(13)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r13Str"
      class="field spell-row"
      style="top:939px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 14-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r14P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:976px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:976px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(14, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(14, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r14S"
      class="field spell-row"
      style="top:976px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r14Nazev"
      (focus)="openDropdown($event, 14)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:976px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:976px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r14Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r14Utok"
      class="field spell-row"
      style="top:976px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r14DobaSesilani"
      class="field spell-row"
      style="top:976px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r14Slozky"
      class="field spell-row"
      style="top:976px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r14Dosah"
      class="field spell-row"
      style="top:976px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r14Trvani"
      class="field spell-row"
      style="top:976px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r14Poznamka"
      class="field spell-row"
      style="top:976px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(14)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r14Str"
      class="field spell-row"
      style="top:976px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 15-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r15P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1012px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1012px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(15, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(15, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r15S"
      class="field spell-row"
      style="top:1012px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r15Nazev"
      (focus)="openDropdown($event, 15)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1012px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1012px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r15Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r15Utok"
      class="field spell-row"
      style="top:1012px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r15DobaSesilani"
      class="field spell-row"
      style="top:1012px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r15Slozky"
      class="field spell-row"
      style="top:1012px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r15Dosah"
      class="field spell-row"
      style="top:1012px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r15Trvani"
      class="field spell-row"
      style="top:1012px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r15Poznamka"
      class="field spell-row"
      style="top:1012px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(15)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r15Str"
      class="field spell-row"
      style="top:1012px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 16-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r16P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1048px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1048px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(16, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(16, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r16S"
      class="field spell-row"
      style="top:1048px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r16Nazev"
      (focus)="openDropdown($event, 16)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1048px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1048px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r16Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r16Utok"
      class="field spell-row"
      style="top:1048px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r16DobaSesilani"
      class="field spell-row"
      style="top:1048px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r16Slozky"
      class="field spell-row"
      style="top:1048px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r16Dosah"
      class="field spell-row"
      style="top:1048px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r16Trvani"
      class="field spell-row"
      style="top:1048px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r16Poznamka"
      class="field spell-row"
      style="top:1048px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(16)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r16Str"
      class="field spell-row"
      style="top:1048px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 17-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r17P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1084px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1084px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(17, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(17, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r17S"
      class="field spell-row"
      style="top:1084px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r17Nazev"
      (focus)="openDropdown($event, 17)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1084px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1084px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r17Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r17Utok"
      class="field spell-row"
      style="top:1084px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r17DobaSesilani"
      class="field spell-row"
      style="top:1084px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r17Slozky"
      class="field spell-row"
      style="top:1084px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r17Dosah"
      class="field spell-row"
      style="top:1084px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r17Trvani"
      class="field spell-row"
      style="top:1084px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r17Poznamka"
      class="field spell-row"
      style="top:1084px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(17)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r17Str"
      class="field spell-row"
      style="top:1084px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 18-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r18P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1120px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1120px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(18, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(18, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r18S"
      class="field spell-row"
      style="top:1120px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r18Nazev"
      (focus)="openDropdown($event, 18)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1120px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1120px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r18Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r18Utok"
      class="field spell-row"
      style="top:1120px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r18DobaSesilani"
      class="field spell-row"
      style="top:1120px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r18Slozky"
      class="field spell-row"
      style="top:1120px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r18Dosah"
      class="field spell-row"
      style="top:1120px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r18Trvani"
      class="field spell-row"
      style="top:1120px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r18Poznamka"
      class="field spell-row"
      style="top:1120px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(18)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r18Str"
      class="field spell-row"
      style="top:1120px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 19-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r19P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1157px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1157px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(19, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(19, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r19S"
      class="field spell-row"
      style="top:1157px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r19Nazev"
      (focus)="openDropdown($event, 19)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1157px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1157px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r19Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r19Utok"
      class="field spell-row"
      style="top:1157px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r19DobaSesilani"
      class="field spell-row"
      style="top:1157px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r19Slozky"
      class="field spell-row"
      style="top:1157px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r19Dosah"
      class="field spell-row"
      style="top:1157px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r19Trvani"
      class="field spell-row"
      style="top:1157px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r19Poznamka"
      class="field spell-row"
      style="top:1157px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(19)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r19Str"
      class="field spell-row"
      style="top:1157px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 20-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r20P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1193px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1193px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(20, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(20, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r20S"
      class="field spell-row"
      style="top:1193px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r20Nazev"
      (focus)="openDropdown($event, 20)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1193px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1193px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r20Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r20Utok"
      class="field spell-row"
      style="top:1193px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r20DobaSesilani"
      class="field spell-row"
      style="top:1193px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r20Slozky"
      class="field spell-row"
      style="top:1193px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r20Dosah"
      class="field spell-row"
      style="top:1193px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r20Trvani"
      class="field spell-row"
      style="top:1193px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r20Poznamka"
      class="field spell-row"
      style="top:1193px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(20)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r20Str"
      class="field spell-row"
      style="top:1193px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 21-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r21P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1229px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1229px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(21, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(21, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r21S"
      class="field spell-row"
      style="top:1229px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r21Nazev"
      (focus)="openDropdown($event, 21)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1229px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1229px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r21Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r21Utok"
      class="field spell-row"
      style="top:1229px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r21DobaSesilani"
      class="field spell-row"
      style="top:1229px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r21Slozky"
      class="field spell-row"
      style="top:1229px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r21Dosah"
      class="field spell-row"
      style="top:1229px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r21Trvani"
      class="field spell-row"
      style="top:1229px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r21Poznamka"
      class="field spell-row"
      style="top:1229px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(21)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r21Str"
      class="field spell-row"
      style="top:1229px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 22-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r22P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1265px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1265px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(22, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(22, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r22S"
      class="field spell-row"
      style="top:1265px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r22Nazev"
      (focus)="openDropdown($event, 22)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1265px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1265px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r22Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r22Utok"
      class="field spell-row"
      style="top:1265px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r22DobaSesilani"
      class="field spell-row"
      style="top:1265px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r22Slozky"
      class="field spell-row"
      style="top:1265px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r22Dosah"
      class="field spell-row"
      style="top:1265px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r22Trvani"
      class="field spell-row"
      style="top:1265px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r22Poznamka"
      class="field spell-row"
      style="top:1265px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(22)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r22Str"
      class="field spell-row"
      style="top:1265px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 23-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r23P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1301px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1301px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(23, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(23, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r23S"
      class="field spell-row"
      style="top:1301px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r23Nazev"
      (focus)="openDropdown($event, 23)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1301px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1301px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r23Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r23Utok"
      class="field spell-row"
      style="top:1301px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r23DobaSesilani"
      class="field spell-row"
      style="top:1301px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r23Slozky"
      class="field spell-row"
      style="top:1301px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r23Dosah"
      class="field spell-row"
      style="top:1301px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r23Trvani"
      class="field spell-row"
      style="top:1301px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r23Poznamka"
      class="field spell-row"
      style="top:1301px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(23)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r23Str"
      class="field spell-row"
      style="top:1301px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 24-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r24P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1338px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1338px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(24, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(24, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r24S"
      class="field spell-row"
      style="top:1338px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r24Nazev"
      (focus)="openDropdown($event, 24)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1338px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1338px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r24Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r24Utok"
      class="field spell-row"
      style="top:1338px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r24DobaSesilani"
      class="field spell-row"
      style="top:1338px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r24Slozky"
      class="field spell-row"
      style="top:1338px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r24Dosah"
      class="field spell-row"
      style="top:1338px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r24Trvani"
      class="field spell-row"
      style="top:1338px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r24Poznamka"
      class="field spell-row"
      style="top:1338px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(24)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r24Str"
      class="field spell-row"
      style="top:1338px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 25-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r25P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1374px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1374px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(25, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(25, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r25S"
      class="field spell-row"
      style="top:1374px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r25Nazev"
      (focus)="openDropdown($event, 25)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1374px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1374px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r25Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r25Utok"
      class="field spell-row"
      style="top:1374px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r25DobaSesilani"
      class="field spell-row"
      style="top:1374px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r25Slozky"
      class="field spell-row"
      style="top:1374px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r25Dosah"
      class="field spell-row"
      style="top:1374px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r25Trvani"
      class="field spell-row"
      style="top:1374px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r25Poznamka"
      class="field spell-row"
      style="top:1374px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(25)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r25Str"
      class="field spell-row"
      style="top:1374px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 26-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r26P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1410px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1410px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(26, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(26, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r26S"
      class="field spell-row"
      style="top:1410px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r26Nazev"
      (focus)="openDropdown($event, 26)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1410px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1410px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r26Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r26Utok"
      class="field spell-row"
      style="top:1410px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r26DobaSesilani"
      class="field spell-row"
      style="top:1410px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r26Slozky"
      class="field spell-row"
      style="top:1410px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r26Dosah"
      class="field spell-row"
      style="top:1410px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r26Trvani"
      class="field spell-row"
      style="top:1410px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r26Poznamka"
      class="field spell-row"
      style="top:1410px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(26)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r26Str"
      class="field spell-row"
      style="top:1410px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 27-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r27P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1446px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1446px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(27, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(27, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r27S"
      class="field spell-row"
      style="top:1446px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r27Nazev"
      (focus)="openDropdown($event, 27)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1446px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1446px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r27Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r27Utok"
      class="field spell-row"
      style="top:1446px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r27DobaSesilani"
      class="field spell-row"
      style="top:1446px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r27Slozky"
      class="field spell-row"
      style="top:1446px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r27Dosah"
      class="field spell-row"
      style="top:1446px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r27Trvani"
      class="field spell-row"
      style="top:1446px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r27Poznamka"
      class="field spell-row"
      style="top:1446px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(27)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r27Str"
      class="field spell-row"
      style="top:1446px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 28-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r28P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1482px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1482px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(28, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(28, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r28S"
      class="field spell-row"
      style="top:1482px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r28Nazev"
      (focus)="openDropdown($event, 28)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1482px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1482px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r28Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r28Utok"
      class="field spell-row"
      style="top:1482px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r28DobaSesilani"
      class="field spell-row"
      style="top:1482px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r28Slozky"
      class="field spell-row"
      style="top:1482px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r28Dosah"
      class="field spell-row"
      style="top:1482px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r28Trvani"
      class="field spell-row"
      style="top:1482px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r28Poznamka"
      class="field spell-row"
      style="top:1482px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(28)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r28Str"
      class="field spell-row"
      style="top:1482px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 29-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r29P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1518px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1518px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(29, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(29, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r29S"
      class="field spell-row"
      style="top:1518px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r29Nazev"
      (focus)="openDropdown($event, 29)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1518px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1518px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r29Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r29Utok"
      class="field spell-row"
      style="top:1518px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r29DobaSesilani"
      class="field spell-row"
      style="top:1518px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r29Slozky"
      class="field spell-row"
      style="top:1518px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r29Dosah"
      class="field spell-row"
      style="top:1518px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r29Trvani"
      class="field spell-row"
      style="top:1518px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r29Poznamka"
      class="field spell-row"
      style="top:1518px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(29)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r29Str"
      class="field spell-row"
      style="top:1518px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 30-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r30P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1554px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1554px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(30, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(30, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r30S"
      class="field spell-row"
      style="top:1554px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r30Nazev"
      (focus)="openDropdown($event, 30)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1554px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1554px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r30Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r30Utok"
      class="field spell-row"
      style="top:1554px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r30DobaSesilani"
      class="field spell-row"
      style="top:1554px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r30Slozky"
      class="field spell-row"
      style="top:1554px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r30Dosah"
      class="field spell-row"
      style="top:1554px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r30Trvani"
      class="field spell-row"
      style="top:1554px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r30Poznamka"
      class="field spell-row"
      style="top:1554px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(30)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r30Str"
      class="field spell-row"
      style="top:1554px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 31-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r31P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1590px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1590px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(31, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(31, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r31S"
      class="field spell-row"
      style="top:1590px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r31Nazev"
      (focus)="openDropdown($event, 31)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1590px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1590px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r31Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r31Utok"
      class="field spell-row"
      style="top:1590px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r31DobaSesilani"
      class="field spell-row"
      style="top:1590px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r31Slozky"
      class="field spell-row"
      style="top:1590px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r31Dosah"
      class="field spell-row"
      style="top:1590px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r31Trvani"
      class="field spell-row"
      style="top:1590px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r31Poznamka"
      class="field spell-row"
      style="top:1590px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(31)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r31Str"
      class="field spell-row"
      style="top:1590px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 32-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r32P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1626px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1626px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(32, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(32, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r32S"
      class="field spell-row"
      style="top:1626px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r32Nazev"
      (focus)="openDropdown($event, 32)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1626px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1626px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r32Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r32Utok"
      class="field spell-row"
      style="top:1626px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r32DobaSesilani"
      class="field spell-row"
      style="top:1626px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r32Slozky"
      class="field spell-row"
      style="top:1626px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r32Dosah"
      class="field spell-row"
      style="top:1626px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r32Trvani"
      class="field spell-row"
      style="top:1626px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r32Poznamka"
      class="field spell-row"
      style="top:1626px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(32)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r32Str"
      class="field spell-row"
      style="top:1626px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 33-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r33P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1662px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1662px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(33, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(33, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r33S"
      class="field spell-row"
      style="top:1662px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r33Nazev"
      (focus)="openDropdown($event, 33)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1662px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1662px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r33Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r33Utok"
      class="field spell-row"
      style="top:1662px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r33DobaSesilani"
      class="field spell-row"
      style="top:1662px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r33Slozky"
      class="field spell-row"
      style="top:1662px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r33Dosah"
      class="field spell-row"
      style="top:1662px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r33Trvani"
      class="field spell-row"
      style="top:1662px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r33Poznamka"
      class="field spell-row"
      style="top:1662px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(33)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r33Str"
      class="field spell-row"
      style="top:1662px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 34-->
    <!--    ###################################################################################-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r34P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1698px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1698px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(34, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(34, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r34S"
      class="field spell-row"
      style="top:1698px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r34Nazev"
      (focus)="openDropdown($event, 34)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1698px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1698px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r34Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r34Utok"
      class="field spell-row"
      style="top:1698px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r34DobaSesilani"
      class="field spell-row"
      style="top:1698px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r34Slozky"
      class="field spell-row"
      style="top:1698px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r34Dosah"
      class="field spell-row"
      style="top:1698px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r34Trvani"
      class="field spell-row"
      style="top:1698px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r34Poznamka"
      class="field spell-row"
      style="top:1698px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(34)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r34Str"
      class="field spell-row"
      style="top:1698px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>

    <!--    ROW 35-->
    <div class="spell-row-grid">
    <span class="spell-prep-wrap"><input
      [formControl]="controls.spellsForm.controls.r35P"
      type="checkbox"
      class="field checkbox red-checkbox"
      style="top:1742px; left:59px;"
    /><span class="spell-prep-label">Připraveno</span></span>
    <span class="spell-move" style="top:1742px; left:1224px;">
      <button type="button" class="spell-move-btn" (click)="moveSpellRow(35, -1)" aria-label="Posunout kouzlo nahoru" matTooltip="Posunout nahoru">
        <mat-icon>arrow_upward</mat-icon>
      </button>
      <button type="button" class="spell-move-btn" disabled (click)="moveSpellRow(35, 1)" aria-label="Posunout kouzlo dolů" matTooltip="Posunout dolů">
        <mat-icon>arrow_downward</mat-icon>
      </button>
    </span>
    <input
      [formControl]="controls.spellsForm.controls.r35S"
      class="field spell-row"
      style="top:1742px; left:90px; width:41px;"
      placeholder="St."
    />
    <input
      [formControl]="controls.spellsForm.controls.r35Nazev"
      (focus)="openDropdown($event, 35)" (blur)="closeDropdown()" (input)="onSpellInput()" (keydown)="onKeydown($event)"
      class="field spell-row "
      style="top:1742px; left:140px; width:176px;"
      placeholder="Název"
    />
    <button
      type="button" class="field spell-detail-btn"
      style="top:1742px; left:329px;"
      (click)="openSpellDetail(controls.spellsForm.controls.r35Nazev.value)"
      [matTooltip]="'Zobrazit detail kouzla'"
    >
      <mat-icon class="small-info-icon">auto_stories</mat-icon>
    </button>
    <input
      [formControl]="controls.spellsForm.controls.r35Utok"
      class="field spell-row"
      style="top:1742px; left:353px; width:78px;"
      placeholder="Útok"
    />
    <input
      [formControl]="controls.spellsForm.controls.r35DobaSesilani"
      class="field spell-row"
      style="top:1742px; left:439px; width:58px;"
      placeholder="Doba"
    />
    <input
      [formControl]="controls.spellsForm.controls.r35Slozky"
      class="field spell-row"
      style="top:1742px; left:506px; width:58px;"
      placeholder="Složky"
    />
    <input
      [formControl]="controls.spellsForm.controls.r35Dosah"
      class="field spell-row"
      style="top:1742px; left:572px; width:77px;"
      placeholder="Dosah"
    />
    <input
      [formControl]="controls.spellsForm.controls.r35Trvani"
      class="field spell-row"
      style="top:1742px; left:658px; width:77px;"
      placeholder="Trvání"
    />
    <input
      [formControl]="controls.spellsForm.controls.r35Poznamka"
      class="field spell-row"
      style="top:1742px; left:744px; width:408px;"
      placeholder="Poznámka"
      [matTooltip]="poz(35)()"
    />
    <input
      [formControl]="controls.spellsForm.controls.r35Str"
      class="field spell-row"
      style="top:1742px; left:1160px; width:60px;"
      placeholder="Str."
    />
    </div>
    }

        @if (dropdownOpen() && filteredSpells().length > 0) {
      <div
        class="spell-dropdown"
        [style]="dropdownStyle()"
        (mouseenter)="onDropdownMouseEnter()"
        (mouseleave)="onDropdownMouseLeave()"
      >
        @for (spell of filteredSpells(); track spell.slug; let i = $index) {
          <div
            class="spell-dropdown__item"
            [class.spell-dropdown__item--active]="i === activeIndex()"
            (mousedown)="$event.preventDefault(); pickSpell(spell.name)"
          >{{ spell.name }}</div>
        }
      </div>
    }
  `,
  styleUrl: './character-sheet.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.theme-dark]': 'sheetTheme.darkMode()' },
  imports: [ReactiveFormsModule, MatTooltip, MatIcon, CsCollapsibleComponent, CdkDropList, CsSvgSheetComponent],
})
export class CharacterSheetThirdPageComponent {
  form = input.required<FormGroup<ThirdPageForm>>();
  readonly sheetTheme = inject(SheetThemeService);
  private readonly _spellSheet = inject(SpellSheetService);
  private readonly _destroyRef = inject(DestroyRef);

  constructor() {
    // Register the spells form with the shared service so the Kouzla tab can
    // add spells to the sheet directly.
    effect(() => {
      const spellsForm = this.form().controls.spellsForm;
      this._spellSheet.registerForm(spellsForm);
    });
    this._destroyRef.onDestroy(() => this._spellSheet.unregisterForm());
  }

  readonly isBeyond = computed(() => this.sheetTheme.uiStyle() === 'beyond');

  /**
   * Čistý 2 list: every row that holds a spell (or is marked prepared) plus the
   * first free row for adding the next one — empty rows are not rendered.
   */
  readonly ddbSpellRows = computed(() => {
    const values = this._spellValues() as Record<string, unknown>;
    const filled = (n: number) => !!String(values[`r${n}Nazev`] ?? '').trim() || !!values[`r${n}P`];
    const all = Array.from({ length: CharacterSheetThirdPageComponent.SPELL_ROWS }, (_, i) => i + 1);
    // The row being edited stays the free row even while still empty, so focusing
    // it never spawns a second blank row underneath.
    const active = this.activeRow();
    const freeRow = active > 0 && !filled(active) ? active : all.find(n => !filled(n));
    return all.filter(n => filled(n) || n === freeRow);
  });

  spellControl(row: number, field: 'Nazev' | 'P'): FormControl<string | undefined> {
    return (this.controls.spellsForm.controls as unknown as Record<string, FormControl<string | undefined>>)[`r${row}${field}`];
  }

  private static readonly SPELL_ROWS = 35;

  activeRow = signal(0);
  dropdownOpen = signal(false);
  activeIndex = signal(-1);
  private _dropdownPos = signal<{ top: number; left: number; width: number } | null>(null);
  /** True while the pointer is inside the spell-suggestion dropdown. */
  private _mouseInDropdown = false;

  readonly dropdownStyle = computed(() => {
    const pos = this._dropdownPos();
    if (!pos) return '';
    return `top:${pos.top}px;left:${pos.left}px;width:${pos.width}px;`;
  });
  private readonly dialog = inject(MatDialog);
  private readonly spellsService = inject(JadSpellsService);

  /**
   * Single signal tracking the entire spellsForm value reactively.
   * toSignal is called here at field-initializer time (injection context),
   * toObservable converts the form signal input to an observable,
   * switchMap subscribes to valueChanges with startWith so the initial value is captured.
   */
  private readonly _spellValues = toSignal(
    toObservable(this.form).pipe(
      switchMap(f => f.controls.spellsForm.valueChanges.pipe(startWith(f.controls.spellsForm.getRawValue()))),
    ),
    { initialValue: {} as Record<string, string> },
  );

  readonly filteredSpells = computed(() => {
    const row = this.activeRow();
    const rawVal = this._spellValues() as Record<string, string>;
    const query = JadSpellsService.normalizeStr(rawVal[`r${row}Nazev`] ?? '');
    if (!query) return this.spellsService.allSpells();
    return this.spellsService.allSpells().filter(s =>
      JadSpellsService.normalizeStr(s.name).includes(query)
    );
  });

  private readonly _cancelBlur$ = new Subject<void>();
  private _blurSub: Subscription | null = null;

  openDropdown(event: FocusEvent, row: number): void {
    this._cancelBlur$.next();
    this._blurSub?.unsubscribe();
    this.activeRow.set(row);
    const el = event.target as HTMLInputElement;
    const rect = el.getBoundingClientRect();
    const parent = el.offsetParent as HTMLElement | null;
    const parentRect = parent?.getBoundingClientRect() ?? { top: 0, left: 0 };
    const top = rect.bottom - parentRect.top;
    const left = rect.left - parentRect.left;
    const width = Math.max(rect.width, 200);
    this._dropdownPos.set({ top, left, width });
    this.dropdownOpen.set(true);
  }

  closeDropdown(): void {
    this._blurSub?.unsubscribe();
    this._blurSub = timer(150).subscribe(() => {
      // Don't close while the pointer is still over the dropdown (e.g. dragging
      // the scrollbar) — the dropdown will close once the pointer leaves.
      if (this._mouseInDropdown) return;
      this.dropdownOpen.set(false);
      this.activeIndex.set(-1);
    });
  }

  onDropdownMouseEnter(): void {
    this._mouseInDropdown = true;
  }

  /** When the pointer leaves the dropdown, attempt a deferred close so that a
   *  scrollbar-triggered blur (which was ignored earlier) finally closes it. */
  onDropdownMouseLeave(): void {
    this._mouseInDropdown = false;
    if (this.dropdownOpen()) this.closeDropdown();
  }

  onSpellInput(): void {
    this.activeIndex.set(-1);
    this._blurSub?.unsubscribe();
    this.dropdownOpen.set(true);
  }

  onKeydown(event: KeyboardEvent): void {
    if (!this.dropdownOpen()) {
      if (event.key === 'ArrowDown') {
        this.dropdownOpen.set(true);
        this.activeIndex.set(0);
        event.preventDefault();
      }
      return;
    }
    const spells = this.filteredSpells();
    const count = spells.length;
    switch (event.key) {
      case 'ArrowDown':
        this.activeIndex.set(Math.min(this.activeIndex() + 1, count - 1));
        event.preventDefault();
        break;
      case 'ArrowUp':
        this.activeIndex.set(Math.max(this.activeIndex() - 1, -1));
        event.preventDefault();
        break;
      case 'Enter':
        if (this.activeIndex() >= 0 && this.activeIndex() < count) {
          this.pickSpell(spells[this.activeIndex()].name);
          event.preventDefault();
        }
        break;
      case 'Escape':
        this.dropdownOpen.set(false);
        this.activeIndex.set(-1);
        break;
    }
  }

  pickSpell(name: string): void {
    const ctrl = (this.controls.spellsForm.controls as Record<string, AbstractControl>)[`r${this.activeRow()}Nazev`];
    ctrl?.setValue(name);
    this.dropdownOpen.set(false);
  }

  moveSpellRow(row: number, dir: -1 | 1): void {
    this._spellSheet.moveRow(row, dir);
  }

  /** Returns a computed signal for the poznamka tooltip of row N */
  poz(n: number): Signal<string> {
    return computed(() => (this._spellValues() as Record<string, string>)[`r${n}Poznamka`] ?? '');
  }

  openSpellDetail(spellName?: string): void {
    const name = spellName?.trim();
    if (!name) return;
    this.dialog.open(SpellDetailDialogComponent, {
      data: { spellName: name } satisfies SpellDetailDialogData,
      panelClass: 'spell-detail-panel',
      maxWidth: '95vw',
    });
  }

  get controls(): ThirdPageForm {
    return this.form().controls;
  }

  static createForm(): FormGroup<ThirdPageForm> {
    const fb = new FormBuilder().nonNullable;
    return fb.group<ThirdPageForm>({
      topInfoForSpellSheet: fb.group<TopInfoForSpellSheetForm>({
        jmenoPostavy: fb.control(''),
        stupenPozic: fb.control(''),
        checkbox1: fb.control(''),
        checkbox2: fb.control(''),
        checkbox3: fb.control(''),
        checkbox4: fb.control(''),
        mystickyTaj: fb.control(''),
        mystickyTajCheckbox1: fb.control(''),
        mystickyTajCheckbox2: fb.control(''),
        mystickyTajCheckbox3: fb.control(''),
        mystickyTajCheckbox4: fb.control(''),
      }),
      professionForm: fb.group<ProfessionForm>({
        prvniPovolaniSesilatelskePovolani: fb.control(''),
        prvniPovolaniUroven: fb.control(''),
        prvniPovolaniMaxStupenKouzel: fb.control(''),
        prvniPovolaniSesilaciVlastnost: fb.control(''),
        prvniPovolaniSOZachrany: fb.control(''),
        prvniPovolaniUtocnyBonus: fb.control(''),

        druhePovolaniSesilatelskePovolani: fb.control(''),
        druhePovolaniUroven: fb.control(''),
        druhePovolaniMaxStupenKouzel: fb.control(''),
        druhePovolaniSesilaciVlastnost: fb.control(''),
        druhePovolaniSOZachrany: fb.control(''),
        druhePovolaniUtocnyBonus: fb.control(''),
      }),
      spellsForm: fb.group<SpellsForm>({
        r1P: fb.control(''),
        r1S: fb.control(''),
        r1Nazev: fb.control(''),
        r1Utok: fb.control(''),
        r1DobaSesilani: fb.control(''),
        r1Slozky: fb.control(''),
        r1Dosah: fb.control(''),
        r1Trvani: fb.control(''),
        r1Poznamka: fb.control(''),
        r1Str: fb.control(''),

        r2P: fb.control(''),
        r2S: fb.control(''),
        r2Nazev: fb.control(''),
        r2Utok: fb.control(''),
        r2DobaSesilani: fb.control(''),
        r2Slozky: fb.control(''),
        r2Dosah: fb.control(''),
        r2Trvani: fb.control(''),
        r2Poznamka: fb.control(''),
        r2Str: fb.control(''),

        r3P: fb.control(''),
        r3S: fb.control(''),
        r3Nazev: fb.control(''),
        r3Utok: fb.control(''),
        r3DobaSesilani: fb.control(''),
        r3Slozky: fb.control(''),
        r3Dosah: fb.control(''),
        r3Trvani: fb.control(''),
        r3Poznamka: fb.control(''),
        r3Str: fb.control(''),

        r4P: fb.control(''),
        r4S: fb.control(''),
        r4Nazev: fb.control(''),
        r4Utok: fb.control(''),
        r4DobaSesilani: fb.control(''),
        r4Slozky: fb.control(''),
        r4Dosah: fb.control(''),
        r4Trvani: fb.control(''),
        r4Poznamka: fb.control(''),
        r4Str: fb.control(''),

        r5P: fb.control(''),
        r5S: fb.control(''),
        r5Nazev: fb.control(''),
        r5Utok: fb.control(''),
        r5DobaSesilani: fb.control(''),
        r5Slozky: fb.control(''),
        r5Dosah: fb.control(''),
        r5Trvani: fb.control(''),
        r5Poznamka: fb.control(''),
        r5Str: fb.control(''),

        r6P: fb.control(''),
        r6S: fb.control(''),
        r6Nazev: fb.control(''),
        r6Utok: fb.control(''),
        r6DobaSesilani: fb.control(''),
        r6Slozky: fb.control(''),
        r6Dosah: fb.control(''),
        r6Trvani: fb.control(''),
        r6Poznamka: fb.control(''),
        r6Str: fb.control(''),

        r7P: fb.control(''),
        r7S: fb.control(''),
        r7Nazev: fb.control(''),
        r7Utok: fb.control(''),
        r7DobaSesilani: fb.control(''),
        r7Slozky: fb.control(''),
        r7Dosah: fb.control(''),
        r7Trvani: fb.control(''),
        r7Poznamka: fb.control(''),
        r7Str: fb.control(''),

        r8P: fb.control(''),
        r8S: fb.control(''),
        r8Nazev: fb.control(''),
        r8Utok: fb.control(''),
        r8DobaSesilani: fb.control(''),
        r8Slozky: fb.control(''),
        r8Dosah: fb.control(''),
        r8Trvani: fb.control(''),
        r8Poznamka: fb.control(''),
        r8Str: fb.control(''),

        r9P: fb.control(''),
        r9S: fb.control(''),
        r9Nazev: fb.control(''),
        r9Utok: fb.control(''),
        r9DobaSesilani: fb.control(''),
        r9Slozky: fb.control(''),
        r9Dosah: fb.control(''),
        r9Trvani: fb.control(''),
        r9Poznamka: fb.control(''),
        r9Str: fb.control(''),

        r10P: fb.control(''),
        r10S: fb.control(''),
        r10Nazev: fb.control(''),
        r10Utok: fb.control(''),
        r10DobaSesilani: fb.control(''),
        r10Slozky: fb.control(''),
        r10Dosah: fb.control(''),
        r10Trvani: fb.control(''),
        r10Poznamka: fb.control(''),
        r10Str: fb.control(''),

        r11P: fb.control(''),
        r11S: fb.control(''),
        r11Nazev: fb.control(''),
        r11Utok: fb.control(''),
        r11DobaSesilani: fb.control(''),
        r11Slozky: fb.control(''),
        r11Dosah: fb.control(''),
        r11Trvani: fb.control(''),
        r11Poznamka: fb.control(''),
        r11Str: fb.control(''),
        r12P: fb.control(''),
        r12S: fb.control(''),
        r12Nazev: fb.control(''),
        r12Utok: fb.control(''),
        r12DobaSesilani: fb.control(''),
        r12Slozky: fb.control(''),
        r12Dosah: fb.control(''),
        r12Trvani: fb.control(''),
        r12Poznamka: fb.control(''),
        r12Str: fb.control(''),
        r13P: fb.control(''),
        r13S: fb.control(''),
        r13Nazev: fb.control(''),
        r13Utok: fb.control(''),
        r13DobaSesilani: fb.control(''),
        r13Slozky: fb.control(''),
        r13Dosah: fb.control(''),
        r13Trvani: fb.control(''),
        r13Poznamka: fb.control(''),
        r13Str: fb.control(''),
        r14P: fb.control(''),
        r14S: fb.control(''),
        r14Nazev: fb.control(''),
        r14Utok: fb.control(''),
        r14DobaSesilani: fb.control(''),
        r14Slozky: fb.control(''),
        r14Dosah: fb.control(''),
        r14Trvani: fb.control(''),
        r14Poznamka: fb.control(''),
        r14Str: fb.control(''),
        r15P: fb.control(''),
        r15S: fb.control(''),
        r15Nazev: fb.control(''),
        r15Utok: fb.control(''),
        r15DobaSesilani: fb.control(''),
        r15Slozky: fb.control(''),
        r15Dosah: fb.control(''),
        r15Trvani: fb.control(''),
        r15Poznamka: fb.control(''),
        r15Str: fb.control(''),
        r16P: fb.control(''),
        r16S: fb.control(''),
        r16Nazev: fb.control(''),
        r16Utok: fb.control(''),
        r16DobaSesilani: fb.control(''),
        r16Slozky: fb.control(''),
        r16Dosah: fb.control(''),
        r16Trvani: fb.control(''),
        r16Poznamka: fb.control(''),
        r16Str: fb.control(''),
        r17P: fb.control(''),
        r17S: fb.control(''),
        r17Nazev: fb.control(''),
        r17Utok: fb.control(''),
        r17DobaSesilani: fb.control(''),
        r17Slozky: fb.control(''),
        r17Dosah: fb.control(''),
        r17Trvani: fb.control(''),
        r17Poznamka: fb.control(''),
        r17Str: fb.control(''),
        r18P: fb.control(''),
        r18S: fb.control(''),
        r18Nazev: fb.control(''),
        r18Utok: fb.control(''),
        r18DobaSesilani: fb.control(''),
        r18Slozky: fb.control(''),
        r18Dosah: fb.control(''),
        r18Trvani: fb.control(''),
        r18Poznamka: fb.control(''),
        r18Str: fb.control(''),
        r19P: fb.control(''),
        r19S: fb.control(''),
        r19Nazev: fb.control(''),
        r19Utok: fb.control(''),
        r19DobaSesilani: fb.control(''),
        r19Slozky: fb.control(''),
        r19Dosah: fb.control(''),
        r19Trvani: fb.control(''),
        r19Poznamka: fb.control(''),
        r19Str: fb.control(''),
        r20P: fb.control(''),
        r20S: fb.control(''),
        r20Nazev: fb.control(''),
        r20Utok: fb.control(''),
        r20DobaSesilani: fb.control(''),
        r20Slozky: fb.control(''),
        r20Dosah: fb.control(''),
        r20Trvani: fb.control(''),
        r20Poznamka: fb.control(''),
        r20Str: fb.control(''),
        r21P: fb.control(''),
        r21S: fb.control(''),
        r21Nazev: fb.control(''),
        r21Utok: fb.control(''),
        r21DobaSesilani: fb.control(''),
        r21Slozky: fb.control(''),
        r21Dosah: fb.control(''),
        r21Trvani: fb.control(''),
        r21Poznamka: fb.control(''),
        r21Str: fb.control(''),
        r22P: fb.control(''),
        r22S: fb.control(''),
        r22Nazev: fb.control(''),
        r22Utok: fb.control(''),
        r22DobaSesilani: fb.control(''),
        r22Slozky: fb.control(''),
        r22Dosah: fb.control(''),
        r22Trvani: fb.control(''),
        r22Poznamka: fb.control(''),
        r22Str: fb.control(''),
        r23P: fb.control(''),
        r23S: fb.control(''),
        r23Nazev: fb.control(''),
        r23Utok: fb.control(''),
        r23DobaSesilani: fb.control(''),
        r23Slozky: fb.control(''),
        r23Dosah: fb.control(''),
        r23Trvani: fb.control(''),
        r23Poznamka: fb.control(''),
        r23Str: fb.control(''),
        r24P: fb.control(''),
        r24S: fb.control(''),
        r24Nazev: fb.control(''),
        r24Utok: fb.control(''),
        r24DobaSesilani: fb.control(''),
        r24Slozky: fb.control(''),
        r24Dosah: fb.control(''),
        r24Trvani: fb.control(''),
        r24Poznamka: fb.control(''),
        r24Str: fb.control(''),
        r25P: fb.control(''),
        r25S: fb.control(''),
        r25Nazev: fb.control(''),
        r25Utok: fb.control(''),
        r25DobaSesilani: fb.control(''),
        r25Slozky: fb.control(''),
        r25Dosah: fb.control(''),
        r25Trvani: fb.control(''),
        r25Poznamka: fb.control(''),
        r25Str: fb.control(''),
        r26P: fb.control(''),
        r26S: fb.control(''),
        r26Nazev: fb.control(''),
        r26Utok: fb.control(''),
        r26DobaSesilani: fb.control(''),
        r26Slozky: fb.control(''),
        r26Dosah: fb.control(''),
        r26Trvani: fb.control(''),
        r26Poznamka: fb.control(''),
        r26Str: fb.control(''),
        r27P: fb.control(''),
        r27S: fb.control(''),
        r27Nazev: fb.control(''),
        r27Utok: fb.control(''),
        r27DobaSesilani: fb.control(''),
        r27Slozky: fb.control(''),
        r27Dosah: fb.control(''),
        r27Trvani: fb.control(''),
        r27Poznamka: fb.control(''),
        r27Str: fb.control(''),
        r28P: fb.control(''),
        r28S: fb.control(''),
        r28Nazev: fb.control(''),
        r28Utok: fb.control(''),
        r28DobaSesilani: fb.control(''),
        r28Slozky: fb.control(''),
        r28Dosah: fb.control(''),
        r28Trvani: fb.control(''),
        r28Poznamka: fb.control(''),
        r28Str: fb.control(''),
        r29P: fb.control(''),
        r29S: fb.control(''),
        r29Nazev: fb.control(''),
        r29Utok: fb.control(''),
        r29DobaSesilani: fb.control(''),
        r29Slozky: fb.control(''),
        r29Dosah: fb.control(''),
        r29Trvani: fb.control(''),
        r29Poznamka: fb.control(''),
        r29Str: fb.control(''),
        r30P: fb.control(''),
        r30S: fb.control(''),
        r30Nazev: fb.control(''),
        r30Utok: fb.control(''),
        r30DobaSesilani: fb.control(''),
        r30Slozky: fb.control(''),
        r30Dosah: fb.control(''),
        r30Trvani: fb.control(''),
        r30Poznamka: fb.control(''),
        r30Str: fb.control(''),
        r31P: fb.control(''),
        r31S: fb.control(''),
        r31Nazev: fb.control(''),
        r31Utok: fb.control(''),
        r31DobaSesilani: fb.control(''),
        r31Slozky: fb.control(''),
        r31Dosah: fb.control(''),
        r31Trvani: fb.control(''),
        r31Poznamka: fb.control(''),
        r31Str: fb.control(''),
        r32P: fb.control(''),
        r32S: fb.control(''),
        r32Nazev: fb.control(''),
        r32Utok: fb.control(''),
        r32DobaSesilani: fb.control(''),
        r32Slozky: fb.control(''),
        r32Dosah: fb.control(''),
        r32Trvani: fb.control(''),
        r32Poznamka: fb.control(''),
        r32Str: fb.control(''),
        r33P: fb.control(''),
        r33S: fb.control(''),
        r33Nazev: fb.control(''),
        r33Utok: fb.control(''),
        r33DobaSesilani: fb.control(''),
        r33Slozky: fb.control(''),
        r33Dosah: fb.control(''),
        r33Trvani: fb.control(''),
        r33Poznamka: fb.control(''),
        r33Str: fb.control(''),
        r34P: fb.control(''),
        r34S: fb.control(''),
        r34Nazev: fb.control(''),
        r34Utok: fb.control(''),
        r34DobaSesilani: fb.control(''),
        r34Slozky: fb.control(''),
        r34Dosah: fb.control(''),
        r34Trvani: fb.control(''),
        r34Poznamka: fb.control(''),
        r34Str: fb.control(''),
        r35P: fb.control(''),
        r35S: fb.control(''),
        r35Nazev: fb.control(''),
        r35Utok: fb.control(''),
        r35DobaSesilani: fb.control(''),
        r35Slozky: fb.control(''),
        r35Dosah: fb.control(''),
        r35Trvani: fb.control(''),
        r35Poznamka: fb.control(''),
        r35Str: fb.control(''),
      }),
    });
  }
}
