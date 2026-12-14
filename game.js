/* ============================================================================
   Last Bridge Z - Exact Engine Mechanics from libil2cpp.so
   - Calm, Authentic Zombie & Gate Speeds
   - Exact x2 Coin Scaling per Level + x2 every 5 Revenue Upgrades
   - 30 Levels Map Clamp (LevelDataInfo.GetLevel)
   - Cooldown + Per-Step HP Gate System (GateSingle / GateMulti)
   - Level-Win Reset (Resets FireRate/Damage/Weapon, Keeps Revenue)
   - Strong Enemy Magnet + No-Bypass Enforcement
   Updated File 2 of 2: game.js
   Requires: THREE (r128), data.js, models.js
   ============================================================================ */

(function () {
  "use strict";

  const THREE = window.THREE;
  const GD = window.GameData;
  const GM = window.GameModels;
  const Save = window.SaveSystem;
  const SFX = window.SoundFX;
  const C = GD.CONSTANTS;

  /* --------------------------------------------------------------------------
     DOM REFERENCES
     -------------------------------------------------------------------------- */
  const el = {
    canvasWrap: document.getElementById("game-canvas-container"),
    floatingLayer: document.getElementById("floating-layer"),
    btnSettings: document.getElementById("btn-settings"),
    btnShop: document.getElementById("btn-shop"),
    btnPause: document.getElementById("btn-pause"),
    levelBadge: document.getElementById("level-badge"),
    progressWrap: document.getElementById("level-progress-wrap"),
    progressFill: document.getElementById("level-progress-fill"),
    coinValue: document.getElementById("coin-value"),
    gemValue: document.getElementById("gem-value"),
    dpsValue: document.getElementById("dps-value"),
    squadValue: document.getElementById("squad-value"),
    weaponName: document.getElementById("weapon-name"),
    bossWarning: document.getElementById("boss-warning"),
    bossHpWrap: document.getElementById("boss-hp-wrap"),
    bossName: document.getElementById("boss-name"),
    bossHpFill: document.getElementById("boss-hp-fill"),
    bossHpText: document.getElementById("boss-hp-text"),
    sideActions: document.getElementById("side-actions"),
    btnEndless: document.getElementById("btn-endless"),
    endlessBestTag: document.getElementById("endless-best-tag"),
    btnThemeCycle: document.getElementById("btn-theme-cycle"),
    themeShortLabel: document.getElementById("theme-short-label"),
    btnBonusSoldier: document.getElementById("btn-bonus-soldier"),
    startOverlay: document.getElementById("start-overlay"),
    tapZone: document.getElementById("tap-zone"),
    // Upgrade cards
    btnUpgFireRate: document.getElementById("btn-upg-firerate"),
    lvlFireRate: document.getElementById("lvl-firerate"),
    segFireRate: document.getElementById("seg-firerate"),
    costFireRate: document.getElementById("cost-firerate"),
    btnUpgDamage: document.getElementById("btn-upg-damage"),
    lvlDamage: document.getElementById("lvl-damage"),
    segDamage: document.getElementById("seg-damage"),
    costDamage: document.getElementById("cost-damage"),
    btnUpgRevenue: document.getElementById("btn-upg-revenue"),
    valRevenue: document.getElementById("val-revenue"),
    lvlRevenue: document.getElementById("lvl-revenue"),
    segRevenue: document.getElementById("seg-revenue"),
    costRevenue: document.getElementById("cost-revenue"),
    // Modals
    modalWin: document.getElementById("modal-win"),
    winSubtitle: document.getElementById("win-subtitle"),
    winCoins: document.getElementById("win-coins"),
    winGems: document.getElementById("win-gems"),
    btnWinX2: document.getElementById("btn-win-x2"),
    btnWinNext: document.getElementById("btn-win-next"),
    modalLose: document.getElementById("modal-lose"),
    loseRibbonText: document.getElementById("lose-ribbon-text"),
    loseSubtitle: document.getElementById("lose-subtitle"),
    loseCoins: document.getElementById("lose-coins"),
    btnLoseRevive: document.getElementById("btn-lose-revive"),
    btnLoseRetry: document.getElementById("btn-lose-retry"),
    modalPause: document.getElementById("modal-pause"),
    btnResume: document.getElementById("btn-resume"),
    btnRestart: document.getElementById("btn-restart"),
    btnHome: document.getElementById("btn-home"),
    modalSettings: document.getElementById("modal-settings"),
    toggleSound: document.getElementById("toggle-sound"),
    toggleVibe: document.getElementById("toggle-vibe"),
    toggleHq: document.getElementById("toggle-hq"),
    themePicker: document.getElementById("theme-picker"),
    btnResetSave: document.getElementById("btn-reset-save"),
    btnCloseSettings: document.getElementById("btn-close-settings"),
    modalShop: document.getElementById("modal-shop"),
    shopTabs: document.querySelectorAll(".shop-tab"),
    shopSkinsGrid: document.getElementById("shop-skins-grid"),
    shopWeaponsGrid: document.getElementById("shop-weapons-grid"),
    btnCloseShop: document.getElementById("btn-close-shop"),
    toastMsg: document.getElementById("toast-msg")
  };

  /* --------------------------------------------------------------------------
     THREE.JS CORE STATE
     -------------------------------------------------------------------------- */
  let scene, camera, renderer, env;
  let crowdGroup, worldGroup, fxGroup;
  const baseCameraPos = new THREE.Vector3(0, 12.6, 14.4);
  const cameraLookAt = new THREE.Vector3(0, 0.7, -11.5);

  /* --------------------------------------------------------------------------
     RUNTIME GAME STATE
     -------------------------------------------------------------------------- */
  const state = {
    mode: "lobby", // "lobby" | "playing" | "paused" | "win" | "lose"
    isEndless: false,
    time: 0,
    shake: 0,
    playerX: 0,
    targetX: 0,
    strafeVel: 0,
    squadCount: 1,
    bonusStartingSquad: 0,
    weaponTier: 1,
    inStageRateBonus: 0,
    fireCooldown: 0,
    runCoins: 0,
    runKills: 0,
    distance: 0,
    totalDistance: 200,
    marchSpeed: C.BASE_MARCH_SPEED,
    pendingEvents: [],
    endlessWaveIndex: 0,
    endlessNextZ: -26,
    activeBoss: null,
    bossWarned: false,
    winBonusClaimed: false,
    pendingWinCoins: 0,
    pendingWinGems: 0,
    // Active entities
    soldiers: [],
    bullets: [],
    enemies: [],
    gates: [],
    chests: [],
    towers: [],
    barrels: [],
    particles: [],
    coins3d: []
  };

  const input = {
    dragging: false,
    lastClientX: 0,
    keys: { left: false, right: false }
  };

  let toastTimer = null;

  /* --------------------------------------------------------------------------
     HELPERS
     -------------------------------------------------------------------------- */
  function getCurrentTheme() {
    const id = Save.data.themeId || "tunnel";
    return GD.THEMES.find((t) => t.id === id) || GD.THEMES[0];
  }

  function getCurrentSkin() {
    const id = Save.data.equippedSkin || "officer";
    return GD.SKINS.find((s) => s.id === id) || GD.SKINS[0];
  }

  function getCurrentWeapon() {
    return GD.WEAPONS[Math.max(0, Math.min(GD.WEAPONS.length - 1, state.weaponTier - 1))];
  }

  function getEffectiveCoinLevel() {
    if (state.isEndless) {
      return Math.max(1, Math.floor(state.endlessWaveIndex / 2) + 1);
    }
    return Save.data.level;
  }

  function showToast(msg) {
    el.toastMsg.textContent = msg;
    el.toastMsg.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toastMsg.classList.add("hidden"), 1800);
  }

  function spawnFloatingText(text, worldPos, cls) {
    const v = worldPos.clone();
    v.project(camera);
    if (v.z > 1) return;
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;

    const div = document.createElement("div");
    div.className = "float-pop " + (cls || "");
    div.textContent = text;
    div.style.left = Math.max(36, Math.min(window.innerWidth - 36, x)) + "px";
    div.style.top = Math.max(54, Math.min(window.innerHeight - 90, y)) + "px";
    el.floatingLayer.appendChild(div);
    setTimeout(() => div.remove(), 1050);
  }

  function spawnBurst(pos, color, count, speed) {
    const cap = Save.data.settings.hq ? count : Math.max(3, Math.floor(count * 0.5));
    for (let i = 0; i < cap; i++) {
      if (state.particles.length > 95) break;
      const mesh = GM.createParticleMesh(color);
      mesh.position.copy(pos);
      mesh.position.y += 0.35 + Math.random() * 0.5;
      fxGroup.add(mesh);
      const angle = Math.random() * Math.PI * 2;
      const spd = (speed || 6) * (0.45 + Math.random() * 0.85);
      state.particles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 3.4 + Math.random() * 5.0,
        vz: Math.sin(angle) * spd,
        life: 0.32 + Math.random() * 0.24,
        maxLife: 0.56
      });
    }
  }

  function spawnFlyingCoin(pos, count) {
    const n = count || 1;
    for (let i = 0; i < n; i++) {
      if (state.coins3d.length > 34) break;
      const mesh = GM.createCoinMesh();
      mesh.position.set(pos.x, 0.9, pos.z);
      fxGroup.add(mesh);
      state.coins3d.push({
        mesh,
        vy: 4.5 + Math.random() * 2.8,
        vx: (Math.random() - 0.5) * 3.8,
        vz: (Math.random() - 0.5) * 2.0,
        life: 0.72
      });
    }
  }

  /* --------------------------------------------------------------------------
     THREE.JS INITIALIZATION
     -------------------------------------------------------------------------- */
  function initThree() {
    scene = new THREE.Scene();

    const w = window.innerWidth;
    const h = window.innerHeight;
    camera = new THREE.PerspectiveCamera(46, w / h, 0.5, 200);
    camera.position.copy(baseCameraPos);
    camera.lookAt(cameraLookAt);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(w, h);
    renderer.outputEncoding = THREE.sRGBEncoding;
    applyGraphicsQuality();
    el.canvasWrap.appendChild(renderer.domElement);

    env = GM.createEnvironment(scene, getCurrentTheme());

    crowdGroup = new THREE.Group();
    worldGroup = new THREE.Group();
    fxGroup = new THREE.Group();
    scene.add(crowdGroup, worldGroup, fxGroup);

    onResize();
    window.addEventListener("resize", onResize);
  }

  function applyGraphicsQuality() {
    const hq = Save.data.settings.hq;
    renderer.setPixelRatio(hq ? Math.min(window.devicePixelRatio || 1, 2) : 1);
    renderer.shadowMap.enabled = hq;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.fov = w / h < 0.56 ? 52 : 45;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  /* --------------------------------------------------------------------------
     CROWD FORMATION & SOLDIER MANAGEMENT (CrowdConfig spacing = 0.7)
     -------------------------------------------------------------------------- */
  function getCrowdRadius() {
    const vis = Math.min(state.squadCount, C.MAX_VISUAL_SOLDIERS);
    return 0.44 + Math.sqrt(Math.max(0, vis - 1)) * 0.29;
  }

  function getFormationOffset(index) {
    if (index === 0) return { x: 0, z: 0 };
    const goldenAngle = 2.39996323;
    const r = C.CROWD_SPACING * 0.48 * Math.sqrt(index);
    const theta = index * goldenAngle;
    return {
      x: Math.cos(theta) * r * 1.08,
      z: Math.sin(theta) * r * 0.8
    };
  }

  function syncSoldiersVisual() {
    const targetVis = Math.max(0, Math.min(state.squadCount, C.MAX_VISUAL_SOLDIERS));
    const skin = getCurrentSkin();

    while (state.soldiers.length < targetVis) {
      const idx = state.soldiers.length;
      const mesh = GM.createSoldier(skin, state.weaponTier);
      const pos = getFormationOffset(idx);
      mesh.position.set(pos.x, 0, pos.z);
      crowdGroup.add(mesh);
      state.soldiers.push({
        mesh,
        targetOffsetX: pos.x,
        targetOffsetZ: pos.z,
        phase: idx * 0.72
      });
    }

    while (state.soldiers.length > targetVis) {
      const removed = state.soldiers.pop();
      crowdGroup.remove(removed.mesh);
    }

    for (let i = 0; i < state.soldiers.length; i++) {
      const off = getFormationOffset(i);
      state.soldiers[i].targetOffsetX = off.x;
      state.soldiers[i].targetOffsetZ = off.z;
      GM.updateSoldierWeapon(state.soldiers[i].mesh, state.weaponTier);
    }
  }

  function changeSquad(delta, worldPos) {
    const prev = state.squadCount;
    state.squadCount = Math.max(0, Math.min(350, Math.round(state.squadCount + delta)));
    const diff = state.squadCount - prev;
    syncSoldiersVisual();
    updateLiveHUD();

    if (worldPos && diff !== 0) {
      const txt = diff > 0 ? `+${diff} 👮` : `${diff} 👮`;
      spawnFloatingText(txt, worldPos, diff > 0 ? "pop-plus" : "pop-minus");
    }

    if (state.squadCount <= 0 && state.mode === "playing") {
      triggerDefeat();
    }
  }

  function upgradeInStageWeapon(delta, worldPos) {
    const prev = state.weaponTier;
    state.weaponTier = Math.max(1, Math.min(GD.WEAPONS.length, state.weaponTier + delta));
    if (state.weaponTier > prev) {
      syncSoldiersVisual();
      const w = getCurrentWeapon();
      SFX.weaponUp();
      spawnBurst(new THREE.Vector3(state.playerX, 0.9, C.PLAYER_Z), w.bulletColor, 18, 8);
      spawnFloatingText(`${w.icon} ${w.name.toUpperCase()}!`, worldPos || new THREE.Vector3(state.playerX, 2.2, C.PLAYER_Z), "pop-weapon");
    } else {
      changeSquad(4, worldPos || new THREE.Vector3(state.playerX, 2.0, C.PLAYER_Z));
    }
    updateLiveHUD();
  }

  function applySkinToAllSoldiers() {
    const skin = getCurrentSkin();
    state.soldiers.forEach((s) => GM.applySkinToSoldier(s.mesh, skin));
  }

  /* --------------------------------------------------------------------------
     WORLD CLEANUP & EVENT SPAWNING
     -------------------------------------------------------------------------- */
  function clearWorldEntities() {
    const clearList = (arr, parent) => {
      while (arr.length) {
        const item = arr.pop();
        if (item.mesh) parent.remove(item.mesh);
      }
    };
    clearList(state.bullets, fxGroup);
    clearList(state.enemies, worldGroup);
    clearList(state.gates, worldGroup);
    clearList(state.chests, worldGroup);
    clearList(state.towers, worldGroup);
    clearList(state.barrels, worldGroup);
    clearList(state.particles, fxGroup);
    clearList(state.coins3d, fxGroup);

    state.activeBoss = null;
    state.bossWarned = false;
    el.bossWarning.classList.add("hidden");
    el.bossHpWrap.classList.add("hidden");
  }

  function applyGateConfig(gate) {
    const cfg = GD.GateConfigHelper.tryGetConfig(gate.gateConfigs, gate.value);
    gate.coolDown = cfg.coolDown;
    gate.maxHp = cfg.damageLevel;
    gate.hp = cfg.damageLevel;
  }

  function spawnEvent(ev, zOverride) {
    const zPos = zOverride !== undefined ? zOverride : ev.z;

    if (ev.type === "gate") {
      const gate = {
        op: ev.op,
        value: ev.value,
        maxValue: ev.maxValue !== undefined ? ev.maxValue : (ev.isDecimal ? 2.2 : 40),
        isDecimal: Boolean(ev.isDecimal),
        shootable: Boolean(ev.shootable),
        step: ev.step || 1,
        gateConfigs: ev.gateConfigs || null,
        coolDown: 0.14,
        timeNextHit: 0,
        hp: 2.5,
        maxHp: 2.5,
        width: ev.width || 4.8,
        pairKey: Math.round(ev.z),
        triggered: false,
        mesh: null
      };
      applyGateConfig(gate);
      gate.mesh = GM.createGateMesh(gate);
      gate.mesh.position.set(ev.x, 0, zPos);
      worldGroup.add(gate.mesh);
      state.gates.push(gate);
    } else if (ev.type === "chest") {
      const chest = {
        hp: ev.hp,
        maxHp: ev.hp,
        rewardCoins: ev.rewardCoins || 50,
        givesWeapon: Boolean(ev.givesWeapon),
        destroyed: false,
        mesh: null
      };
      chest.mesh = GM.createChestMesh(chest);
      chest.mesh.position.set(ev.x, 0, zPos);
      worldGroup.add(chest.mesh);
      state.chests.push(chest);
    } else if (ev.type === "tireTower") {
      const tower = {
        hp: ev.hp,
        maxHp: ev.hp,
        rewardType: ev.rewardType,
        rewardValue: ev.rewardValue,
        tiers: ev.tiers || 2,
        destroyed: false,
        mesh: null
      };
      tower.mesh = GM.createTireTowerMesh(tower);
      tower.mesh.position.set(ev.x, 0, zPos);
      worldGroup.add(tower.mesh);
      state.towers.push(tower);
    } else if (ev.type === "barrel") {
      const barrel = {
        hp: ev.hp,
        maxHp: ev.hp,
        blastRadius: ev.blastRadius || 5.0,
        blastDamage: ev.blastDamage || 90,
        destroyed: false,
        mesh: null
      };
      barrel.mesh = GM.createBarrelMesh(barrel.hp);
      barrel.mesh.position.set(ev.x, 0, zPos);
      worldGroup.add(barrel.mesh);
      state.barrels.push(barrel);
    } else if (ev.type === "wave") {
      const spec = GD.ENEMY_TYPES[ev.enemyType] || GD.ENEMY_TYPES.walker;
      const count = ev.count || 10;
      const rows = Math.max(1, ev.rows || 2);
      const cols = Math.max(1, Math.ceil(count / rows));
      const spanX = (ev.spreadX || 3.4) * 2;
      const colStep = cols > 1 ? spanX / (cols - 1) : 0;

      for (let i = 0; i < count; i++) {
        if (state.enemies.length >= C.MAX_ACTIVE_ZOMBIES) break;
        const r = Math.floor(i / cols);
        const c = i % cols;
        const baseX = cols > 1 ? ev.x - spanX * 0.5 + c * colStep : ev.x;
        const rx = baseX + (Math.random() - 0.5) * 0.45;
        const clampedX = Math.max(-C.LANE_LIMIT_X, Math.min(C.LANE_LIMIT_X, rx));
        const rz = zPos - r * 1.45 - Math.random() * 0.4;

        const mesh = GM.createEnemyMesh(spec, false);
        mesh.position.set(clampedX, 0, rz);
        worldGroup.add(mesh);
        state.enemies.push({
          mesh,
          spec,
          hp: Math.round(ev.hp * spec.hpMult),
          maxHp: Math.round(ev.hp * spec.hpMult),
          speed: spec.speed,
          isBoss: false,
          isEndlessBoss: false,
          phase: Math.random() * Math.PI * 2,
          attackCd: 0
        });
      }
    } else if (ev.type === "boss") {
      const spec = ev.bossSpec;
      const mesh = GM.createEnemyMesh(spec, true);
      mesh.position.set(ev.x || 0, 0, zPos);
      worldGroup.add(mesh);
      const boss = {
        mesh,
        spec,
        hp: ev.hp,
        maxHp: ev.hp,
        speed: spec.speed,
        isBoss: true,
        isEndlessBoss: Boolean(ev.isEndlessBoss),
        phase: 0,
        attackCd: 0
      };
      state.enemies.push(boss);
      state.activeBoss = boss;
    }
  }

  /* --------------------------------------------------------------------------
     LOBBY & STAGE LIFECYCLE
     -------------------------------------------------------------------------- */
  function enterLobby() {
    clearWorldEntities();
    state.mode = "lobby";
    state.isEndless = false;
    state.playerX = 0;
    state.targetX = 0;
    state.strafeVel = 0;
    crowdGroup.position.set(0, 0, C.PLAYER_Z);

    state.weaponTier = 1;
    state.inStageRateBonus = 0;
    state.squadCount = 1 + state.bonusStartingSquad;
    state.runCoins = 0;
    state.runKills = 0;
    state.distance = 0;
    state.marchSpeed = C.BASE_MARCH_SPEED;
    syncSoldiersVisual();

    const stage = GD.buildStageEvents(Save.data.level);
    state.totalDistance = stage.totalDistance;
    state.pendingEvents = stage.events.slice();
    spawnUpcomingEvents(58);

    hideAllModals();
    el.startOverlay.classList.remove("hidden");
    el.sideActions.classList.remove("hidden");
    el.btnSettings.classList.remove("hidden");
    el.btnShop.classList.remove("hidden");
    el.btnPause.classList.add("hidden");
    el.progressWrap.classList.add("hidden");

    updateAllUI();
  }

  function startStage(isEndless) {
    SFX.init();
    state.isEndless = Boolean(isEndless);
    state.mode = "playing";
    state.runCoins = 0;
    state.runKills = 0;
    state.distance = 0;
    state.fireCooldown = 0;
    state.winBonusClaimed = false;

    state.weaponTier = 1;
    state.inStageRateBonus = 0;
    state.squadCount = 1 + state.bonusStartingSquad;
    state.bonusStartingSquad = 0;
    syncSoldiersVisual();

    if (state.isEndless) {
      clearWorldEntities();
      state.pendingEvents = [];
      state.endlessWaveIndex = 0;
      state.endlessNextZ = -24;
      state.marchSpeed = C.BASE_MARCH_SPEED * 1.06;
      feedEndlessChunks();
    } else {
      if (state.enemies.length === 0 && state.gates.length === 0 && state.chests.length === 0) {
        const stage = GD.buildStageEvents(Save.data.level);
        state.totalDistance = stage.totalDistance;
        state.pendingEvents = stage.events.slice();
        spawnUpcomingEvents(58);
      }
      // Gentle speed increase across levels (calm pacing like the original game)
      state.marchSpeed = C.BASE_MARCH_SPEED + Math.min(1.2, (Save.data.level - 1) * 0.05);
    }

    hideAllModals();
    el.startOverlay.classList.add("hidden");
    el.sideActions.classList.add("hidden");
    el.btnSettings.classList.add("hidden");
    el.btnShop.classList.add("hidden");
    el.btnPause.classList.remove("hidden");
    el.progressWrap.classList.toggle("hidden", state.isEndless);
    el.progressFill.style.width = "0%";

    updateAllUI();
  }

  function spawnUpcomingEvents(lookAhead) {
    const remaining = [];
    for (let i = 0; i < state.pendingEvents.length; i++) {
      const ev = state.pendingEvents[i];
      const worldZ = ev.z + state.distance;
      if (worldZ >= -lookAhead) {
        spawnEvent(ev, worldZ);
      } else {
        remaining.push(ev);
      }
    }
    state.pendingEvents = remaining;
  }

  function feedEndlessChunks() {
    while (state.endlessNextZ + state.distance > -88) {
      const chunk = GD.buildEndlessChunk(state.endlessWaveIndex, state.endlessNextZ);
      for (let i = 0; i < chunk.length; i++) {
        state.pendingEvents.push(chunk[i]);
      }
      state.endlessWaveIndex++;
      state.endlessNextZ -= 36;
    }
    spawnUpcomingEvents(76);
  }

  /* --------------------------------------------------------------------------
     SHOOTING & COMBAT (Exact Weapon1..8 + Cooldown-Based Gate Hits)
     -------------------------------------------------------------------------- */
  function updateShooting(dt) {
    if (state.squadCount <= 0 || state.soldiers.length === 0) return;

    const w = getCurrentWeapon();
    const fireRateMul = GD.Upgrades.getFireRateMul(Save.data.fireRateLvl, state.isEndless);
    const dmgMul = GD.Upgrades.getDamageMul(Save.data.damageLvl, state.isEndless);
    const rateBonusMult = 1 + state.inStageRateBonus / 100;

    const shotsPerSec = w.fireRate * fireRateMul * rateBonusMult;
    const interval = 1 / Math.max(0.8, shotsPerSec);

    state.fireCooldown -= dt;
    if (state.fireCooldown > 0) return;
    state.fireCooldown = interval;

    const maxShooters = Math.min(state.soldiers.length, 14);
    const dmgPerSoldier = w.damageMult * dmgMul;
    const totalVolleyDmg = dmgPerSoldier * state.squadCount;
    const dmgPerBullet = totalVolleyDmg / (maxShooters * w.pellets);

    const step = state.soldiers.length / maxShooters;
    for (let i = 0; i < maxShooters; i++) {
      if (state.bullets.length >= C.MAX_ACTIVE_BULLETS) break;
      const soldierObj = state.soldiers[Math.floor(i * step)];
      soldierObj.mesh.userData.recoil = 1.0;

      const spawnX = crowdGroup.position.x + soldierObj.mesh.position.x + 0.14;
      const spawnZ = crowdGroup.position.z + soldierObj.mesh.position.z - 0.65;

      for (let p = 0; p < w.pellets; p++) {
        const mesh = GM.createBulletMesh(w.bulletColor, w.bulletScale);
        mesh.position.set(spawnX, 0.78, spawnZ);
        fxGroup.add(mesh);

        let spreadAngle = (Math.random() - 0.5) * w.spread;
        if (w.pellets > 1) {
          const frac = (p / (w.pellets - 1)) - 0.5;
          spreadAngle = frac * w.spread * 2 + (Math.random() - 0.5) * 0.015;
        }

        state.bullets.push({
          mesh,
          vx: Math.sin(spreadAngle) * w.bulletSpeed,
          vz: -Math.cos(spreadAngle) * w.bulletSpeed,
          damage: dmgPerBullet,
          gateDamage: dmgPerBullet * (w.gateHitMul || 1.0),
          pierceLeft: w.pierce,
          splash: w.splash,
          color: w.bulletColor,
          hitSet: new Set()
        });
      }
    }

    SFX.shoot(state.weaponTier);
  }

  function hitGate(gate, damage) {
    if (state.time < gate.timeNextHit) return;
    if (gate.value >= gate.maxValue) return;

    gate.hp -= damage;
    gate.mesh.userData.bounce = 0.14;

    if (gate.hp <= 0) {
      const prevVal = gate.value;
      if (gate.isDecimal) {
        gate.value = Math.min(gate.maxValue, Number((gate.value + gate.step).toFixed(2)));
        if (prevVal < 1.0 && gate.value >= 1.0) {
          SFX.gateGood();
          spawnBurst(gate.mesh.position, 0xfacc15, 10, 6);
        } else {
          SFX.hit();
        }
      } else {
        gate.value = Math.min(gate.maxValue, gate.value + gate.step);
        if (prevVal < 0 && gate.value >= 0) {
          SFX.gateGood();
          spawnBurst(gate.mesh.position, 0x4ade80, 10, 6);
        } else {
          SFX.hit();
        }
      }

      applyGateConfig(gate);
      gate.timeNextHit = state.time + gate.coolDown;
      GM.updateGateVisual(gate);
    }
  }

  function updateBullets(dt) {
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.z += b.vz * dt;

      let remove = b.mesh.position.z < -76 || Math.abs(b.mesh.position.x) > 7.5;
      const bx = b.mesh.position.x;
      const bz = b.mesh.position.z;

      // 1) Shootable Gates
      if (!remove) {
        for (let g = 0; g < state.gates.length; g++) {
          const gate = state.gates[g];
          if (gate.triggered || !gate.shootable) continue;
          const gz = gate.mesh.position.z;
          if (Math.abs(bz - gz) < 0.8 && Math.abs(bx - gate.mesh.position.x) < gate.width * 0.5) {
            hitGate(gate, b.gateDamage);
            remove = true;
            break;
          }
        }
      }

      // 2) Treasure Chests
      if (!remove) {
        for (let ch = 0; ch < state.chests.length; ch++) {
          const chest = state.chests[ch];
          if (chest.destroyed) continue;
          const dx = bx - chest.mesh.position.x;
          const dz = bz - chest.mesh.position.z;
          if (Math.abs(dx) < 0.92 && Math.abs(dz) < 0.85) {
            damageChest(chest, b.damage);
            remove = true;
            break;
          }
        }
      }

      // 3) Tire Towers
      if (!remove) {
        for (let t = 0; t < state.towers.length; t++) {
          const tower = state.towers[t];
          if (tower.destroyed) continue;
          const dx = bx - tower.mesh.position.x;
          const dz = bz - tower.mesh.position.z;
          if (dx * dx + dz * dz < 1.15) {
            damageTireTower(tower, b.damage);
            remove = true;
            break;
          }
        }
      }

      // 4) Explosive Barrels
      if (!remove) {
        for (let k = 0; k < state.barrels.length; k++) {
          const bar = state.barrels[k];
          if (bar.destroyed) continue;
          const dx = bx - bar.mesh.position.x;
          const dz = bz - bar.mesh.position.z;
          if (dx * dx + dz * dz < 0.9) {
            damageBarrel(bar, b.damage);
            remove = true;
            break;
          }
        }
      }

      // 5) Zombies & Bosses
      if (!remove) {
        for (let e = state.enemies.length - 1; e >= 0; e--) {
          const en = state.enemies[e];
          if (en.hp <= 0 || b.hitSet.has(en)) continue;
          const hitR = en.isBoss ? 1.55 : 0.65 * en.spec.scale;
          const dx = bx - en.mesh.position.x;
          const dz = bz - en.mesh.position.z;
          if (dx * dx + dz * dz < hitR * hitR) {
            b.hitSet.add(en);
            damageEnemy(en, b.damage, b.color);

            if (b.splash > 0) {
              spawnBurst(b.mesh.position, 0xf97316, 10, 7);
              state.shake = Math.max(state.shake, 0.16);
              for (let se = state.enemies.length - 1; se >= 0; se--) {
                const other = state.enemies[se];
                if (other === en || other.hp <= 0) continue;
                const sdx = other.mesh.position.x - bx;
                const sdz = other.mesh.position.z - bz;
                if (sdx * sdx + sdz * sdz < b.splash * b.splash) {
                  damageEnemy(other, b.damage * 0.6, 0xfb923c);
                }
              }
            }

            if (b.pierceLeft > 0) {
              b.pierceLeft--;
            } else {
              remove = true;
              break;
            }
          }
        }
      }

      if (remove) {
        fxGroup.remove(b.mesh);
        state.bullets.splice(i, 1);
      }
    }
  }

  function damageChest(chest, dmg) {
    chest.hp -= dmg;
    chest.mesh.userData.bounce = 0.22;
    GM.updateHpLabel(chest.mesh.userData.hpLabel, chest.hp, {
      fontSize: 56,
      color: "#fef08a",
      subText: chest.givesWeapon ? "GUN + $$$" : "TREASURE",
      subSize: 24,
      subColor: chest.givesWeapon ? "#7dd3fc" : "#fde047",
      bg: "rgba(15, 23, 42, 0.78)",
      border: chest.givesWeapon ? "#38bdf8" : "#facc15",
      radius: 20
    });
    SFX.hit();

    if (chest.hp <= 0 && !chest.destroyed) {
      chest.destroyed = true;
      const pos = chest.mesh.position.clone();
      worldGroup.remove(chest.mesh);

      // Exact UpgradeData.GetRevenueBaseTotal() scaling (x2 per level * revenue upgrade)
      const coinMult = GD.Upgrades.getCoinMultiplier(Save.data.revenueLvl, getEffectiveCoinLevel());
      const earned = Math.max(1, Math.round(chest.rewardCoins * coinMult));
      state.runCoins += earned;

      SFX.gateGood();
      spawnBurst(pos, 0xfacc15, 18, 8);
      spawnFlyingCoin(pos, 4);
      spawnFloatingText(`+$${GD.formatNum(earned)} 💰`, pos, "pop-coin");

      if (chest.givesWeapon) {
        upgradeInStageWeapon(1, pos.clone().add(new THREE.Vector3(0, 0.9, 0)));
      }
      updateTopCurrencies();
    }
  }

  function damageTireTower(tower, dmg) {
    tower.hp -= dmg;
    tower.mesh.userData.bounce = 0.22;
    GM.updateHpLabel(tower.mesh.userData.hpLabel, tower.hp);
    SFX.hit();

    if (tower.hp <= 0 && !tower.destroyed) {
      tower.destroyed = true;
      const pos = tower.mesh.position.clone();
      spawnBurst(pos, 0xfacc15, 14, 7);
      worldGroup.remove(tower.mesh);

      if (tower.rewardType === "weapon") {
        upgradeInStageWeapon(tower.rewardValue || 1, pos);
      } else {
        SFX.gateGood();
        changeSquad(tower.rewardValue || 1, pos);
      }
    }
  }

  function damageBarrel(barrel, dmg) {
    barrel.hp -= dmg;
    barrel.mesh.userData.bounce = 0.22;
    GM.updateHpLabel(barrel.mesh.userData.hpLabel, barrel.hp);
    SFX.hit();

    if (barrel.hp <= 0 && !barrel.destroyed) {
      barrel.destroyed = true;
      const pos = barrel.mesh.position.clone();
      worldGroup.remove(barrel.mesh);
      SFX.explosion();
      state.shake = 0.45;
      spawnBurst(pos, 0xf97316, 22, 11);
      spawnBurst(pos, 0xfef08a, 12, 8);
      spawnFloatingText("BOOM! 💥", pos, "pop-crit");

      const rSq = barrel.blastRadius * barrel.blastRadius;
      for (let e = state.enemies.length - 1; e >= 0; e--) {
        const en = state.enemies[e];
        if (en.hp <= 0) continue;
        const dx = en.mesh.position.x - pos.x;
        const dz = en.mesh.position.z - pos.z;
        if (dx * dx + dz * dz <= rSq) {
          damageEnemy(en, barrel.blastDamage, 0xf97316);
        }
      }
    }
  }

  function damageEnemy(en, dmg, hitColor) {
    en.hp -= dmg;
    GM.flashEnemyHit(en.mesh);
    if (en.isBoss) updateBossBar(en);

    if (en.hp <= 0) {
      const pos = en.mesh.position.clone();
      worldGroup.remove(en.mesh);
      const actualIdx = state.enemies.indexOf(en);
      if (actualIdx !== -1) state.enemies.splice(actualIdx, 1);

      state.runKills++;

      // Exact UpgradeData.GetRevenueBaseTotal(): Base doubles (x2) every Level * Revenue upgrade!
      const coinMult = GD.Upgrades.getCoinMultiplier(Save.data.revenueLvl, getEffectiveCoinLevel());
      const earned = Math.max(1, Math.round(en.spec.reward * coinMult));
      state.runCoins += earned;

      spawnBurst(pos, en.spec.skinColor, en.isBoss ? 30 : 7, en.isBoss ? 10 : 5);
      spawnFlyingCoin(pos, en.isBoss ? 6 : 1);

      if (en.isBoss) {
        SFX.explosion();
        state.shake = 0.55;
        state.activeBoss = null;
        el.bossHpWrap.classList.add("hidden");
        spawnFloatingText(`+$${GD.formatNum(earned)} BOSS!`, pos, "pop-coin");
        if (en.isEndlessBoss) {
          Save.data.gems += 1;
          Save.save();
          showToast("BOSS SLAIN! +1 ◆");
          updateTopCurrencies();
        } else {
          triggerVictory();
        }
      } else {
        SFX.zombieDie();
        if (Math.random() < 0.28) {
          spawnFloatingText(`+$${GD.formatNum(earned)}`, pos, "pop-coin");
        }
      }
      updateTopCurrencies();
    } else if (Math.random() < 0.16) {
      spawnBurst(en.mesh.position, hitColor || 0x84cc16, 2, 3.5);
    }
  }

  /* --------------------------------------------------------------------------
     WORLD ENTITIES UPDATE (Authentic Slower Zombie Pacing + No-Bypass Rule)
     -------------------------------------------------------------------------- */
  function updateWorldEntities(dt) {
    const speed = state.marchSpeed;
    const crowdR = getCrowdRadius();
    const pz = C.PLAYER_Z;

    // 1. Gates
    for (let i = state.gates.length - 1; i >= 0; i--) {
      const g = state.gates[i];
      g.mesh.position.z += speed * dt;

      if (g.mesh.userData.bounce > 0) {
        g.mesh.userData.bounce = Math.max(0, g.mesh.userData.bounce - dt * 1.4);
        const s = 1 + g.mesh.userData.bounce * 0.35;
        g.mesh.scale.set(s, s, 1);
      }

      if (!g.triggered && g.mesh.position.z >= pz - 0.9 && g.mesh.position.z <= pz + 1.1) {
        if (Math.abs(state.playerX - g.mesh.position.x) < g.width * 0.5 + 0.4) {
          triggerGate(g);
        }
      }

      if (g.triggered || g.mesh.position.z > C.DESPAWN_Z) {
        worldGroup.remove(g.mesh);
        state.gates.splice(i, 1);
      }
    }

    // 2. Treasure Chests
    for (let i = state.chests.length - 1; i >= 0; i--) {
      const ch = state.chests[i];
      if (ch.destroyed) {
        state.chests.splice(i, 1);
        continue;
      }
      ch.mesh.position.z += speed * dt;
      if (ch.mesh.userData.bounce > 0) {
        ch.mesh.userData.bounce = Math.max(0, ch.mesh.userData.bounce - dt * 1.6);
        const s = 1 + ch.mesh.userData.bounce * 0.3;
        ch.mesh.scale.set(s, s, s);
      }

      if (Math.abs(ch.mesh.position.z - pz) < 1.0 && Math.abs(ch.mesh.position.x - state.playerX) < crowdR + 0.72) {
        ch.destroyed = true;
        worldGroup.remove(ch.mesh);
        state.chests.splice(i, 1);
        SFX.gateBad();
        state.shake = 0.24;
        spawnBurst(new THREE.Vector3(state.playerX, 0.7, pz), 0x92400e, 10, 6);
        changeSquad(-Math.max(1, Math.min(4, Math.ceil(state.squadCount * 0.12))), new THREE.Vector3(state.playerX, 1.8, pz));
        continue;
      }

      if (ch.mesh.position.z > C.DESPAWN_Z) {
        worldGroup.remove(ch.mesh);
        state.chests.splice(i, 1);
      }
    }

    // 3. Tire Towers
    for (let i = state.towers.length - 1; i >= 0; i--) {
      const t = state.towers[i];
      if (t.destroyed) {
        state.towers.splice(i, 1);
        continue;
      }
      t.mesh.position.z += speed * dt;
      const u = t.mesh.userData;
      u.crate.rotation.y += dt * 2.4;
      u.crate.position.y = u.crateBaseY + Math.sin(state.time * 4.5) * 0.14;
      if (u.bounce > 0) {
        u.bounce = Math.max(0, u.bounce - dt * 1.5);
        const s = 1 + u.bounce * 0.35;
        t.mesh.scale.set(s, s, s);
      }

      if (Math.abs(t.mesh.position.z - pz) < 1.0 && Math.abs(t.mesh.position.x - state.playerX) < crowdR + 0.75) {
        t.destroyed = true;
        worldGroup.remove(t.mesh);
        state.towers.splice(i, 1);
        SFX.gateBad();
        state.shake = 0.28;
        spawnBurst(new THREE.Vector3(state.playerX, 0.7, pz), 0x334155, 10, 6);
        changeSquad(-Math.max(1, Math.min(4, Math.ceil(state.squadCount * 0.18))), new THREE.Vector3(state.playerX, 1.8, pz));
        continue;
      }

      if (t.mesh.position.z > C.DESPAWN_Z) {
        worldGroup.remove(t.mesh);
        state.towers.splice(i, 1);
      }
    }

    // 4. Explosive Barrels
    for (let i = state.barrels.length - 1; i >= 0; i--) {
      const b = state.barrels[i];
      if (b.destroyed) {
        state.barrels.splice(i, 1);
        continue;
      }
      b.mesh.position.z += speed * dt;
      if (b.mesh.userData.bounce > 0) {
        b.mesh.userData.bounce = Math.max(0, b.mesh.userData.bounce - dt * 1.6);
        const s = 1 + b.mesh.userData.bounce * 0.35;
        b.mesh.scale.set(s, s, s);
      }

      if (Math.abs(b.mesh.position.z - pz) < 0.95 && Math.abs(b.mesh.position.x - state.playerX) < crowdR + 0.55) {
        damageBarrel(b, b.hp + 10);
        changeSquad(-Math.max(1, Math.min(3, Math.ceil(state.squadCount * 0.14))), new THREE.Vector3(state.playerX, 1.8, pz));
        continue;
      }

      if (b.mesh.position.z > C.DESPAWN_Z) {
        worldGroup.remove(b.mesh);
        state.barrels.splice(i, 1);
      }
    }

    // 5. Enemies & Bosses (Calm Walk Pace + Magnet + No-Bypass Rule)
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const en = state.enemies[i];
      const pos = en.mesh.position;

      // Slower, authentic oncoming speed matching original game feel (~3.4 - 3.8 u/s)
      let advance = speed * 0.48 + en.speed;
      if (en.isBoss) {
        if (pos.z > -52 && !state.bossWarned) {
          state.bossWarned = true;
          SFX.bossWarn();
          el.bossWarning.classList.remove("hidden");
          setTimeout(() => el.bossWarning.classList.add("hidden"), 1800);
          el.bossHpWrap.classList.remove("hidden");
          el.bossName.textContent = en.spec.name;
          updateBossBar(en);
        }
        advance = pos.z > -18 ? en.speed * 1.15 : speed * 0.5 + en.speed * 0.5;
      }

      pos.z += advance * dt;

      // Magnet pull toward player squad
      const distZ = pz - pos.z;
      if (distZ < C.MAGNET_RADIUS && distZ > -1.5) {
        const dx = state.playerX - pos.x;
        const steer = en.isBoss ? 2.2 : C.MAGNET_WEIGHT;
        pos.x += Math.sign(dx) * Math.min(Math.abs(dx), steer * dt);
        pos.x = Math.max(-C.LANE_LIMIT_X, Math.min(C.LANE_LIMIT_X, pos.x));
      }

      GM.animateEnemy(en.mesh, state.time * 0.8, dt, en.phase);

      // Direct melee collision with player crowd
      const dx = pos.x - state.playerX;
      const dz = pos.z - pz;
      const hitDist = crowdR + (en.isBoss ? 1.15 : 0.48);
      if (dx * dx + dz * dz < hitDist * hitDist) {
        if (en.isBoss) {
          en.attackCd -= dt;
          if (en.attackCd <= 0) {
            en.attackCd = 0.48;
            state.shake = 0.34;
            SFX.gateBad();
            changeSquad(-Math.max(1, Math.ceil(state.squadCount * 0.16)), new THREE.Vector3(state.playerX, 1.8, pz));
          }
          pos.z = Math.min(pos.z, pz - 1.1);
        } else {
          worldGroup.remove(en.mesh);
          state.enemies.splice(i, 1);
          spawnBurst(pos, 0xef4444, 6, 5);
          SFX.gateBad();
          state.shake = Math.max(state.shake, 0.14);
          changeSquad(-1, new THREE.Vector3(state.playerX, 1.7, pz));
          continue;
        }
      }

      // NO-BYPASS RULE: Any enemy crossing behind the squad costs a soldier
      if (!en.isBoss && pos.z > pz + 1.65) {
        worldGroup.remove(en.mesh);
        state.enemies.splice(i, 1);
        spawnBurst(new THREE.Vector3(state.playerX, 0.8, pz), 0xef4444, 8, 5);
        SFX.gateBad();
        state.shake = Math.max(state.shake, 0.18);
        changeSquad(-1, new THREE.Vector3(state.playerX, 1.8, pz));
        continue;
      }
    }

    // 6. Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        fxGroup.remove(p.mesh);
        state.particles.splice(i, 1);
        continue;
      }
      p.vy -= 18 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.08, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += 8 * dt;
      p.mesh.rotation.y += 6 * dt;
      p.mesh.scale.setScalar(Math.max(0.05, p.life / p.maxLife));
    }

    // 7. Flying 3D Coins
    for (let i = state.coins3d.length - 1; i >= 0; i--) {
      const c = state.coins3d[i];
      c.life -= dt;
      if (c.life <= 0) {
        fxGroup.remove(c.mesh);
        state.coins3d.splice(i, 1);
        continue;
      }
      c.vy -= 12 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y = Math.max(0.3, c.mesh.position.y + c.vy * dt);
      c.mesh.position.z += (c.vz || 0) * dt;
      c.mesh.rotation.y += 9 * dt;
    }
  }

  function triggerGate(gate) {
    gate.triggered = true;

    for (let i = 0; i < state.gates.length; i++) {
      const other = state.gates[i];
      if (other !== gate && other.pairKey === gate.pairKey) {
        other.triggered = true;
      }
    }

    const popPos = new THREE.Vector3(state.playerX, 2.2, C.PLAYER_Z);

    if (gate.op === "mul") {
      const nextCount = Math.max(1, Math.round(state.squadCount * gate.value));
      const delta = nextCount - state.squadCount;
      if (gate.value >= 1.0) {
        SFX.gateGood();
        spawnBurst(popPos, 0xfacc15, 18, 7.5);
        spawnFloatingText(`X${gate.value.toFixed(2)}!`, popPos.clone().add(new THREE.Vector3(0, 0.8, 0)), "pop-weapon");
      } else {
        SFX.gateBad();
        state.shake = 0.25;
        spawnBurst(popPos, 0xef4444, 14, 6);
      }
      if (delta !== 0) changeSquad(delta, popPos);
    } else if (gate.op === "weapon") {
      upgradeInStageWeapon(gate.value, popPos);
    } else if (gate.op === "rate") {
      state.inStageRateBonus += gate.value;
      SFX.gateGood();
      spawnBurst(popPos, 0xa855f7, 14, 7);
      spawnFloatingText(`+${gate.value}% FIRE RATE ⚡`, popPos, "pop-weapon");
      updateLiveHUD();
    } else {
      if (gate.value >= 0) {
        SFX.gateGood();
        spawnBurst(popPos, 0x4ade80, 14, 6);
      } else {
        SFX.gateBad();
        state.shake = 0.25;
        spawnBurst(popPos, 0xef4444, 12, 6);
      }
      changeSquad(gate.value, popPos);
    }
  }

  function updateBossBar(boss) {
    const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
    el.bossHpFill.style.width = pct + "%";
    el.bossHpText.textContent = `${Math.max(0, Math.ceil(boss.hp))} / ${Math.ceil(boss.maxHp)}`;
  }

  /* --------------------------------------------------------------------------
     VICTORY, DEFEAT & REVIVE (Exact x2 Level Coin Bonus + OnLevelWin Reset)
     -------------------------------------------------------------------------- */
  function triggerVictory() {
    if (state.mode !== "playing") return;
    state.mode = "win";
    SFX.win();

    const coinMult = GD.Upgrades.getCoinMultiplier(Save.data.revenueLvl, Save.data.level);
    const stageClearBonus = Math.round(130 * coinMult);
    state.pendingWinCoins = state.runCoins + stageClearBonus;
    state.pendingWinGems = 2 + (Save.data.level % 3 === 0 ? 1 : 0);

    Save.data.coins += state.pendingWinCoins;
    Save.data.gems += state.pendingWinGems;
    Save.save();

    el.winSubtitle.textContent = `Level ${Save.data.level} Completed • ${state.runKills} Kills`;
    el.winCoins.textContent = "+" + GD.formatNum(state.pendingWinCoins);
    el.winGems.textContent = "+" + state.pendingWinGems;
    el.btnWinX2.disabled = false;
    el.btnWinX2.textContent = "x2 BONUS COINS";
    el.modalWin.classList.remove("hidden");
    el.btnPause.classList.add("hidden");
    updateTopCurrencies();
  }

  function triggerDefeat() {
    if (state.mode !== "playing") return;
    state.mode = "lose";
    SFX.lose();

    Save.data.coins += state.runCoins;
    if (state.isEndless && state.runKills > Save.data.endlessBest) {
      Save.data.endlessBest = state.runKills;
    }
    Save.save();

    if (state.isEndless) {
      el.loseRibbonText.textContent = "ENDLESS OVER";
      el.loseSubtitle.textContent = `Killed ${state.runKills} Zombies • Best: ${Save.data.endlessBest}`;
    } else {
      const pct = Math.min(99, Math.round((state.distance / state.totalDistance) * 100));
      el.loseRibbonText.textContent = "DEFEATED";
      el.loseSubtitle.textContent = `Reached ${pct}% of Level ${Save.data.level}`;
    }

    el.loseCoins.textContent = "+" + GD.formatNum(state.runCoins);
    el.btnLoseRevive.disabled = Save.data.gems < C.REVIVE_GEM_COST;
    el.modalLose.classList.remove("hidden");
    el.btnPause.classList.add("hidden");
    updateTopCurrencies();
  }

  function reviveSquad() {
    if (Save.data.gems < C.REVIVE_GEM_COST) {
      showToast("Not enough Gems ◆");
      return;
    }
    Save.data.gems -= C.REVIVE_GEM_COST;
    Save.save();

    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const en = state.enemies[i];
      if (en.mesh.position.z > -15) {
        if (en.isBoss) {
          en.mesh.position.z = -17;
        } else {
          worldGroup.remove(en.mesh);
          state.enemies.splice(i, 1);
        }
      }
    }

    state.squadCount = Math.max(6, Math.ceil(Save.data.level * 1.5 + 5));
    syncSoldiersVisual();
    spawnBurst(new THREE.Vector3(state.playerX, 1, C.PLAYER_Z), 0xc084fc, 22, 9);
    SFX.weaponUp();

    el.modalLose.classList.add("hidden");
    el.btnPause.classList.remove("hidden");
    state.mode = "playing";
    updateAllUI();
  }

  /* --------------------------------------------------------------------------
     MAIN ANIMATION LOOP
     -------------------------------------------------------------------------- */
  let lastFrameTime = performance.now();

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (state.mode === "paused") {
      renderer.render(scene, camera);
      return;
    }

    state.time += dt;
    GM.updateEnvironment(env, dt);

    if (state.mode === "playing") {
      if (input.keys.left) state.targetX -= 11.5 * dt;
      if (input.keys.right) state.targetX += 11.5 * dt;

      const crowdR = getCrowdRadius();
      const maxX = Math.max(1.1, C.LANE_LIMIT_X - crowdR * 0.45);
      state.targetX = Math.max(-maxX, Math.min(maxX, state.targetX));

      const prevX = state.playerX;
      state.playerX += (state.targetX - state.playerX) * Math.min(1, dt * 18);
      state.strafeVel = dt > 0.0001 ? (state.playerX - prevX) / dt : 0;
      crowdGroup.position.x = state.playerX;

      state.distance += state.marchSpeed * dt;

      if (state.isEndless) {
        feedEndlessChunks();
        el.levelBadge.textContent = `Endless • ${state.runKills} 💀`;
      } else {
        spawnUpcomingEvents(68);
        const pct = Math.min(100, (state.distance / state.totalDistance) * 100);
        el.progressFill.style.width = pct + "%";
      }

      updateShooting(dt);
      updateBullets(dt);
      updateWorldEntities(dt);
    } else if (state.mode === "lobby") {
      state.strafeVel = 0;
      for (let i = 0; i < state.towers.length; i++) {
        const u = state.towers[i].mesh.userData;
        u.crate.rotation.y += dt * 1.8;
        u.crate.position.y = u.crateBaseY + Math.sin(state.time * 3.5) * 0.12;
      }
      for (let i = 0; i < state.enemies.length; i++) {
        GM.animateEnemy(state.enemies[i].mesh, state.time * 0.45, dt, state.enemies[i].phase);
      }
    }

    for (let i = 0; i < state.soldiers.length; i++) {
      const s = state.soldiers[i];
      s.mesh.position.x += (s.targetOffsetX - s.mesh.position.x) * Math.min(1, dt * 10);
      s.mesh.position.z += (s.targetOffsetZ - s.mesh.position.z) * Math.min(1, dt * 10);
      GM.animateSoldier(s.mesh, state.time, state.strafeVel, dt, s.phase);
    }

    const camTargetX = state.playerX * 0.22;
    camera.position.x += (camTargetX - camera.position.x) * Math.min(1, dt * 6);
    camera.position.y = baseCameraPos.y;
    camera.position.z = baseCameraPos.z;

    if (state.shake > 0) {
      state.shake = Math.max(0, state.shake - dt * 1.9);
      camera.position.x += (Math.random() - 0.5) * state.shake * 0.85;
      camera.position.y += (Math.random() - 0.5) * state.shake * 0.65;
    }
    camera.lookAt(camera.position.x * 0.3, cameraLookAt.y, cameraLookAt.z);

    renderer.render(scene, camera);
  }

  /* --------------------------------------------------------------------------
     UI RENDERING & UPDATES
     -------------------------------------------------------------------------- */
  function hideAllModals() {
    el.modalWin.classList.add("hidden");
    el.modalLose.classList.add("hidden");
    el.modalPause.classList.add("hidden");
    el.modalSettings.classList.add("hidden");
    el.modalShop.classList.add("hidden");
  }

  function updateTopCurrencies() {
    const displayedCoins = state.mode === "playing" ? Save.data.coins + state.runCoins : Save.data.coins;
    el.coinValue.textContent = GD.formatNum(displayedCoins);
    el.gemValue.textContent = GD.formatNum(Save.data.gems);
  }

  function updateLiveHUD() {
    const w = getCurrentWeapon();
    el.squadValue.textContent = state.squadCount;
    el.weaponName.textContent = `Lv.${w.tier} ${w.name}`;
    const baseDps = GD.Upgrades.computeDPS(Save.data, state.squadCount, state.weaponTier, state.isEndless);
    const totalDps = Math.round(baseDps * (1 + state.inStageRateBonus / 100));
    el.dpsValue.textContent = GD.formatNum(totalDps);
  }

  function renderSegments(container, lvl) {
    const filled = ((lvl - 1) % 5) + 1;
    let html = "";
    for (let i = 1; i <= 5; i++) {
      html += `<span class="seg-block ${i <= filled ? "filled" : ""}"></span>`;
    }
    container.innerHTML = html;
  }

  function updateUpgradeCards() {
    const d = Save.data;
    const cFR = GD.Upgrades.getFireRateCost(d.fireRateLvl, d.level);
    const cDM = GD.Upgrades.getDamageCost(d.damageLvl, d.level);
    const cRV = GD.Upgrades.getRevenueCost(d.revenueLvl);

    const maxFR = d.fireRateLvl >= C.UPGRADE_LEVEL_MAX;
    const maxDM = d.damageLvl >= C.UPGRADE_LEVEL_MAX;
    const maxRV = d.revenueLvl >= C.UPGRADE_LEVEL_MAX;

    el.lvlFireRate.textContent = maxFR ? "MAX" : `Lv.${d.fireRateLvl}`;
    el.costFireRate.textContent = maxFR ? "MAX" : GD.formatNum(cFR);
    renderSegments(el.segFireRate, d.fireRateLvl);
    el.btnUpgFireRate.classList.toggle("cant-afford", maxFR || d.coins < cFR);

    el.lvlDamage.textContent = maxDM ? "MAX" : `Lv.${d.damageLvl}`;
    el.costDamage.textContent = maxDM ? "MAX" : GD.formatNum(cDM);
    renderSegments(el.segDamage, d.damageLvl);
    el.btnUpgDamage.classList.toggle("cant-afford", maxDM || d.coins < cDM);

    const totalCoinMult = GD.Upgrades.getCoinMultiplier(d.revenueLvl, d.level);
    const multTxt = totalCoinMult >= 100
      ? GD.formatNum(totalCoinMult)
      : totalCoinMult.toFixed(1).replace(/\.0$/, "");
    el.lvlRevenue.textContent = maxRV ? "MAX" : `Lv.${d.revenueLvl}`;
    el.valRevenue.textContent = `x${multTxt}`;
    el.costRevenue.textContent = maxRV ? "MAX" : GD.formatNum(cRV);
    renderSegments(el.segRevenue, d.revenueLvl);
    el.btnUpgRevenue.classList.toggle("cant-afford", maxRV || d.coins < cRV);
  }

  function updateAllUI() {
    const theme = getCurrentTheme();
    el.levelBadge.textContent = state.isEndless ? `Endless • ${state.runKills} 💀` : `Level ${Save.data.level}`;
    el.endlessBestTag.textContent = `Best: ${Save.data.endlessBest}`;
    el.themeShortLabel.textContent = theme.shortLabel;
    el.btnThemeCycle.querySelector(".side-icon").textContent = theme.icon;

    updateTopCurrencies();
    updateLiveHUD();
    updateUpgradeCards();
  }

  /* --------------------------------------------------------------------------
     SHOP & SETTINGS MODALS
     -------------------------------------------------------------------------- */
  function renderSettingsModal() {
    el.toggleSound.checked = Save.data.settings.sound;
    el.toggleVibe.checked = Save.data.settings.vibe;
    el.toggleHq.checked = Save.data.settings.hq;

    el.themePicker.innerHTML = "";
    GD.THEMES.forEach((t) => {
      const btn = document.createElement("button");
      btn.className = "theme-pill" + (Save.data.themeId === t.id ? " active" : "");
      btn.textContent = `${t.icon} ${t.name}`;
      btn.addEventListener("click", () => {
        Save.data.themeId = t.id;
        Save.save();
        GM.applyTheme(scene, env, t);
        SFX.upgrade();
        renderSettingsModal();
        updateAllUI();
      });
      el.themePicker.appendChild(btn);
    });
  }

  function renderShopModal() {
    el.shopSkinsGrid.innerHTML = "";
    GD.SKINS.forEach((skin) => {
      const owned = Save.data.ownedSkins.includes(skin.id);
      const equipped = Save.data.equippedSkin === skin.id;

      const card = document.createElement("div");
      card.className = "shop-item" + (equipped ? " equipped" : "");

      const swatchHex = "#" + skin.uniform.toString(16).padStart(6, "0");
      const priceLabel = skin.costType === "gems" ? `◆ ${skin.cost}` : `$ ${GD.formatNum(skin.cost)}`;
      const btnText = equipped ? "EQUIPPED ✓" : owned ? "EQUIP" : priceLabel;
      const btnCls = equipped ? "btn-equipped" : owned ? "" : "btn-buy";

      card.innerHTML = `
        <div class="shop-item-icon" style="background:${swatchHex}">${skin.icon}</div>
        <div class="shop-item-name">${skin.name}</div>
        <div class="shop-item-meta">${owned ? "Unlocked" : "Squad Skin"}</div>
        <button class="shop-item-btn ${btnCls}">${btnText}</button>
      `;

      card.querySelector("button").addEventListener("click", () => {
        if (owned) {
          Save.data.equippedSkin = skin.id;
          Save.save();
          applySkinToAllSoldiers();
          SFX.upgrade();
          renderShopModal();
          return;
        }
        if (skin.costType === "gems") {
          if (Save.data.gems < skin.cost) return showToast("Not enough Gems ◆");
          Save.data.gems -= skin.cost;
        } else {
          if (Save.data.coins < skin.cost) return showToast("Not enough Coins $");
          Save.data.coins -= skin.cost;
        }
        Save.data.ownedSkins.push(skin.id);
        Save.data.equippedSkin = skin.id;
        Save.save();
        applySkinToAllSoldiers();
        SFX.weaponUp();
        renderShopModal();
        updateAllUI();
      });

      el.shopSkinsGrid.appendChild(card);
    });

    el.shopWeaponsGrid.innerHTML = "";
    GD.WEAPONS.forEach((w) => {
      const card = document.createElement("div");
      card.className = "shop-item";
      const accentHex = "#" + w.accentColor.toString(16).padStart(6, "0");
      const extra = w.splash > 0 ? "Splash Blast" : w.pierce > 0 ? `Pierces ${w.pierce + 1}` : w.pellets > 1 ? `${w.pellets}x Shot` : "Rapid Fire";
      card.innerHTML = `
        <div class="shop-item-icon" style="background:${accentHex}">${w.icon}</div>
        <div class="shop-item-name">Lv.${w.tier} ${w.name}</div>
        <div class="shop-item-meta">DMG ${w.damageMult} • ${extra}</div>
      `;
      el.shopWeaponsGrid.appendChild(card);
    });
  }

  /* --------------------------------------------------------------------------
     INPUT & BUTTON EVENT WIRING
     -------------------------------------------------------------------------- */
  function bindInputs() {
    const startDrag = (clientX) => {
      input.dragging = true;
      input.lastClientX = clientX;
    };

    const moveDrag = (clientX) => {
      if (!input.dragging || state.mode !== "playing") return;
      const dx = clientX - input.lastClientX;
      input.lastClientX = clientX;
      const worldDelta = (dx / Math.max(300, window.innerWidth)) * 14.2;
      state.targetX += worldDelta;
    };

    const endDrag = () => {
      input.dragging = false;
    };

    el.tapZone.addEventListener("pointerdown", (e) => {
      if (state.mode !== "lobby") return;
      startStage(false);
      startDrag(e.clientX);
    });

    renderer.domElement.addEventListener("pointerdown", (e) => {
      if (state.mode === "playing") startDrag(e.clientX);
    });

    window.addEventListener("pointermove", (e) => moveDrag(e.clientX));
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);

    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") input.keys.left = true;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") input.keys.right = true;
      if (e.key === " " && state.mode === "lobby") startStage(false);
      if (e.key === "Escape" && state.mode === "playing") openPause();
    });
    window.addEventListener("keyup", (e) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") input.keys.left = false;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") input.keys.right = false;
    });

    // 3 Upgrades (FireRate & Damage scale with current Level; Revenue is permanent)
    el.btnUpgFireRate.addEventListener("click", () => {
      if (Save.data.fireRateLvl >= C.UPGRADE_LEVEL_MAX) return showToast("Max Level Reached");
      const cost = GD.Upgrades.getFireRateCost(Save.data.fireRateLvl, Save.data.level);
      if (Save.data.coins < cost) return showToast("Need more Coins $");
      Save.data.coins -= cost;
      Save.data.fireRateLvl++;
      Save.save();
      SFX.upgrade();
      spawnBurst(new THREE.Vector3(0, 1.2, C.PLAYER_Z), 0x38bdf8, 10, 5);
      updateAllUI();
    });

    el.btnUpgDamage.addEventListener("click", () => {
      if (Save.data.damageLvl >= C.UPGRADE_LEVEL_MAX) return showToast("Max Level Reached");
      const cost = GD.Upgrades.getDamageCost(Save.data.damageLvl, Save.data.level);
      if (Save.data.coins < cost) return showToast("Need more Coins $");
      Save.data.coins -= cost;
      Save.data.damageLvl++;
      Save.save();
      SFX.upgrade();
      spawnBurst(new THREE.Vector3(0, 1.2, C.PLAYER_Z), 0xfb7185, 10, 5);
      updateAllUI();
    });

    el.btnUpgRevenue.addEventListener("click", () => {
      if (Save.data.revenueLvl >= C.UPGRADE_LEVEL_MAX) return showToast("Max Level Reached");
      const cost = GD.Upgrades.getRevenueCost(Save.data.revenueLvl);
      if (Save.data.coins < cost) return showToast("Need more Coins $");
      Save.data.coins -= cost;
      Save.data.revenueLvl++;
      Save.save();
      SFX.upgrade();
      spawnBurst(new THREE.Vector3(0, 1.2, C.PLAYER_Z), 0xfacc15, 10, 5);
      updateAllUI();
    });

    // Lobby Side Actions
    el.btnEndless.addEventListener("click", () => startStage(true));

    el.btnThemeCycle.addEventListener("click", () => {
      const idx = GD.THEMES.findIndex((t) => t.id === Save.data.themeId);
      const next = GD.THEMES[(idx + 1) % GD.THEMES.length];
      Save.data.themeId = next.id;
      Save.save();
      GM.applyTheme(scene, env, next);
      SFX.upgrade();
      showToast(`${next.icon} ${next.name}`);
      updateAllUI();
    });

    el.btnBonusSoldier.addEventListener("click", () => {
      if (Save.data.gems < C.BONUS_SOLDIER_GEM_COST) return showToast("Not enough Gems ◆");
      Save.data.gems -= C.BONUS_SOLDIER_GEM_COST;
      Save.save();
      state.bonusStartingSquad++;
      state.squadCount = 1 + state.bonusStartingSquad;
      syncSoldiersVisual();
      SFX.gateGood();
      spawnBurst(new THREE.Vector3(0, 1, C.PLAYER_Z), 0x4ade80, 12, 6);
      updateAllUI();
    });

    // Win Modal Buttons
    el.btnWinX2.addEventListener("click", () => {
      if (state.winBonusClaimed) return;
      state.winBonusClaimed = true;
      Save.data.coins += state.pendingWinCoins;
      Save.save();
      SFX.weaponUp();
      el.winCoins.textContent = "+" + GD.formatNum(state.pendingWinCoins * 2);
      el.btnWinX2.disabled = true;
      el.btnWinX2.textContent = "x2 CLAIMED ✓";
      updateTopCurrencies();
    });

    el.btnWinNext.addEventListener("click", () => {
      Save.data.level++;
      // Exact UpgradeData.OnLevelWin(): Reset FireRate & Damage to Lv.1, keep Revenue!
      Save.onLevelWinReset();
      if ((Save.data.level - 1) % 3 === 0) {
        const themeIdx = Math.floor((Save.data.level - 1) / 3) % GD.THEMES.length;
        Save.data.themeId = GD.THEMES[themeIdx].id;
        GM.applyTheme(scene, env, GD.THEMES[themeIdx]);
      }
      Save.save();
      enterLobby();
    });

    // Lose Modal Buttons
    el.btnLoseRevive.addEventListener("click", reviveSquad);
    el.btnLoseRetry.addEventListener("click", () => enterLobby());

    // Pause Modal Buttons
    const openPause = () => {
      if (state.mode !== "playing") return;
      state.mode = "paused";
      el.modalPause.classList.remove("hidden");
    };
    el.btnPause.addEventListener("click", openPause);
    el.btnResume.addEventListener("click", () => {
      el.modalPause.classList.add("hidden");
      state.mode = "playing";
      lastFrameTime = performance.now();
    });
    el.btnRestart.addEventListener("click", () => {
      clearWorldEntities();
      startStage(state.isEndless);
    });
    el.btnHome.addEventListener("click", () => enterLobby());

    // Settings Modal
    el.btnSettings.addEventListener("click", () => {
      renderSettingsModal();
      el.modalSettings.classList.remove("hidden");
    });
    el.toggleSound.addEventListener("change", () => {
      Save.data.settings.sound = el.toggleSound.checked;
      Save.save();
    });
    el.toggleVibe.addEventListener("change", () => {
      Save.data.settings.vibe = el.toggleVibe.checked;
      Save.save();
    });
    el.toggleHq.addEventListener("change", () => {
      Save.data.settings.hq = el.toggleHq.checked;
      Save.save();
      applyGraphicsQuality();
    });
    el.btnResetSave.addEventListener("click", () => {
      if (confirm("Reset all coins, levels & upgrades?")) {
        Save.reset();
        state.bonusStartingSquad = 0;
        GM.applyTheme(scene, env, getCurrentTheme());
        applySkinToAllSoldiers();
        renderSettingsModal();
        enterLobby();
        showToast("Progress Reset");
      }
    });
    el.btnCloseSettings.addEventListener("click", () => el.modalSettings.classList.add("hidden"));

    // Shop Modal
    el.btnShop.addEventListener("click", () => {
      renderShopModal();
      el.modalShop.classList.remove("hidden");
    });
    el.shopTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        el.shopTabs.forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        const isSkins = tab.dataset.tab === "skins";
        el.shopSkinsGrid.classList.toggle("hidden", !isSkins);
        el.shopWeaponsGrid.classList.toggle("hidden", isSkins);
      });
    });
    el.btnCloseShop.addEventListener("click", () => el.modalShop.classList.add("hidden"));
  }

  /* --------------------------------------------------------------------------
     BOOT GAME
     -------------------------------------------------------------------------- */
  function boot() {
    Save.load();
    initThree();
    bindInputs();
    enterLobby();
    requestAnimationFrame(tick);
  }

  boot();
})();
