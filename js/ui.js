import {
  ORES, ORE_IDS, MUTATIONS, MUTATION_ORDER, SIZE_MODIFIERS, SIZE_ORDER,
  PICKAXES, BACKPACKS, BRAM_LINES,
  getOreUnitValue, getPickBreakLabel, formatOreItemName
} from './data.js';
import {
  state, getTotalOres, getPackCap, getPick, getSortedInventoryEntries,
  bramState, pickRandomLine, sayBram
} from './state.js';
import { camera, renderer } from './scene.js';
import { updatePickaxeVisuals, updateBackpackVisuals, redrawPackScreen } from './viewmodel.js';
import { sfxCoin } from './audio.js';

// =========================================================================
// 14. UI HELPERS (Toasts, Floating Damage/CLANG, HP HUD, Death, Shop)
// =========================================================================
const toastArea = document.getElementById('toast-area');
export function showToast(msg, cls = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + cls;
  el.textContent = msg;
  toastArea.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

const dmgLayer = document.getElementById('dmg-layer');
export function spawnDamageNumber(worldPos, text, mode) {
  const p = worldPos.clone().project(camera);
  if (p.z > 1) return;
  const sx = (p.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-p.y * 0.5 + 0.5) * window.innerHeight;
  const el = document.createElement('div');
  const cls = mode === 'deflect' ? 'deflect' : (mode ? 'crit' : 'norm');
  el.className = 'dmg-num ' + cls;
  el.textContent = text;
  el.style.left = (sx + (Math.random() - 0.5) * 28) + 'px';
  el.style.top = (sy - 12) + 'px';
  dmgLayer.appendChild(el);
  let t = 0;
  const anim = () => {
    t += 0.032;
    const sc = cls === 'crit' ? (1.25 - t * 0.25) : (cls === 'deflect' ? (1.18 - t * 0.18) : 1);
    el.style.transform = `translate(-50%, -${50 + t * 95}%) scale(${sc})`;
    el.style.opacity = Math.max(0, 1 - t * 1.15);
    if (t < 1) requestAnimationFrame(anim);
    else el.remove();
  };
  anim();
}

// Player HP Bar & Damage Hit-Flash
const hpHud = document.getElementById('player-hp-hud');
const hpFill = document.getElementById('player-hp-fill');
const hpText = document.getElementById('player-hp-text');
const hitFlashEl = document.getElementById('hit-flash');

export function updatePlayerHPUI(dt) {
  if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
  if (state.hitFlash > 0) state.hitFlash = Math.max(0, state.hitFlash - dt * 1.2);
  if (hitFlashEl) {
    hitFlashEl.style.opacity = (Math.min(1, state.hitFlash / 0.28) * 0.85).toFixed(3);
  }

  const ratio = state.maxHp > 0 ? Math.max(0, Math.min(1, state.hp / state.maxHp)) : 0;
  const isLow = ratio < 0.32 && !state.dead;

  if (state.hpDisplayTimer > 0) {
    state.hpDisplayTimer = Math.max(0, state.hpDisplayTimer - dt);
  } else if (!isLow && !state.dead) {
    state.hpVisible = false;
  }

  if (hpHud) {
    hpHud.classList.toggle('visible', state.hpVisible || isLow);
    hpHud.classList.toggle('low', isLow);
  }
  if (hpFill) {
    hpFill.style.width = `${ratio * 100}%`;
    if (ratio < 0.32) {
      hpFill.style.background = 'linear-gradient(90deg, #d63031, #ff7675)';
    } else if (ratio < 0.62) {
      hpFill.style.background = 'linear-gradient(90deg, #e09124, #ffd166)';
    } else {
      hpFill.style.background = 'linear-gradient(90deg, #2ecc71, #5cf29c)';
    }
  }
  if (hpText) {
    hpText.textContent = `${Math.ceil(state.hp)} / ${state.maxHp}`;
  }
}

// Death / Respawn Overlay
const deathOverlay = document.getElementById('death-overlay');
const deathCauseEl = document.getElementById('death-cause');
const deathLossesEl = document.getElementById('death-losses');
const deathTimerEl = document.getElementById('death-timer');
let respawnHandler = null;

export function setRespawnHandler(fn) {
  respawnHandler = fn;
}

document.getElementById('respawn-btn').addEventListener('click', () => {
  if (respawnHandler) respawnHandler();
});

export function showDeathOverlay(causeText, lostGold, droppedCount) {
  if (document.pointerLockElement) document.exitPointerLock();
  if (deathCauseEl) deathCauseEl.textContent = causeText;
  if (deathLossesEl) {
    const lines = [];
    lines.push(lostGold > 0
      ? `Medical fee: <strong>-$${lostGold.toLocaleString()}</strong>`
      : 'Medical fee: <strong>$0</strong>');
    lines.push(droppedCount > 0
      ? `Dropped <strong>${droppedCount} ore${droppedCount === 1 ? '' : 's'}</strong> where you fell — return to pick them up!`
      : 'Your backpack was empty — no ores dropped.');
    deathLossesEl.innerHTML = lines.join('<br/>');
  }
  if (deathOverlay) deathOverlay.classList.add('show');
}

export function hideDeathOverlay() {
  if (deathOverlay) deathOverlay.classList.remove('show');
}

export function updateDeathTimerUI(secsLeft) {
  if (deathTimerEl) {
    deathTimerEl.textContent = `Respawning in ${Math.max(0, Math.ceil(secsLeft))}s...`;
  }
}

// Shop Modal (no wallet display — check the 3D wallet on Bram's counter!)
let activeTab = 'sell';
export function openShop() {
  if (state.dead) return;
  state.shopOpen = true;
  state.boughtThisVisit = false;
  state.mouseDown = false;
  state.holdingPack = false;
  if (document.pointerLockElement) document.exitPointerLock();
  document.getElementById('shop-overlay').classList.add('open');
  sayBram(BRAM_LINES.greet);
  renderShop();
}

export function closeShop() {
  state.shopOpen = false;
  document.getElementById('shop-overlay').classList.remove('open');
  if (state.boughtThisVisit) {
    showToast(pickRandomLine(BRAM_LINES.farewellBuy), 'gold');
    state.boughtThisVisit = false;
  }
  if (state.started && !state.dead && renderer.domElement.requestPointerLock) {
    try { renderer.domElement.requestPointerLock(); } catch (e) {}
  }
}

document.getElementById('shop-close-btn').addEventListener('click', closeShop);
document.querySelectorAll('.shop-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.shop-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeTab = btn.dataset.tab;
    renderShop();
  });
});

