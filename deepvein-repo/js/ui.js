import {
  ORES, DROP_SIZES, PICKAXES, BACKPACKS, BRAM_LINES,
  getOreUnitValue, getPickBreakLabel
} from './data.js';
import {
  state, getTotalOres, getPackCap,
  bramState, pickRandomLine, sayBram
} from './state.js';
import { camera, renderer } from './scene.js';
import { updatePickaxeVisuals, updateBackpackVisuals, redrawPackScreen } from './viewmodel.js';
import { sfxCoin } from './audio.js';

// =========================================================================
// 14. UI HELPERS (Toasts, Floating Damage/CLANG, Shop)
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
    if (t < 1) requestAnimationFrame(anim); else el.remove();
  };
  anim();
}

export function updateShopGoldUI() {
  document.getElementById('shop-gold').textContent = '$' + state.gold.toLocaleString();
}

let activeTab = 'sell';
export function openShop() {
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
  if (state.started && renderer.domElement.requestPointerLock) {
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
  updateShopGoldUI();
  const body = document.getElementById('shop-body');
  body.innerHTML = '';

  if (activeTab === 'sell') {
    const entries = Object.entries(state.inv).filter(([, c]) => c > 0);
    if (entries.length === 0) {
      body.innerHTML = `<div style="text-align:center;color:#999;padding:28px 0;">Your backpack is empty (${getTotalOres()}/${getPackCap()}). Go mine some ore!</div>`;
      return;
    }
    let grandTotal = 0;
    entries.forEach(([key, count]) => {
      const [oreId, sizeId] = key.split('|');
      const ore = ORES[oreId];
      const sz = DROP_SIZES[sizeId] || DROP_SIZES.medium;
      const unit = getOreUnitValue(oreId, sz.id);
      const sub = unit * count;
      grandTotal += sub;
      const row = document.createElement('div'); row.className = 'shop-row';
      row.innerHTML = `
        <div class="item-swatch" style="background:${ore.hex};color:${ore.hex}"></div>
        <div class="item-info">
          <div class="item-name">${sz.label} ${ore.name} × ${count}</div>
          <div class="item-meta">${sz.label} · $${unit.toLocaleString()} each · Subtotal: $${sub.toLocaleString()}</div>
        </div>
        <button class="btn-shop">Sell $${sub.toLocaleString()}</button>`;
      row.querySelector('button').addEventListener('click', () => {
        state.gold += sub; state.inv[key] = 0;
        bramState.nodTimer = 0.55;
        sfxCoin(); redrawPackScreen(); renderShop();
        sayBram(sub >= 100 ? BRAM_LINES.sellBig : BRAM_LINES.sellSmall);
        showToast(`Sold ${count} ${sz.label} ${ore.name} for $${sub.toLocaleString()}`, 'gold');
      });
      body.appendChild(row);
    });
    const sellAll = document.createElement('button');
    sellAll.className = 'btn-shop sell-all';
    sellAll.textContent = `Sell All Ores (+$${grandTotal.toLocaleString()})`;
    sellAll.addEventListener('click', () => {
      state.gold += grandTotal; state.inv = {};
      bramState.nodTimer = 0.55;
      sfxCoin(); redrawPackScreen(); renderShop();
      sayBram(grandTotal >= 100 ? BRAM_LINES.sellBig : BRAM_LINES.sellSmall);
      showToast(`Sold all ores for $${grandTotal.toLocaleString()}!`, 'gold');
    });
    body.appendChild(sellAll);
  } else if (activeTab === 'picks') {
    PICKAXES.forEach(p => {
      const owned = state.ownedPicks.has(p.id);
      const eq = state.pickTier === p.id;
      const row = document.createElement('div');
      row.className = 'shop-row' + (eq ? ' equipped' : '');
      row.innerHTML = `
        <div class="item-swatch" style="background:#${p.gem.toString(16).padStart(6,'0')};color:#${p.gem.toString(16).padStart(6,'0')}"></div>
        <div class="item-info">
          <div class="item-name">${p.name}</div>
          <div class="item-meta">Dmg ${p.minD}–${p.maxD} · Crit ${Math.round(p.crit*100)}% (×${p.mult}) · Speed ${p.speed}x · ${getPickBreakLabel(p.id)}</div>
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
          updatePickaxeVisuals(); sfxCoin(); renderShop();
          if (p.id === 5) sayBram(BRAM_LINES.buyPick5);
          else if (p.id === 6) sayBram(BRAM_LINES.buyPick6);
          else sayBram(BRAM_LINES.buyPick);
          showToast(`Purchased ${p.name}!`, 'gold');
        }
      });
      body.appendChild(row);
    });
  } else {
    BACKPACKS.forEach(bp => {
      const owned = state.ownedPacks.has(bp.id);
      const eq = state.packTier === bp.id;
      const row = document.createElement('div');
      row.className = 'shop-row' + (eq ? ' equipped' : '');
      row.innerHTML = `
        <div class="item-swatch" style="background:#${bp.accent.toString(16).padStart(6,'0')};color:#${bp.accent.toString(16).padStart(6,'0')}"></div>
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
          updateBackpackVisuals(); sfxCoin(); renderShop();
          if (bp.id === 5) sayBram(BRAM_LINES.buyPack5);
          else sayBram(BRAM_LINES.buyPack);
          showToast(`Purchased ${bp.name}!`, 'gold');
        }
      });
      body.appendChild(row);
    });
  }
}
