/* ============================================================================
   Last Bridge Z - Exact Core Formulas from libil2cpp.so
   - Weapon1..Weapon8 exact damage (1.0 .. 7.0) & fireRate (6.0)
   - GateConfigHelper (coolDown + damageLevel scaling per gate value)
   - UpgradeData.OnLevelWin (Resets FireRate/Damage/Weapon, keeps Revenue)
   Updated File 1 of 2: data.js
   ============================================================================ */

(function (global) {
  "use strict";

  const SAVE_KEY = "last_bridge_z_save_v3";
  const LEGACY_SAVE_KEY = "last_bridge_z_save_v2";

  /* --------------------------------------------------------------------------
     CORE GAMEPLAY CONSTANTS
     -------------------------------------------------------------------------- */
  const CONSTANTS = {
    ROAD_WIDTH: 10.6,
    LANE_LIMIT_X: 4.35,
    PLAYER_Z: 2.2,
    DESPAWN_Z: 10.5,
    BASE_MARCH_SPEED: 6.2,
    MAX_VISUAL_SOLDIERS: 64,
    MAX_ACTIVE_BULLETS: 320,
    MAX_ACTIVE_ZOMBIES: 125,
    CROWD_SPACING: 0.58,
    UPGRADE_LEVEL_MAX: 50,       // From ConstValue.UPGRADE_LEVEL_MAX
    UPGRADE_PERCENT: 15,         // Multiplier = 1 + (lvl * 15) / 100
    MAGNET_RADIUS: 18.0,         // EnemyCrowdManager.magnetRadius
    MAGNET_WEIGHT: 3.8,          // EnemyCrowdManager.magnetWeight
    REVIVE_GEM_COST: 2,
    BONUS_SOLDIER_GEM_COST: 1
  };

  /* --------------------------------------------------------------------------
     4 STATIC ARENA THEMES
     -------------------------------------------------------------------------- */
  const THEMES = [
    {
      id: "tunnel",
      name: "Metro Tunnel",
      shortLabel: "TUNNEL",
      icon: "🚇",
      skyTop: 0x0f172a,
      skyBottom: 0x1e3a5f,
      fogColor: 0x132238,
      fogNear: 42,
      fogFar: 92,
      roadColor: 0x64748b,
      roadStripe: 0x475569,
      curbColor: 0x94a3b8,
      waterColor: 0x0284c7,
      waterEmissive: 0x0369a1,
      pillarColor: 0x334155,
      cableColor: 0x38bdf8,
      ambientColor: 0xe2e8f0,
      ambientIntensity: 0.92,
      sunColor: 0xffffff,
      sunIntensity: 0.9,
      isTunnel: true,
      hasEmbers: false,
      hasSnow: false
    },
    {
      id: "fire",
      name: "Fiery Road",
      shortLabel: "FIERY",
      icon: "🔥",
      skyTop: 0x450a0a,
      skyBottom: 0xea580c,
      fogColor: 0x7c2d12,
      fogNear: 42,
      fogFar: 96,
      roadColor: 0x292524,
      roadStripe: 0xfb923c,
      curbColor: 0x44403c,
      waterColor: 0xf97316,
      waterEmissive: 0xdc2626,
      pillarColor: 0x1c1917,
      cableColor: 0xf97316,
      ambientColor: 0xfdba74,
      ambientIntensity: 0.78,
      sunColor: 0xfed7aa,
      sunIntensity: 1.0,
      isTunnel: false,
      hasEmbers: true,
      hasSnow: false
    },
    {
      id: "bridge",
      name: "Red Bridge",
      shortLabel: "BRIDGE",
      icon: "🌉",
      skyTop: 0x38bdf8,
      skyBottom: 0xbae6fd,
      fogColor: 0x93d5fa,
      fogNear: 48,
      fogFar: 105,
      roadColor: 0x64748b,
      roadStripe: 0xe2e8f0,
      curbColor: 0xf1f5f9,
      waterColor: 0x0ea5e9,
      waterEmissive: 0x0369a1,
      pillarColor: 0xdc2626,
      cableColor: 0xef4444,
      ambientColor: 0xdbeafe,
      ambientIntensity: 0.85,
      sunColor: 0xfffbeb,
      sunIntensity: 0.95,
      isTunnel: false,
      hasEmbers: false,
      hasSnow: false
    },
    {
      id: "winter",
      name: "Frost Tunnel",
      shortLabel: "WINTER",
      icon: "❄️",
      skyTop: 0x1e3a8a,
      skyBottom: 0xe0f2fe,
      fogColor: 0xbcd4e6,
      fogNear: 44,
      fogFar: 98,
      roadColor: 0x94a3b8,
      roadStripe: 0xffffff,
      curbColor: 0xe2e8f0,
      waterColor: 0x1e40af,
      waterEmissive: 0x1d4ed8,
      pillarColor: 0x0284c7,
      cableColor: 0x38bdf8,
      ambientColor: 0xe0f2fe,
      ambientIntensity: 0.92,
      sunColor: 0xffffff,
      sunIntensity: 0.85,
      isTunnel: true,
      hasEmbers: false,
      hasSnow: true
    }
  ];

  /* --------------------------------------------------------------------------
     EXACT 8 WEAPONS FROM Weapon1 .. Weapon8
     fireRate = 6.0, dmg = [1.0, 1.5, 3.0, 4.0, 4.5, 5.0, 6.0, 7.0], gateHitMul = 1.0
     -------------------------------------------------------------------------- */
  const WEAPONS = [
    {
      tier: 1,
      name: "Pistol",
      icon: "🔫",
      fireRate: 6.0,
      damageMult: 1.0,
      gateHitMul: 1.0,
      pellets: 1,
      spread: 0.024,
      bulletSpeed: 54,
      bulletColor: 0xffffff,
      bulletScale: 0.14,
      pierce: 0,
      splash: 0,
      bodyColor: 0x334155,
      accentColor: 0xf59e0b,
      length: 0.52
    },
    {
      tier: 2,
      name: "SMG",
      icon: "💨",
      fireRate: 6.0,
      damageMult: 1.5,
      gateHitMul: 1.0,
      pellets: 1,
      spread: 0.036,
      bulletSpeed: 56,
      bulletColor: 0xf8fafc,
      bulletScale: 0.14,
      pierce: 0,
      splash: 0,
      bodyColor: 0x1e293b,
      accentColor: 0x38bdf8,
      length: 0.68
    },
    {
      tier: 3,
      name: "Assault Rifle",
      icon: "🪖",
      fireRate: 6.0,
      damageMult: 3.0,
      gateHitMul: 1.0,
      pellets: 1,
      spread: 0.03,
      bulletSpeed: 60,
      bulletColor: 0xfef9c3,
      bulletScale: 0.16,
      pierce: 0,
      splash: 0,
      bodyColor: 0x3f3f46,
      accentColor: 0x22c55e,
      length: 0.88
    },
    {
      tier: 4,
      name: "Combat Shotgun",
      icon: "💥",
      fireRate: 6.0,
      damageMult: 4.0,
      gateHitMul: 1.0,
      pellets: 2,
      spread: 0.08,
      bulletSpeed: 58,
      bulletColor: 0xffedd5,
      bulletScale: 0.15,
      pierce: 0,
      splash: 0,
      bodyColor: 0x7c2d12,
      accentColor: 0xf97316,
      length: 0.86
    },
    {
      tier: 5,
      name: "Dual Blaster",
      icon: "⚡",
      fireRate: 6.0,
      damageMult: 4.5,
      gateHitMul: 1.0,
      pellets: 2,
      spread: 0.06,
      bulletSpeed: 62,
      bulletColor: 0xe0f2fe,
      bulletScale: 0.17,
      pierce: 0,
      splash: 0,
      bodyColor: 0x4c1d95,
      accentColor: 0xd946ef,
      length: 0.8
    },
    {
      tier: 6,
      name: "Minigun",
      icon: "🔥",
      fireRate: 6.0,
      damageMult: 5.0,
      gateHitMul: 1.0,
      pellets: 1,
      spread: 0.05,
      bulletSpeed: 66,
      bulletColor: 0xfef08a,
      bulletScale: 0.17,
      pierce: 0,
      splash: 0,
      bodyColor: 0x1e293b,
      accentColor: 0xef4444,
      length: 1.08
    },
    {
      tier: 7,
      name: "Plasma Cannon",
      icon: "☄️",
      fireRate: 6.0,
      damageMult: 6.0,
      gateHitMul: 1.0,
      pellets: 1,
      spread: 0.02,
      bulletSpeed: 68,
      bulletColor: 0x67e8f9,
      bulletScale: 0.23,
      pierce: 1,
      splash: 0,
      bodyColor: 0x0f172a,
      accentColor: 0x06b6d4,
      length: 1.06
    },
    {
      tier: 8,
      name: "Rocket Launcher",
      icon: "🚀",
      fireRate: 6.0,
      damageMult: 7.0,
      gateHitMul: 1.0,
      pellets: 1,
      spread: 0.02,
      bulletSpeed: 56,
      bulletColor: 0xfb923c,
      bulletScale: 0.28,
      pierce: 0,
      splash: 2.5,
      bodyColor: 0x14532d,
      accentColor: 0xfacc15,
      length: 1.15
    }
  ];

  /* --------------------------------------------------------------------------
     SOLDIER SKINS
     -------------------------------------------------------------------------- */
  const SKINS = [
    { id: "officer", name: "Officer Blue", icon: "👮", costType: "coins", cost: 0, uniform: 0x2563eb, pants: 0x1e3a8a, hat: 0x1d4ed8, skin: 0xfdba74, accent: 0xfacc15 },
    { id: "swat", name: "SWAT Elite", icon: "🛡️", costType: "coins", cost: 600, uniform: 0x1e293b, pants: 0x0f172a, hat: 0x334155, skin: 0xfdba74, accent: 0x38bdf8 },
    { id: "ranger", name: "Army Ranger", icon: "🪖", costType: "coins", cost: 1500, uniform: 0x15803d, pants: 0x14532d, hat: 0x166534, skin: 0xfdba74, accent: 0xa3e635 },
    { id: "pyro", name: "Flame Trooper", icon: "🔥", costType: "coins", cost: 3200, uniform: 0xdc2626, pants: 0x450a0a, hat: 0x991b1b, skin: 0xfdba74, accent: 0xfb923c },
    { id: "cyber", name: "Cyber Guard", icon: "🤖", costType: "gems", cost: 10, uniform: 0x7e22ce, pants: 0x3b0764, hat: 0x0f172a, skin: 0x22d3ee, accent: 0x22d3ee },
    { id: "gold", name: "Gold Captain", icon: "👑", costType: "gems", cost: 20, uniform: 0xf59e0b, pants: 0x78350f, hat: 0xfacc15, skin: 0xfdba74, accent: 0xffffff }
  ];

  /* --------------------------------------------------------------------------
     ENEMY & BOSS ARCHETYPES
     -------------------------------------------------------------------------- */
  const ENEMY_TYPES = {
    walker:   { id: "walker",   name: "Zombie",       hpMult: 1.0,  speed: 3.1,  scale: 0.98, reward: 6,  skinColor: 0x65a30d, shirtColor: 0x475569, pantsColor: 0x1e293b, hatType: "none" },
    conehead: { id: "conehead", name: "Cone Zombie",  hpMult: 1.65, speed: 2.95, scale: 1.04, reward: 9,  skinColor: 0x84cc16, shirtColor: 0xf1f5f9, pantsColor: 0x334155, hatType: "cone" },
    runner:   { id: "runner",   name: "Fast Zombie",  hpMult: 0.85, speed: 4.3,  scale: 0.92, reward: 7,  skinColor: 0x84cc16, shirtColor: 0xdc2626, pantsColor: 0x3f3f46, hatType: "none" },
    chef:     { id: "chef",     name: "Chef Zombie",  hpMult: 1.5,  speed: 3.0,  scale: 1.06, reward: 9,  skinColor: 0x65a30d, shirtColor: 0xf8fafc, pantsColor: 0x334155, hatType: "chef" },
    skeleton: { id: "skeleton", name: "Skeleton",     hpMult: 1.8,  speed: 3.25, scale: 1.02, reward: 11, skinColor: 0xe2e8f0, shirtColor: 0x1e293b, pantsColor: 0x0f172a, hatType: "horns" },
    pumpkin:  { id: "pumpkin",  name: "Pumpkin Head", hpMult: 2.4,  speed: 2.85, scale: 1.18, reward: 14, skinColor: 0xf97316, shirtColor: 0x581c87, pantsColor: 0x1e1b4b, hatType: "stem" },
    brute:    { id: "brute",    name: "Heavy Brute",  hpMult: 3.4,  speed: 2.55, scale: 1.35, reward: 20, skinColor: 0x4d7c0f, shirtColor: 0x7f1d1d, pantsColor: 0x18181b, hatType: "helmet" }
  };

  const BOSS_TYPES = [
    { id: "boss_batter",   name: "SLUGGER ZOMBIE",  hpMult: 28, speed: 1.9,  scale: 2.55, reward: 180, skinColor: 0x65a30d, shirtColor: 0xdc2626, pantsColor: 0xf1f5f9, hatType: "capRed" },
    { id: "boss_skeleton", name: "SKULL WARLORD",   hpMult: 34, speed: 2.0,  scale: 2.65, reward: 230, skinColor: 0xf1f5f9, shirtColor: 0x312e81, pantsColor: 0x0f172a, hatType: "horns" },
    { id: "boss_pumpkin",  name: "INFERNO PUMPKIN", hpMult: 38, speed: 1.95, scale: 2.75, reward: 280, skinColor: 0xea580c, shirtColor: 0x1c1917, pantsColor: 0x450a0a, hatType: "stem" },
    { id: "boss_titan",    name: "TITAN BRUTE",     hpMult: 44, speed: 1.85, scale: 2.9,  reward: 350, skinColor: 0x365314, shirtColor: 0x4c1d95, pantsColor: 0x0f172a, hatType: "crown" }
  ];

  /* --------------------------------------------------------------------------
     EXACT GATE CONFIG HELPER (GateConfigHelper.TryGetConfig)
     Returns { coolDown, damageLevel } for the current gate value!
     Higher value -> longer coolDown + higher damageLevel (smooth & balanced!)
     -------------------------------------------------------------------------- */
  const GateConfigHelper = {
    makeAddConfigs(level) {
      const s = Math.pow(1.22, level - 1);
      return [
        { valueFrom: -999, valueTo: -10, coolDown: 0.08, damageLevel: 2.2 * s },
        { valueFrom: -9,   valueTo: -1,  coolDown: 0.11, damageLevel: 3.4 * s },
        { valueFrom: 0,    valueTo: 6,   coolDown: 0.14, damageLevel: 5.5 * s },
        { valueFrom: 7,    valueTo: 14,  coolDown: 0.18, damageLevel: 9.5 * s },
        { valueFrom: 15,   valueTo: 24,  coolDown: 0.23, damageLevel: 16.0 * s },
        { valueFrom: 25,   valueTo: 999, coolDown: 0.30, damageLevel: 28.0 * s }
      ];
    },
    makeMulConfigs(level) {
      const s = Math.pow(1.24, level - 1);
      return [
        { valueFrom: 0.0,  valueTo: 0.75, coolDown: 0.14, damageLevel: 5.0 * s },
        { valueFrom: 0.76, valueTo: 0.99, coolDown: 0.18, damageLevel: 8.5 * s },
        { valueFrom: 1.0,  valueTo: 1.25, coolDown: 0.24, damageLevel: 14.0 * s },
        { valueFrom: 1.26, valueTo: 1.60, coolDown: 0.32, damageLevel: 24.0 * s },
        { valueFrom: 1.61, valueTo: 5.00, coolDown: 0.42, damageLevel: 40.0 * s }
      ];
    },
    tryGetConfig(configs, currentValue) {
      if (!configs || !configs.length) {
        return { coolDown: 0.12, damageLevel: 3.0 };
      }
      for (let i = 0; i < configs.length; i++) {
        const c = configs[i];
        if (currentValue >= c.valueFrom && currentValue <= c.valueTo) {
          return { coolDown: c.coolDown, damageLevel: c.damageLevel };
        }
      }
      const last = configs[configs.length - 1];
      return { coolDown: last.coolDown, damageLevel: last.damageLevel };
    }
  };

  /* --------------------------------------------------------------------------
     EXACT UPGRADE FORMULAS (PlayerLoadoutController + UpgradePriceSO)
     - FireRate & Damage reset to Lv.1 on Level Win, and cost more each stage!
     - Revenue NEVER resets on Level Win!
     - Multiplier = 1 + ((lvl - 1) * UPGRADE_PERCENT) / 100
     -------------------------------------------------------------------------- */
  const Upgrades = {
    getStagePriceFactor(stageLevel) {
      // Slightly harder / more expensive each new level
      return Math.pow(1.42, Math.max(0, stageLevel - 1));
    },
    getFireRateCost(lvl, stageLevel) {
      const base = 50 * this.getStagePriceFactor(stageLevel || 1);
      return Math.round(base * Math.pow(1.36, lvl - 1) + (lvl - 1) * 25 * this.getStagePriceFactor(stageLevel || 1));
    },
    getDamageCost(lvl, stageLevel) {
      const base = 75 * this.getStagePriceFactor(stageLevel || 1);
      return Math.round(base * Math.pow(1.38, lvl - 1) + (lvl - 1) * 30 * this.getStagePriceFactor(stageLevel || 1));
    },
    getRevenueCost(lvl) {
      // Revenue is permanent and uses its own curve (50, 100, ...)
      return Math.round(50 * Math.pow(1.48, lvl - 1) + (lvl - 1) * 50);
    },
    getFireRateMul(lvl, isEndless) {
      const effective = isEndless ? 1 : Math.max(0, lvl - 1);
      return 1 + (effective * CONSTANTS.UPGRADE_PERCENT) / 100;
    },
    getDamageMul(lvl, isEndless) {
      const effective = isEndless ? 1 : Math.max(0, lvl - 1);
      return 1 + (effective * CONSTANTS.UPGRADE_PERCENT) / 100;
    },
    getRevenueMultiplier(lvl) {
      return Number((1.0 + (lvl - 1) * 0.2).toFixed(2));
    },
    computeDPS(save, squadCount, weaponTier, isEndless) {
      const w = WEAPONS[Math.max(0, Math.min(WEAPONS.length - 1, weaponTier - 1))];
      const dmg = w.damageMult * this.getDamageMul(save.damageLvl, isEndless);
      const rate = w.fireRate * this.getFireRateMul(save.fireRateLvl, isEndless);
      return Math.round(dmg * rate * Math.max(1, squadCount));
    }
  };

  /* --------------------------------------------------------------------------
     STAGE & ENDLESS WAVE GENERATOR (With GateConfigs & Level Difficulty Scaling)
     -------------------------------------------------------------------------- */
  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function pickEnemyType(level, progress, rand) {
    if (progress < 0.25) return rand() < 0.7 ? "walker" : "conehead";
    const pool = ["walker", "conehead", "conehead"];
    if (level >= 1 && progress > 0.35) pool.push("runner", "chef");
    if (level >= 2 || progress > 0.55) pool.push("pumpkin", "skeleton");
    if (level >= 3 && progress > 0.7) pool.push("brute");
    return pool[Math.floor(rand() * pool.length)];
  }

  function buildStageEvents(level) {
    const rand = seededRandom(level * 9973 + 2026);
    const events = [];
    const baseHp = Math.round(11 * Math.pow(1.26, level - 1));
    const chunkCount = Math.min(11, 7 + Math.floor(level * 0.5));
    const addConfigs = GateConfigHelper.makeAddConfigs(level);
    const mulConfigs = GateConfigHelper.makeMulConfigs(level);
    let cursorZ = -22;

    // Opening chunk: Small zombie row + shootable gate (-5 -> +8..+13)
    events.push({
      type: "wave",
      z: cursorZ - 2,
      x: 0,
      spreadX: 3.4,
      count: 6,
      rows: 1,
      enemyType: "walker",
      hp: Math.round(baseHp * 0.75)
    });
    events.push({
      type: "gate",
      z: cursorZ - 11,
      x: 0,
      width: 5.8,
      op: "add",
      value: -4 - Math.min(8, level),
      maxValue: 35,
      shootable: true,
      step: 1,
      gateConfigs: addConfigs
    });

    cursorZ -= 32;

    for (let i = 0; i < chunkCount; i++) {
      const progress = (i + 1) / chunkCount;
      const pattern = i % 4;

      if (pattern === 0) {
        // Wide Red -> Gold Multiplier Gate (X0.50 -> X1.25)
        const startMul = Number((0.5 + (rand() < 0.4 ? 0.15 : 0)).toFixed(2));
        events.push({
          type: "gate",
          z: cursorZ,
          x: 0,
          width: 6.2,
          op: "mul",
          value: startMul,
          maxValue: 2.2,
          isDecimal: true,
          shootable: true,
          step: 0.02,
          gateConfigs: mulConfigs
        });
      } else if (pattern === 1) {
        // Split Dual Gate: Left vs Right
        const leftGood = rand() > 0.45;
        const goodVal = 2 + Math.floor(rand() * 5);
        const badVal = -(10 + Math.floor(rand() * 12));
        events.push({
          type: "gate",
          z: cursorZ,
          x: -2.5,
          width: 4.7,
          op: "add",
          value: leftGood ? goodVal : badVal,
          maxValue: 40,
          shootable: true,
          step: 1,
          gateConfigs: addConfigs
        });
        events.push({
          type: "gate",
          z: cursorZ,
          x: 2.5,
          width: 4.7,
          op: "add",
          value: leftGood ? badVal : goodVal,
          maxValue: 40,
          shootable: true,
          step: 1,
          gateConfigs: addConfigs
        });
      } else if (pattern === 2) {
        // Tire Tower (Weapon Upgrade) + Shootable Gate
        const side = rand() > 0.5 ? -2.6 : 2.6;
        events.push({
          type: "tireTower",
          z: cursorZ,
          x: side,
          hp: Math.round(baseHp * (3.5 + progress * 3.8)),
          rewardType: "weapon",
          rewardValue: 1,
          tiers: 3
        });
        events.push({
          type: "gate",
          z: cursorZ,
          x: -side,
          width: 4.5,
          op: "add",
          value: -(6 + Math.floor(rand() * 8)),
          maxValue: 35,
          shootable: true,
          step: 1,
          gateConfigs: addConfigs
        });
      } else {
        // Wide Heavy Red Gate (-15 .. -28)
        events.push({
          type: "gate",
          z: cursorZ,
          x: 0,
          width: 6.4,
          op: "add",
          value: -(12 + Math.floor(progress * 16)),
          maxValue: 45,
          shootable: true,
          step: 1,
          gateConfigs: addConfigs
        });
      }

      // Neat Dense Zombie Formation behind the gate
      const enemyType = pickEnemyType(level, progress, rand);
      const count = Math.min(36, Math.round((11 + level * 2.2) * (0.85 + progress * 0.85)));
      events.push({
        type: "wave",
        z: cursorZ - 14,
        x: 0,
        spreadX: 3.7,
        count,
        rows: count >= 20 ? 4 : 3,
        enemyType,
        hp: Math.round(baseHp * (0.9 + progress * 0.9))
      });

      if (progress > 0.25 && rand() < 0.48) {
        events.push({
          type: "barrel",
          z: cursorZ - 9,
          x: (rand() - 0.5) * 4.4,
          hp: Math.round(baseHp * (1.8 + progress * 1.4)),
          blastRadius: 5.2,
          blastDamage: Math.round(baseHp * 7.5)
        });
      }

      cursorZ -= 34;
    }

    // Pre-Boss Multiplier Gate + 3 Treasure Chests Row
    events.push({
      type: "gate",
      z: cursorZ,
      x: 0,
      width: 6.4,
      op: "mul",
      value: 0.6,
      maxValue: 2.2,
      isDecimal: true,
      shootable: true,
      step: 0.02,
      gateConfigs: mulConfigs
    });

    const chestHp = Math.round(baseHp * 7.0);
    [-2.9, 0, 2.9].forEach((cx, idx) => {
      events.push({
        type: "chest",
        z: cursorZ - 12,
        x: cx,
        hp: chestHp,
        rewardCoins: Math.round((55 + level * 30) * (idx === 1 ? 1.5 : 1)),
        givesWeapon: idx === 1
      });
    });

    // Final Giant Boss
    const bossSpec = BOSS_TYPES[(level - 1) % BOSS_TYPES.length];
    const bossZ = cursorZ - 23;
    events.push({
      type: "boss",
      z: bossZ,
      x: 0,
      bossSpec,
      hp: Math.round(baseHp * bossSpec.hpMult * (1 + (level - 1) * 0.14))
    });

    return {
      level,
      totalDistance: Math.abs(bossZ) + 8,
      events
    };
  }

  function buildEndlessChunk(waveIndex, spawnZ) {
    const rand = seededRandom(waveIndex * 4999 + 777);
    const events = [];
    const baseHp = Math.round(12 * Math.pow(1.18, waveIndex));
    const addConfigs = GateConfigHelper.makeAddConfigs(waveIndex + 1);
    const mulConfigs = GateConfigHelper.makeMulConfigs(waveIndex + 1);

    if (waveIndex % 3 === 0) {
      events.push({
        type: "gate",
        z: spawnZ,
        x: 0,
        width: 6.2,
        op: "mul",
        value: 0.6,
        maxValue: 2.2,
        isDecimal: true,
        shootable: true,
        step: 0.02,
        gateConfigs: mulConfigs
      });
    } else if (waveIndex % 3 === 1) {
      events.push({
        type: "gate",
        z: spawnZ,
        x: -2.5,
        width: 4.7,
        op: "add",
        value: 3 + Math.floor(rand() * 5),
        maxValue: 40,
        shootable: true,
        step: 1,
        gateConfigs: addConfigs
      });
      events.push({
        type: "gate",
        z: spawnZ,
        x: 2.5,
        width: 4.7,
        op: "add",
        value: -(8 + Math.floor(rand() * 12)),
        maxValue: 40,
        shootable: true,
        step: 1,
        gateConfigs: addConfigs
      });
    } else {
      [-2.8, 0, 2.8].forEach((cx, idx) => {
        events.push({
          type: "chest",
          z: spawnZ,
          x: cx,
          hp: Math.round(baseHp * 5.0),
          rewardCoins: 65 + waveIndex * 22,
          givesWeapon: idx === 1
        });
      });
    }

    events.push({
      type: "wave",
      z: spawnZ - 14,
      x: 0,
      spreadX: 3.7,
      count: Math.min(38, 13 + waveIndex * 2),
      rows: 3,
      enemyType: pickEnemyType(waveIndex + 1, 0.6, rand),
      hp: Math.round(baseHp * 1.05)
    });

    if (waveIndex > 0 && waveIndex % 4 === 0) {
      const bossSpec = BOSS_TYPES[(waveIndex / 4 - 1) % BOSS_TYPES.length];
      events.push({
        type: "boss",
        z: spawnZ - 26,
        x: 0,
        bossSpec,
        hp: Math.round(baseHp * bossSpec.hpMult * 0.85),
        isEndlessBoss: true
      });
    }

    return events;
  }

  /* --------------------------------------------------------------------------
     PERSISTENT SAVE SYSTEM (With Exact UpgradeData.OnLevelWin Reset!)
     -------------------------------------------------------------------------- */
  const DEFAULT_SAVE = {
    coins: 250,
    gems: 5,
    level: 1,
    fireRateLvl: 1,
    damageLvl: 1,
    revenueLvl: 1,
    endlessBest: 0,
    themeId: "tunnel",
    ownedSkins: ["officer"],
    equippedSkin: "officer",
    settings: { sound: true, vibe: true, hq: true }
  };

  const SaveSystem = {
    data: null,
    load() {
      try {
        let raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.data = Object.assign({}, DEFAULT_SAVE, parsed, {
            settings: Object.assign({}, DEFAULT_SAVE.settings, parsed.settings || {})
          });
          if (!Array.isArray(this.data.ownedSkins) || !this.data.ownedSkins.length) {
            this.data.ownedSkins = ["officer"];
          }
        } else {
          this.data = JSON.parse(JSON.stringify(DEFAULT_SAVE));
        }
      } catch (e) {
        this.data = JSON.parse(JSON.stringify(DEFAULT_SAVE));
      }
      return this.data;
    },
    save() {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) {}
    },
    // Matches UpgradeData.OnLevelWin() from libil2cpp.so:
    // Resets FireRate & Damage to Lv.1, keeps Revenue level intact!
    onLevelWinReset() {
      this.data.fireRateLvl = 1;
      this.data.damageLvl = 1;
      this.save();
    },
    reset() {
      this.data = JSON.parse(JSON.stringify(DEFAULT_SAVE));
      this.save();
      return this.data;
    }
  };

  function formatNum(num) {
    num = Math.floor(num);
    if (num >= 1000000000) return (num / 1000000000).toFixed(1).replace(/\.0$/, "") + "B";
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K";
    return String(num);
  }

  /* --------------------------------------------------------------------------
     PROCEDURAL WEB AUDIO SYNTHESIZER + HAPTICS
     -------------------------------------------------------------------------- */
  const SoundFX = {
    ctx: null,
    lastShotAt: 0,
    lastHitAt: 0,
    init() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    },
    isOn() { return SaveSystem.data && SaveSystem.data.settings.sound; },
    vibrate(pattern) {
      if (SaveSystem.data && SaveSystem.data.settings.vibe && navigator.vibrate) {
        try { navigator.vibrate(pattern); } catch (e) {}
      }
    },
    tone(freq, endFreq, dur, type, vol) {
      if (!this.isOn()) return;
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
      gain.gain.setValueAtTime(vol || 0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
    },
    shoot(weaponTier) {
      const now = performance.now();
      if (now - this.lastShotAt < 55) return;
      this.lastShotAt = now;
      this.tone(250 + weaponTier * 35, 72, 0.05, weaponTier >= 7 ? "sawtooth" : "square", 0.05);
    },
    hit() {
      const now = performance.now();
      if (now - this.lastHitAt < 40) return;
      this.lastHitAt = now;
      this.tone(210, 110, 0.035, "triangle", 0.045);
    },
    zombieDie() { this.tone(440, 150, 0.075, "sine", 0.065); },
    gateGood() { this.tone(540, 960, 0.14, "triangle", 0.14); this.vibrate(20); },
    gateBad() { this.tone(230, 88, 0.18, "sawtooth", 0.13); this.vibrate([25, 25, 25]); },
    weaponUp() {
      this.tone(460, 680, 0.1, "triangle", 0.14);
      setTimeout(() => this.tone(680, 1080, 0.18, "triangle", 0.16), 90);
      this.vibrate(35);
    },
    explosion() { this.tone(145, 26, 0.28, "sawtooth", 0.2); this.vibrate(55); },
    upgrade() { this.tone(560, 900, 0.11, "sine", 0.14); this.vibrate(15); },
    bossWarn() {
      this.tone(210, 320, 0.22, "sawtooth", 0.14);
      setTimeout(() => this.tone(210, 320, 0.22, "sawtooth", 0.14), 260);
      this.vibrate([40, 40, 60]);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, idx) => {
        setTimeout(() => this.tone(f, f * 1.04, 0.18, "triangle", 0.15), idx * 95);
      });
      this.vibrate([30, 30, 70]);
    },
    lose() {
      [340, 260, 180].forEach((f, idx) => {
        setTimeout(() => this.tone(f, f * 0.82, 0.22, "sawtooth", 0.13), idx * 125);
      });
      this.vibrate(85);
    }
  };

  global.GameData = {
    CONSTANTS,
    THEMES,
    WEAPONS,
    SKINS,
    ENEMY_TYPES,
    BOSS_TYPES,
    GateConfigHelper,
    Upgrades,
    buildStageEvents,
    buildEndlessChunk,
    formatNum
  };
  global.SaveSystem = SaveSystem;
  global.SoundFX = SoundFX;
})(window);