export function renderShop() {
  const body = document.getElementById('shop-body');
  body.innerHTML = '';

  if (activeTab === 'sell') {
    const entries = getSortedInventoryEntries();
    if (entries.length === 0) {
      body.innerHTML = `<div style="text-align:center;color:#999;padding:28px 0;">Your backpack is empty (${getTotalOres()}/${getPackCap()}). Go mine some ore!</div>`;
      return;
    }

    let grandTotal = 0;
    entries.forEach(e => {
      const unit = getOreUnitValue(e.oreId, e.sizeId, e.mutationId);
      const sub = unit * e.count;
      grandTotal += sub;
      const borderCls = e.mutationId !== 'none' ? ` mut-border-${e.mutationId}` : '';
      const displayLabel = formatOreItemName(e.oreId, 'normal', e.mutationId);

      const row = document.createElement('div');
      row.className = `shop-row${borderCls}`;
      row.innerHTML = `
        <div class="item-swatch" style="background:${e.ore.hex};color:${e.ore.hex}"></div>
        <div class="item-info">
          <div class="item-name">
            <span class="sz-pill ${e.size.cssClass}">${e.size.label}</span>
            <span class="${e.mutation.cssClass}">${displayLabel}</span> × ${e.count}
          </div>
          <div class="item-meta">
            ${e.mutationId !== 'none' ? `${e.mutation.label} (×${e.mutation.mult.toFixed(2)}) · ` : ''}${e.size.label} (×${e.size.mult.toFixed(2)}) · $${unit.toLocaleString()} each · Subtotal: $${sub.toLocaleString()}
          </div>
        </div>
        <button class="btn-shop">Sell $${sub.toLocaleString()}</button>`;

      row.querySelector('button').addEventListener('click', () => {
        state.gold += sub;
        delete state.inv[e.key];
        bramState.nodTimer = 0.55;
        sfxCoin();
        redrawPackScreen();
        renderShop();
        sayBram(sub >= 200 ? BRAM_LINES.sellBig : BRAM_LINES.sellSmall);
        showToast(`Sold ${e.count} ${formatOreItemName(e.oreId, e.sizeId, e.mutationId)} for $${sub.toLocaleString()}`, 'gold');
      });
      body.appendChild(row);
    });

    const sellAll = document.createElement('button');
    sellAll.className = 'btn-shop sell-all';
    sellAll.textContent = `Sell All Ores (+$${grandTotal.toLocaleString()})`;
    sellAll.addEventListener('click', () => {
      state.gold += grandTotal;
      state.inv = {};
      state.packScroll = 0;
      bramState.nodTimer = 0.55;
      sfxCoin();
      redrawPackScreen();
      renderShop();
      sayBram(grandTotal >= 200 ? BRAM_LINES.sellBig : BRAM_LINES.sellSmall);
      showToast(`Sold all ores for $${grandTotal.toLocaleString()}!`, 'gold');
    });
    body.appendChild(sellAll);
  } else if (activeTab === 'values') {
    const pickBP = getPick().breakPower;

    const intro = document.createElement('div');
    intro.className = 'values-intro';
    intro.innerHTML = 'Final price per ore = <strong>Base × Size × Mutation</strong> (rounded, min $1). Check your current Break Power (<strong>BP ' + pickBP + '</strong>) against each ore’s hardness.';
    body.appendChild(intro);

    const szTitle = document.createElement('div');
    szTitle.className = 'values-section-title';
    szTitle.textContent = 'Size Modifiers';
    body.appendChild(szTitle);

    const szGrid = document.createElement('div');
    szGrid.className = 'mod-grid';
    SIZE_ORDER.forEach(id => {
      const s = SIZE_MODIFIERS[id];
      const chip = document.createElement('div');
      chip.className = 'mod-chip';
      chip.innerHTML = `<span class="sz-pill ${s.cssClass}">${s.label}</span>×${s.mult.toFixed(2)} value · ${s.dropMin}–${s.dropMax} drops · ×${s.hpMult.toFixed(2)} HP`;
      szGrid.appendChild(chip);
    });
    body.appendChild(szGrid);

    const mutTitle = document.createElement('div');
    mutTitle.className = 'values-section-title';
    mutTitle.textContent = 'Plating Mutations';
    body.appendChild(mutTitle);

    const mutGrid = document.createElement('div');
    mutGrid.className = 'mod-grid';
    MUTATION_ORDER.forEach(id => {
      const m = MUTATIONS[id];
      const chip = document.createElement('div');
      chip.className = 'mod-chip';
      const label = m.label || 'Standard';
      chip.innerHTML = `<span class="${m.cssClass}" style="font-weight:700">${label}</span> · ×${m.mult.toFixed(2)}`;
      mutGrid.appendChild(chip);
    });
    body.appendChild(mutGrid);

    const tableTitle = document.createElement('div');
    tableTitle.className = 'values-section-title';
    tableTitle.textContent = 'Ore Base & Mutated Values (Normal Size)';
    body.appendChild(tableTitle);

    const wrap = document.createElement('div');
    wrap.className = 'values-table-wrap';
    const rowsHtml = ORE_IDS.map(oid => {
      const ore = ORES[oid];
      const locked = pickBP < ore.hardness;
      const vRust = getOreUnitValue(oid, 'normal', 'rust');
      const vSilver = getOreUnitValue(oid, 'normal', 'silver');
      const vGold = getOreUnitValue(oid, 'normal', 'gold');
      const vDiamond = getOreUnitValue(oid, 'normal', 'diamond');
      const vCrystal = getOreUnitValue(oid, 'normal', 'crystal');
      return `
        <tr class="${locked ? 'locked' : ''}">
          <td><span class="ore-dot" style="background:${ore.hex};color:${ore.hex}"></span><strong>${ore.name}</strong></td>
          <td>${locked ? '🔒 ' : ''}${ore.hardness}</td>
          <td>$${ore.val.toLocaleString()}</td>
          <td class="val-neg">$${vRust.toLocaleString()}</td>
          <td class="mut-silver">$${vSilver.toLocaleString()}</td>
          <td class="mut-gold">$${vGold.toLocaleString()}</td>
          <td class="mut-diamond">$${vDiamond.toLocaleString()}</td>
          <td class="mut-crystal">$${vCrystal.toLocaleString()}</td>
        </tr>`;
    }).join('');

    wrap.innerHTML = `
      <table class="values-table">
        <thead>
          <tr>
            <th>Ore</th>
            <th>BP</th>
            <th>Base</th>
            <th>Rust 0.6×</th>
            <th>Silver 1.65×</th>
            <th>Gold 2.6×</th>
            <th>Diamond 4×</th>
            <th>Crystal 6.5×</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>`;
    body.appendChild(wrap);
  } else if (activeTab === 'picks') {
    PICKAXES.forEach(p => {
      const owned = state.ownedPicks.has(p.id);
      const eq = state.pickTier === p.id;
      const hex = '#' + p.gem.toString(16).padStart(6, '0');
      const row = document.createElement('div');
      row.className = 'shop-row' + (eq ? ' equipped' : '');
      row.innerHTML = `
        <div class="item-swatch" style="background:${hex};color:${hex}"></div>
        <div class="item-info">
          <div class="item-name">${p.name}</div>
          <div class="item-meta">Dmg ${p.minD.toLocaleString()}–${p.maxD.toLocaleString()} · Crit ${Math.round(p.crit * 100)}% (×${p.mult}) · Speed ${p.speed}x · ${getPickBreakLabel(p)}</div>
        </div>
        <button class="btn-shop" ${(!owned && state.gold < p.cost) || eq ? 'disabled' : ''}>
          ${eq ? 'Equipped' : owned ? 'Equip' : '$' + p.cost.toLocaleString()}
        </button>`;
      row.querySelector('button').addEventListener('click', () => {
        if (owned) {
          state.pickTier = p.id;
          updatePickaxeVisuals();
          sayBram(BRAM_LINES.equip);
          renderShop();
          return;
        }
        if (state.gold >= p.cost) {
          state.gold -= p.cost;
          state.ownedPicks.add(p.id);
          state.pickTier = p.id;
          state.boughtThisVisit = true;
          bramState.nodTimer = 0.65;
          updatePickaxeVisuals();
          sfxCoin();
          renderShop();
          sayBram(p.id >= 9 ? BRAM_LINES.buyPickHigh : BRAM_LINES.buyPick);
          showToast(`Purchased ${p.name}!`, 'gold');
        }
      });
      body.appendChild(row);
    });
  } else {
    BACKPACKS.forEach(bp => {
      const owned = state.ownedPacks.has(bp.id);
      const eq = state.packTier === bp.id;
      const hex = '#' + bp.accent.toString(16).padStart(6, '0');
      const row = document.createElement('div');
      row.className = 'shop-row' + (eq ? ' equipped' : '');
      row.innerHTML = `
        <div class="item-swatch" style="background:${hex};color:${hex}"></div>
        <div class="item-info">
          <div class="item-name">${bp.name}</div>
          <div class="item-meta">Capacity: ${bp.cap.toLocaleString()} ores</div>
        </div>
        <button class="btn-shop" ${(!owned && state.gold < bp.cost) || eq ? 'disabled' : ''}>
          ${eq ? 'Equipped' : owned ? 'Equip' : '$' + bp.cost.toLocaleString()}
        </button>`;
      row.querySelector('button').addEventListener('click', () => {
        if (owned) {
          state.packTier = bp.id;
          updateBackpackVisuals();
          sayBram(BRAM_LINES.equip);
          renderShop();
          return;
        }
        if (state.gold >= bp.cost) {
          state.gold -= bp.cost;
          state.ownedPacks.add(bp.id);
          state.packTier = bp.id;
          state.boughtThisVisit = true;
          bramState.nodTimer = 0.65;
          updateBackpackVisuals();
          sfxCoin();
          renderShop();
          sayBram(bp.id >= 8 ? BRAM_LINES.buyPackHigh : BRAM_LINES.buyPack);
          showToast(`Purchased ${bp.name}!`, 'gold');
        }
      });
      body.appendChild(row);
    });
  }
}
