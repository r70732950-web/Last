/* ============================================================================
   Last Bridge Z - Static Tunnel/Bridge Arena, Decimal Gates, Chests & 3D Models
   Updated File 2 of 3: models.js
   Requires: THREE (r128) & window.GameData
   ============================================================================ */

(function (global) {
  "use strict";

  const THREE = global.THREE;

  /* --------------------------------------------------------------------------
     SHARED GEOMETRIES & MATERIAL CACHE (Optimized for 60 FPS on Mobile)
     -------------------------------------------------------------------------- */
  const Geo = {};
  const MatCache = new Map();

  function initSharedGeometries() {
    if (Geo.ready) return;
    Geo.ready = true;

    // Character parts
    Geo.head = new THREE.SphereGeometry(0.27, 12, 10);
    Geo.torso = new THREE.BoxGeometry(0.44, 0.48, 0.26);
    Geo.limb = new THREE.BoxGeometry(0.14, 0.36, 0.15);
    Geo.boot = new THREE.BoxGeometry(0.17, 0.13, 0.23);
    Geo.eye = new THREE.SphereGeometry(0.044, 6, 6);
    Geo.shadow = new THREE.CircleGeometry(0.36, 12);
    Geo.shadow.rotateX(-Math.PI / 2);

    // Hats & Archetype accessories
    Geo.capCrown = new THREE.CylinderGeometry(0.24, 0.28, 0.14, 12);
    Geo.capBrim = new THREE.BoxGeometry(0.4, 0.05, 0.25);
    Geo.trafficCone = new THREE.ConeGeometry(0.25, 0.56, 10);
    Geo.coneBase = new THREE.BoxGeometry(0.48, 0.06, 0.48);
    Geo.coneStripe = new THREE.CylinderGeometry(0.13, 0.18, 0.12, 10);
    Geo.chefHat = new THREE.CylinderGeometry(0.26, 0.21, 0.34, 10);
    Geo.horn = new THREE.ConeGeometry(0.08, 0.28, 7);
    Geo.crown = new THREE.CylinderGeometry(0.27, 0.23, 0.22, 8);
    Geo.helmet = new THREE.SphereGeometry(0.31, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);

    // Props (Tires, Crates, Barrels, Treasure Chests)
    Geo.tire = new THREE.TorusGeometry(0.54, 0.23, 10, 18);
    Geo.tire.rotateX(Math.PI / 2);
    Geo.tireHub = new THREE.CylinderGeometry(0.34, 0.34, 0.34, 12);
    Geo.crate = new THREE.BoxGeometry(0.84, 0.84, 0.84);
    Geo.barrel = new THREE.CylinderGeometry(0.52, 0.52, 1.3, 14);
    Geo.barrelBand = new THREE.CylinderGeometry(0.55, 0.55, 0.16, 14);

    Geo.chestBase = new THREE.BoxGeometry(1.55, 0.82, 1.05);
    Geo.chestLid = new THREE.CylinderGeometry(0.525, 0.525, 1.55, 12, 1, false, 0, Math.PI);
    Geo.chestLid.rotateZ(Math.PI / 2);
    Geo.chestBand = new THREE.BoxGeometry(0.18, 0.88, 1.12);
    Geo.chestLock = new THREE.BoxGeometry(0.28, 0.32, 0.14);

    // Combat & FX
    Geo.bullet = new THREE.SphereGeometry(1, 7, 6);
    Geo.particle = new THREE.BoxGeometry(0.17, 0.17, 0.17);
    Geo.coin = new THREE.CylinderGeometry(0.28, 0.28, 0.09, 12);
    Geo.coin.rotateX(Math.PI / 2);
    Geo.ring = new THREE.RingGeometry(0.58, 0.82, 22);
    Geo.ring.rotateX(-Math.PI / 2);
  }

  function getMat(color, opts) {
    const o = opts || {};
    const key = [
      color,
      o.emissive || 0,
      o.emissiveIntensity || 0,
      o.roughness ?? 0.65,
      o.metalness ?? 0.08,
      o.transparent ? 1 : 0,
      o.opacity ?? 1
    ].join("_");
    if (MatCache.has(key)) return MatCache.get(key);
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: o.emissive || 0x000000,
      emissiveIntensity: o.emissiveIntensity || 0,
      roughness: o.roughness ?? 0.65,
      metalness: o.metalness ?? 0.08,
      transparent: Boolean(o.transparent),
      opacity: o.opacity ?? 1
    });
    MatCache.set(key, mat);
    return mat;
  }

  /* --------------------------------------------------------------------------
     CANVAS TEXTURE GENERATORS (Static Road, Tunnel Tiles, Water/Lava, Labels)
     -------------------------------------------------------------------------- */
  function makeSkyTexture(topHex, bottomHex) {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#" + topHex.toString(16).padStart(6, "0"));
    g.addColorStop(1, "#" + bottomHex.toString(16).padStart(6, "0"));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeRoadTexture(theme) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");

    const base = "#" + theme.roadColor.toString(16).padStart(6, "0");
    const stripe = "#" + theme.roadStripe.toString(16).padStart(6, "0");

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    if (theme.isTunnel) {
      // Clean concrete metro floor slabs with dark seams
      ctx.strokeStyle = "rgba(15, 23, 42, 0.28)";
      ctx.lineWidth = 6;
      for (let y = 0; y < 512; y += 128) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(256, 0);
      ctx.lineTo(256, 512);
      ctx.stroke();

      // Subtle yellow-black caution strips along the edges
      ctx.fillStyle = theme.id === "winter" ? "rgba(255,255,255,0.45)" : "rgba(250, 204, 21, 0.65)";
      ctx.fillRect(14, 0, 14, 512);
      ctx.fillRect(484, 0, 14, 512);

      // Subtle center guide line
      ctx.fillStyle = stripe;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(249, 24, 14, 80);
      ctx.fillRect(249, 152, 14, 80);
      ctx.fillRect(249, 280, 14, 80);
      ctx.fillRect(249, 408, 14, 80);
      ctx.globalAlpha = 1;
    } else {
      // Asphalt grain
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      for (let i = 0; i < 120; i++) {
        ctx.fillRect((i * 73) % 512, (i * 137) % 512, 6 + (i % 8), 3);
      }

      // Glowing magma cracks for Fiery Road
      if (theme.id === "fire") {
        ctx.strokeStyle = "rgba(251, 146, 60, 0.62)";
        ctx.lineWidth = 4;
        for (let i = 0; i < 6; i++) {
          const y = i * 88 + 20;
          ctx.beginPath();
          ctx.moveTo(24, y);
          ctx.lineTo(78, y + 18);
          ctx.lineTo(116, y + 6);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(488, y + 32);
          ctx.lineTo(432, y + 48);
          ctx.lineTo(392, y + 34);
          ctx.stroke();
        }
      }

      ctx.fillStyle = stripe;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(22, 0, 12, 512);
      ctx.fillRect(478, 0, 12, 512);

      ctx.globalAlpha = 0.88;
      ctx.fillRect(246, 32, 20, 176);
      ctx.fillRect(246, 288, 20, 176);
      ctx.globalAlpha = 1;
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 14);
    tex.anisotropy = 4;
    return tex;
  }

  function makeWaterTexture(theme) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#" + theme.waterColor.toString(16).padStart(6, "0");
    ctx.fillRect(0, 0, 256, 256);

    if (theme.id === "fire") {
      ctx.fillStyle = "#fde047";
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 24; i++) {
        ctx.beginPath();
        ctx.ellipse((i * 59) % 256, (i * 97) % 256, 28, 10, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#7c2d12";
      ctx.globalAlpha = 0.42;
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.ellipse((i * 83 + 20) % 256, (i * 47 + 15) % 256, 24, 12, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      for (let i = 0; i < 36; i++) {
        ctx.fillRect((i * 67) % 256, (i * 43) % 256, 32, 4);
      }
    }
    ctx.globalAlpha = 1;

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 20);
    return tex;
  }

  function makeLabelCanvas(text, opts) {
    const o = opts || {};
    const w = o.width || 256;
    const h = o.height || 128;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    drawLabelOnCanvas(ctx, w, h, text, o);
    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    return { canvas: c, ctx, tex };
  }

  function drawLabelOnCanvas(ctx, w, h, text, opts) {
    const o = opts || {};
    ctx.clearRect(0, 0, w, h);

    if (o.bg) {
      ctx.fillStyle = o.bg;
      const r = o.radius || 22;
      ctx.beginPath();
      ctx.moveTo(r, 8);
      ctx.lineTo(w - r, 8);
      ctx.quadraticCurveTo(w - 8, 8, w - 8, r);
      ctx.lineTo(w - 8, h - r);
      ctx.quadraticCurveTo(w - 8, h - 8, w - r, h - 8);
      ctx.lineTo(r, h - 8);
      ctx.quadraticCurveTo(8, h - 8, 8, h - r);
      ctx.lineTo(8, r);
      ctx.quadraticCurveTo(8, 8, r, 8);
      ctx.closePath();
      ctx.fill();
      if (o.border) {
        ctx.lineWidth = 8;
        ctx.strokeStyle = o.border;
        ctx.stroke();
      }
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (o.subText) {
      ctx.font = `900 ${o.subSize || 30}px "Trebuchet MS", sans-serif`;
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#0f172a";
      ctx.strokeText(o.subText, w / 2, h * 0.26);
      ctx.fillStyle = o.subColor || "#fef08a";
      ctx.fillText(o.subText, w / 2, h * 0.26);
    }

    const fontSize = o.fontSize || 74;
    ctx.font = `900 ${fontSize}px "Trebuchet MS", sans-serif`;
    ctx.lineWidth = o.strokeWidth || 13;
    ctx.strokeStyle = "#0f172a";
    const yPos = o.subText ? h * 0.65 : h * 0.52;
    ctx.strokeText(text, w / 2, yPos);
    ctx.fillStyle = o.color || "#ffffff";
    ctx.fillText(text, w / 2, yPos);
  }

  /* --------------------------------------------------------------------------
     1. STATIC ARENA BUILDER (Metro Tunnel + Open Bridge/Fiery Road)
     Floor and walls stay FIXED in place; enemies & gates march toward player!
     -------------------------------------------------------------------------- */
  function createEnvironment(scene, theme) {
    initSharedGeometries();

    const env = {
      group: new THREE.Group(),
      tunnelGroup: new THREE.Group(),
      bridgeGroup: new THREE.Group(),
      roadTex: null,
      waterTex: null,
      roadMat: null,
      curbMat: null,
      waterMat: null,
      pillarMat: null,
      cableMat: null,
      tunnelWallMat: null,
      tunnelLightMat: null,
      ambientLight: null,
      dirLight: null,
      weatherPoints: null,
      weatherMode: "none"
    };

    // Lighting
    env.ambientLight = new THREE.HemisphereLight(theme.ambientColor, 0x1e293b, theme.ambientIntensity);
    scene.add(env.ambientLight);

    env.dirLight = new THREE.DirectionalLight(theme.sunColor, theme.sunIntensity);
    env.dirLight.position.set(10, 26, 18);
    env.dirLight.castShadow = true;
    env.dirLight.shadow.mapSize.width = 1024;
    env.dirLight.shadow.mapSize.height = 1024;
    env.dirLight.shadow.camera.near = 2;
    env.dirLight.shadow.camera.far = 95;
    const d = 24;
    env.dirLight.shadow.camera.left = -d;
    env.dirLight.shadow.camera.right = d;
    env.dirLight.shadow.camera.top = d;
    env.dirLight.shadow.camera.bottom = -d;
    scene.add(env.dirLight);

    const roadLen = 140;
    const roadW = global.GameData.CONSTANTS.ROAD_WIDTH;

    // Stationary Road / Arena Floor
    env.roadTex = makeRoadTexture(theme);
    env.roadMat = new THREE.MeshStandardMaterial({
      map: env.roadTex,
      roughness: 0.85,
      metalness: 0.05
    });
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(roadW, roadLen), env.roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0, -52);
    roadMesh.receiveShadow = true;
    env.group.add(roadMesh);

    // Subtle Player Defense Line across the floor (shows where your army holds the line)
    const defLineMat = getMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.4, transparent: true, opacity: 0.45 });
    const defLine = new THREE.Mesh(new THREE.PlaneGeometry(roadW - 0.6, 0.22), defLineMat);
    defLine.rotation.x = -Math.PI / 2;
    defLine.position.set(0, 0.015, global.GameData.CONSTANTS.PLAYER_Z - 1.35);
    env.group.add(defLine);

    // Concrete under-deck
    const deckMesh = new THREE.Mesh(new THREE.BoxGeometry(roadW + 1.4, 1.2, roadLen), getMat(0x1e293b, { roughness: 0.9 }));
    deckMesh.position.set(0, -0.62, -52);
    env.group.add(deckMesh);

    // Raised Curbs
    env.curbMat = new THREE.MeshStandardMaterial({ color: theme.curbColor, roughness: 0.6 });
    const curbGeo = new THREE.BoxGeometry(0.85, 0.58, roadLen);
    const leftCurb = new THREE.Mesh(curbGeo, env.curbMat);
    leftCurb.position.set(-(roadW / 2 + 0.35), 0.25, -52);
    const rightCurb = new THREE.Mesh(curbGeo, env.curbMat);
    rightCurb.position.set(roadW / 2 + 0.35, 0.25, -52);
    env.group.add(leftCurb, rightCurb);

    // Shared Materials for Bridge & Tunnel
    env.pillarMat = new THREE.MeshStandardMaterial({ color: theme.pillarColor, roughness: 0.52, metalness: 0.2 });
    env.cableMat = new THREE.MeshStandardMaterial({
      color: theme.cableColor,
      emissive: theme.cableColor,
      emissiveIntensity: 0.35,
      roughness: 0.38
    });

    /* --- A) STATIC METRO TUNNEL SHELL (Like the Video!) --- */
    env.tunnelWallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78, metalness: 0.12 });
    env.tunnelLightMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
      roughness: 0.2
    });

    const wallH = 11.5;
    const wallX = roadW / 2 + 1.05;
    const sideWallGeo = new THREE.BoxGeometry(0.9, wallH, roadLen);
    const tLeftWall = new THREE.Mesh(sideWallGeo, env.tunnelWallMat);
    tLeftWall.position.set(-wallX, wallH / 2 - 0.5, -52);
    const tRightWall = new THREE.Mesh(sideWallGeo, env.tunnelWallMat);
    tRightWall.position.set(wallX, wallH / 2 - 0.5, -52);

    // Angled upper walls (gives subway tunnel feel while keeping camera view open)
    const bevelGeo = new THREE.BoxGeometry(2.4, 0.9, roadLen);
    const bevelL = new THREE.Mesh(bevelGeo, env.tunnelWallMat);
    bevelL.position.set(-wallX + 0.9, wallH - 0.2, -52);
    bevelL.rotation.z = -0.45;
    const bevelR = new THREE.Mesh(bevelGeo, env.tunnelWallMat);
    bevelR.position.set(wallX - 0.9, wallH - 0.2, -52);
    bevelR.rotation.z = 0.45;
    env.tunnelGroup.add(tLeftWall, tRightWall, bevelL, bevelR);

    // Static Concrete Ribs & Glowing Wall Lamps down the tunnel
    const ribSideGeo = new THREE.BoxGeometry(0.55, wallH, 0.95);
    const ribTopGeo = new THREE.BoxGeometry(roadW + 2.4, 0.9, 0.95);
    const lampGeo = new THREE.BoxGeometry(0.18, 0.32, 3.4);

    for (let z = 6; z >= -108; z -= 14) {
      const rL = new THREE.Mesh(ribSideGeo, env.pillarMat);
      rL.position.set(-wallX + 0.55, wallH / 2 - 0.4, z);
      const rR = new THREE.Mesh(ribSideGeo, env.pillarMat);
      rR.position.set(wallX - 0.55, wallH / 2 - 0.4, z);
      env.tunnelGroup.add(rL, rR);

      // Put ceiling cross-ribs only further down the tunnel so camera view stays unobstructed
      if (z <= -18) {
        const rTop = new THREE.Mesh(ribTopGeo, env.pillarMat);
        rTop.position.set(0, wallH + 0.4, z);
        env.tunnelGroup.add(rTop);
      }

      // Glowing side light strip between ribs
      const lampL = new THREE.Mesh(lampGeo, env.tunnelLightMat);
      lampL.position.set(-wallX + 0.5, 4.6, z - 7);
      const lampR = new THREE.Mesh(lampGeo, env.tunnelLightMat);
      lampR.position.set(wallX - 0.5, 4.6, z - 7);
      env.tunnelGroup.add(lampL, lampR);
    }

    // Dark tunnel far-end portal backdrop
    const backPortal = new THREE.Mesh(new THREE.PlaneGeometry(roadW + 4, 18), getMat(0x0b1220, { roughness: 1 }));
    backPortal.position.set(0, 7, -112);
    env.tunnelGroup.add(backPortal);
    env.group.add(env.tunnelGroup);

    /* --- B) STATIC OPEN BRIDGE / FIERY HIGHWAY STRUCTURE --- */
    env.waterTex = makeWaterTexture(theme);
    env.waterMat = new THREE.MeshStandardMaterial({
      map: env.waterTex,
      emissive: theme.waterEmissive,
      emissiveIntensity: 0.2,
      roughness: 0.35
    });
    const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), env.waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(0, -4.6, -55);
    env.bridgeGroup.add(waterMesh);

    const towerGeo = new THREE.BoxGeometry(0.95, 16, 1.1);
    const crossGeo = new THREE.BoxGeometry(roadW + 3.2, 1.1, 0.9);
    const railGeo = new THREE.BoxGeometry(0.22, 0.22, roadLen);
    const cableGeo = new THREE.CylinderGeometry(0.08, 0.08, 12, 6);
    const sideX = roadW / 2 + 1.05;

    const leftRail = new THREE.Mesh(railGeo, env.cableMat);
    leftRail.position.set(-sideX + 0.2, 1.65, -52);
    const rightRail = new THREE.Mesh(railGeo, env.cableMat);
    rightRail.position.set(sideX - 0.2, 1.65, -52);
    env.bridgeGroup.add(leftRail, rightRail);

    for (let z = 4; z >= -104; z -= 26) {
      const lT = new THREE.Mesh(towerGeo, env.pillarMat);
      lT.position.set(-sideX, 5.2, z);
      const rT = new THREE.Mesh(towerGeo, env.pillarMat);
      rT.position.set(sideX, 5.2, z);
      env.bridgeGroup.add(lT, rT);

      if (z <= -16) {
        const beam = new THREE.Mesh(crossGeo, env.pillarMat);
        beam.position.set(0, 12.4, z);
        env.bridgeGroup.add(beam);
      }

      for (let c = 1; c <= 4; c++) {
        const cz = z - (c / 5) * 26;
        const ch = 0.55 + Math.abs(c - 2.5) * 0.18;
        const cL = new THREE.Mesh(cableGeo, env.cableMat);
        cL.scale.y = ch;
        cL.position.set(-sideX + 0.2, 4.4 * ch, cz);
        const cR = new THREE.Mesh(cableGeo, env.cableMat);
        cR.scale.y = ch;
        cR.position.set(sideX - 0.2, 4.4 * ch, cz);
        env.bridgeGroup.add(cL, cR);
      }
    }
    env.group.add(env.bridgeGroup);

    /* --- C) AMBIENT WEATHER PARTICLES (Embers for Fiery Road, Snow for Frost) --- */
    const pCount = 110;
    const pPositions = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 18;
      pPositions[i * 3 + 1] = Math.random() * 12;
      pPositions[i * 3 + 2] = -Math.random() * 82 + 8;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xfb923c,
      size: 0.3,
      transparent: true,
      opacity: 0.85
    });
    env.weatherPoints = new THREE.Points(pGeo, pMat);
    env.weatherPoints.visible = false;
    env.group.add(env.weatherPoints);

    scene.add(env.group);
    applyTheme(scene, env, theme);
    return env;
  }

  function applyTheme(scene, env, theme) {
    scene.background = makeSkyTexture(theme.skyTop, theme.skyBottom);
    scene.fog = new THREE.Fog(theme.fogColor, theme.fogNear, theme.fogFar);

    if (env.roadTex) env.roadTex.dispose();
    env.roadTex = makeRoadTexture(theme);
    env.roadMat.map = env.roadTex;
    env.roadMat.needsUpdate = true;

    if (env.waterTex) env.waterTex.dispose();
    env.waterTex = makeWaterTexture(theme);
    env.waterMat.map = env.waterTex;
    env.waterMat.emissive.setHex(theme.waterEmissive);
    env.waterMat.emissiveIntensity = theme.id === "fire" ? 0.65 : 0.16;
    env.waterMat.needsUpdate = true;

    env.curbMat.color.setHex(theme.curbColor);
    env.pillarMat.color.setHex(theme.pillarColor);
    env.cableMat.color.setHex(theme.cableColor);
    env.cableMat.emissive.setHex(theme.id === "fire" ? theme.cableColor : 0x000000);
    env.cableMat.emissiveIntensity = theme.id === "fire" ? 0.5 : 0;

    env.tunnelGroup.visible = Boolean(theme.isTunnel);
    env.bridgeGroup.visible = !theme.isTunnel;
    if (theme.isTunnel) {
      env.tunnelWallMat.color.setHex(theme.id === "winter" ? 0x64748b : 0x334155);
      env.tunnelLightMat.emissive.setHex(theme.cableColor);
    }

    env.ambientLight.color.setHex(theme.ambientColor);
    env.ambientLight.intensity = theme.ambientIntensity;
    env.dirLight.color.setHex(theme.sunColor);
    env.dirLight.intensity = theme.sunIntensity;

    if (theme.hasEmbers) {
      env.weatherMode = "embers";
      env.weatherPoints.visible = true;
      env.weatherPoints.material.color.setHex(0xfb923c);
      env.weatherPoints.material.size = 0.34;
    } else if (theme.hasSnow) {
      env.weatherMode = "snow";
      env.weatherPoints.visible = true;
      env.weatherPoints.material.color.setHex(0xffffff);
      env.weatherPoints.material.size = 0.28;
    } else {
      env.weatherMode = "none";
      env.weatherPoints.visible = false;
    }
  }

  function updateEnvironment(env, dt) {
    // Ground & Tunnel stay completely STATIC! Only water/lava gently shimmers & embers/snow float.
    if (env.waterTex && env.bridgeGroup.visible) {
      env.waterTex.offset.y -= dt * 0.18;
    }

    if (env.weatherPoints && env.weatherPoints.visible) {
      const pos = env.weatherPoints.geometry.attributes.position;
      const isEmber = env.weatherMode === "embers";
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i);
        if (isEmber) {
          y += dt * 2.4;
          if (y > 12) y = -1;
        } else {
          y -= dt * 2.8;
          if (y < 0) y = 12;
        }
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  }

  /* --------------------------------------------------------------------------
     2. 8 DISTINCT 3D WEAPON MESHES (Weapon1 .. Weapon8)
     -------------------------------------------------------------------------- */
  function createWeaponMesh(weaponSpec) {
    const group = new THREE.Group();
    const bodyMat = getMat(weaponSpec.bodyColor, { roughness: 0.4, metalness: 0.35 });
    const accMat = getMat(weaponSpec.accentColor, {
      roughness: 0.35,
      emissive: weaponSpec.tier >= 5 ? weaponSpec.accentColor : 0x000000,
      emissiveIntensity: weaponSpec.tier >= 5 ? 0.38 : 0
    });

    const barrelLen = weaponSpec.length;
    const thickness = weaponSpec.tier >= 7 ? 0.18 : weaponSpec.tier >= 4 ? 0.14 : 0.11;

    const receiver = new THREE.Mesh(
      new THREE.BoxGeometry(thickness, thickness * 1.15, barrelLen),
      bodyMat
    );
    receiver.position.set(0, 0, -barrelLen * 0.42);
    group.add(receiver);

    const topAcc = new THREE.Mesh(
      new THREE.BoxGeometry(thickness * 0.72, thickness * 0.55, barrelLen * 0.6),
      accMat
    );
    topAcc.position.set(0, thickness * 0.72, -barrelLen * 0.45);
    group.add(topAcc);

    if (weaponSpec.tier === 6) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, barrelLen * 0.75, 8), accMat);
      cyl.rotation.x = Math.PI / 2;
      cyl.position.set(0, 0, -barrelLen * 0.65);
      group.add(cyl);
    } else if (weaponSpec.tier === 8) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 8), accMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(0, 0, -barrelLen * 0.96);
      group.add(cone);
    }

    return group;
  }

  /* --------------------------------------------------------------------------
     3. CARTOON SOLDIER MODEL (Stationary Stance + Strafe Shuffle)
     -------------------------------------------------------------------------- */
  function createSoldier(skin, weaponTier) {
    initSharedGeometries();
    const root = new THREE.Group();

    const uniformMat = getMat(skin.uniform, { roughness: 0.55 });
    const pantsMat = getMat(skin.pants, { roughness: 0.7 });
    const hatMat = getMat(skin.hat, { roughness: 0.45 });
    const skinMat = getMat(skin.skin, { roughness: 0.6 });
    const bootMat = getMat(0x0f172a, { roughness: 0.6 });
    const accentMat = getMat(skin.accent, { roughness: 0.35, metalness: 0.3 });

    const shadow = new THREE.Mesh(Geo.shadow, getMat(0x0f172a, { transparent: true, opacity: 0.32 }));
    shadow.position.y = 0.02;
    root.add(shadow);

    const body = new THREE.Group();
    root.add(body);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.12, 0.43, 0);
    const lLegMesh = new THREE.Mesh(Geo.limb, pantsMat);
    lLegMesh.position.y = -0.17;
    const lBoot = new THREE.Mesh(Geo.boot, bootMat);
    lBoot.position.set(0, -0.36, -0.03);
    leftLeg.add(lLegMesh, lBoot);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.12, 0.43, 0);
    const rLegMesh = new THREE.Mesh(Geo.limb, pantsMat);
    rLegMesh.position.y = -0.17;
    const rBoot = new THREE.Mesh(Geo.boot, bootMat);
    rBoot.position.set(0, -0.36, -0.03);
    rightLeg.add(rLegMesh, rBoot);

    const torso = new THREE.Mesh(Geo.torso, uniformMat);
    torso.position.y = 0.7;
    torso.castShadow = true;

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.08, 0.29), bootMat);
    belt.position.y = 0.5;

    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.05), accentMat);
    badge.position.set(0.11, 0.78, -0.13);

    const head = new THREE.Mesh(Geo.head, skinMat);
    head.position.y = 1.18;
    head.castShadow = true;

    const cap = new THREE.Mesh(Geo.capCrown, hatMat);
    cap.position.y = 1.4;
    const brim = new THREE.Mesh(Geo.capBrim, bootMat);
    brim.position.set(0, 1.34, -0.14);
    const hatStar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.04), accentMat);
    hatStar.position.set(0, 1.4, -0.24);

    const leftArm = new THREE.Mesh(Geo.limb, uniformMat);
    leftArm.position.set(-0.27, 0.75, -0.13);
    leftArm.rotation.x = Math.PI * 0.44;

    const rightArm = new THREE.Mesh(Geo.limb, uniformMat);
    rightArm.position.set(0.27, 0.75, -0.17);
    rightArm.rotation.x = Math.PI * 0.46;

    const weaponMount = new THREE.Group();
    weaponMount.position.set(0.22, 0.75, -0.3);

    const wSpec = global.GameData.WEAPONS[Math.max(0, (weaponTier || 1) - 1)];
    const wMesh = createWeaponMesh(wSpec);
    weaponMount.add(wMesh);

    body.add(leftLeg, rightLeg, torso, belt, badge, head, cap, brim, hatStar, leftArm, rightArm, weaponMount);

    root.userData = {
      body,
      leftLeg,
      rightLeg,
      torso,
      head,
      cap,
      lLegMesh,
      rLegMesh,
      leftArm,
      rightArm,
      badge,
      hatStar,
      weaponMount,
      weaponMesh: wMesh,
      weaponTier: weaponTier || 1,
      recoil: 0
    };

    return root;
  }

  function updateSoldierWeapon(soldier, weaponTier) {
    const u = soldier.userData;
    if (u.weaponTier === weaponTier) return;
    u.weaponTier = weaponTier;
    if (u.weaponMesh) u.weaponMount.remove(u.weaponMesh);
    const wSpec = global.GameData.WEAPONS[Math.max(0, Math.min(global.GameData.WEAPONS.length - 1, weaponTier - 1))];
    u.weaponMesh = createWeaponMesh(wSpec);
    u.weaponMount.add(u.weaponMesh);
  }

  function applySkinToSoldier(soldier, skin) {
    const u = soldier.userData;
    const uniformMat = getMat(skin.uniform, { roughness: 0.55 });
    const pantsMat = getMat(skin.pants, { roughness: 0.7 });
    const hatMat = getMat(skin.hat, { roughness: 0.45 });
    const skinMat = getMat(skin.skin, { roughness: 0.6 });
    const accentMat = getMat(skin.accent, { roughness: 0.35, metalness: 0.3 });

    u.torso.material = uniformMat;
    u.leftArm.material = uniformMat;
    u.rightArm.material = uniformMat;
    u.lLegMesh.material = pantsMat;
    u.rLegMesh.material = pantsMat;
    u.cap.material = hatMat;
    u.head.material = skinMat;
    u.badge.material = accentMat;
    u.hatStar.material = accentMat;
  }

  function animateSoldier(soldier, time, strafeVel, dt, phase) {
    const u = soldier.userData;
    const speedMag = Math.min(1, Math.abs(strafeVel) * 0.14);

    if (speedMag > 0.08) {
      // Side-stepping leg shuffle & slight lean when dragging left/right
      const swing = Math.sin(time * 18 + phase) * 0.45 * speedMag;
      u.leftLeg.rotation.x = swing;
      u.rightLeg.rotation.x = -swing;
      u.body.rotation.z += (-Math.sign(strafeVel) * 0.12 * speedMag - u.body.rotation.z) * Math.min(1, dt * 12);
      u.body.position.y = Math.abs(Math.sin(time * 18 + phase)) * 0.06 * speedMag;
    } else {
      // Ready combat stance standing ground
      u.leftLeg.rotation.x *= 0.82;
      u.rightLeg.rotation.x *= 0.82;
      u.body.rotation.z *= 0.85;
      u.body.position.y = Math.sin(time * 4 + phase) * 0.025;
    }

    if (u.recoil > 0) {
      u.recoil = Math.max(0, u.recoil - dt * 10);
      u.weaponMount.position.z = -0.3 + u.recoil * 0.12;
    } else {
      u.weaponMount.position.z = -0.3;
    }
  }

  /* --------------------------------------------------------------------------
     4. CARTOON ZOMBIES & BOSSES (With Traffic Cone Zombie & Slugger Boss!)
     -------------------------------------------------------------------------- */
  function createEnemyMesh(spec, isBoss) {
    initSharedGeometries();
    const root = new THREE.Group();

    const skinMat = getMat(spec.skinColor, { roughness: 0.7 });
    const shirtMat = getMat(spec.shirtColor, { roughness: 0.75 });
    const pantsMat = getMat(spec.pantsColor, { roughness: 0.8 });
    const eyeMat = getMat(isBoss ? 0xef4444 : 0xfef08a, {
      emissive: isBoss ? 0xef4444 : 0xfacc15,
      emissiveIntensity: 0.9
    });

    const shadow = new THREE.Mesh(Geo.shadow, getMat(0x0f172a, { transparent: true, opacity: 0.34 }));
    shadow.position.y = 0.02;
    root.add(shadow);

    const body = new THREE.Group();
    root.add(body);

    const leftLeg = new THREE.Mesh(Geo.limb, pantsMat);
    leftLeg.position.set(-0.12, 0.24, 0);
    const rightLeg = new THREE.Mesh(Geo.limb, pantsMat);
    rightLeg.position.set(0.12, 0.24, 0);

    const torso = new THREE.Mesh(Geo.torso, shirtMat);
    torso.position.y = 0.66;
    torso.castShadow = isBoss;

    const leftArm = new THREE.Mesh(Geo.limb, skinMat);
    leftArm.position.set(-0.28, 0.74, 0.2);
    leftArm.rotation.x = -Math.PI * 0.45;

    const rightArm = new THREE.Mesh(Geo.limb, skinMat);
    rightArm.position.set(0.28, 0.74, 0.2);
    rightArm.rotation.x = -Math.PI * 0.45;

    const head = new THREE.Mesh(Geo.head, skinMat);
    head.position.y = 1.15;

    const eyeL = new THREE.Mesh(Geo.eye, eyeMat);
    eyeL.position.set(-0.095, 1.17, 0.23);
    const eyeR = new THREE.Mesh(Geo.eye, eyeMat);
    eyeR.position.set(0.095, 1.17, 0.23);

    body.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, eyeL, eyeR);

    // Archetype Hats
    if (spec.hatType === "cone") {
      // Iconic Orange Traffic Cone on Head (Like the video!)
      const coneGroup = new THREE.Group();
      const cBase = new THREE.Mesh(Geo.coneBase, getMat(0xf97316));
      const cBody = new THREE.Mesh(Geo.trafficCone, getMat(0xf97316, { roughness: 0.45 }));
      cBody.position.y = 0.29;
      const cStripe = new THREE.Mesh(Geo.coneStripe, getMat(0xffffff));
      cStripe.position.y = 0.28;
      coneGroup.add(cBase, cBody, cStripe);
      coneGroup.position.set(0.03, 1.38, -0.02);
      coneGroup.rotation.z = -0.14;
      body.add(coneGroup);
    } else if (spec.hatType === "capRed") {
      // Red Baseball Cap for Slugger Boss
      const cap = new THREE.Mesh(Geo.capCrown, getMat(0xdc2626));
      cap.position.y = 1.39;
      const brim = new THREE.Mesh(Geo.capBrim, getMat(0x991b1b));
      brim.position.set(0, 1.33, 0.16);
      body.add(cap, brim);
    } else if (spec.hatType === "chef") {
      const hat = new THREE.Mesh(Geo.chefHat, getMat(0xffffff));
      hat.position.y = 1.5;
      body.add(hat);
    } else if (spec.hatType === "horns") {
      const hornMat = getMat(0xe2e8f0);
      const hL = new THREE.Mesh(Geo.horn, hornMat);
      hL.position.set(-0.19, 1.43, 0);
      hL.rotation.z = 0.42;
      const hR = new THREE.Mesh(Geo.horn, hornMat);
      hR.position.set(0.19, 1.43, 0);
      hR.rotation.z = -0.42;
      body.add(hL, hR);
    } else if (spec.hatType === "stem") {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.22, 6), getMat(0x15803d));
      stem.position.y = 1.45;
      body.add(stem);
    } else if (spec.hatType === "helmet") {
      const helm = new THREE.Mesh(Geo.helmet, getMat(0x334155, { metalness: 0.4 }));
      helm.position.y = 1.18;
      body.add(helm);
    } else if (spec.hatType === "crown") {
      const crown = new THREE.Mesh(Geo.crown, getMat(0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.35 }));
      crown.position.y = 1.43;
      body.add(crown);
    }

    // Boss Danger Ring + Giant Bat / Club
    if (isBoss) {
      const aura = new THREE.Mesh(
        Geo.ring,
        getMat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.85, transparent: true, opacity: 0.72 })
      );
      aura.scale.set(1.45, 1.45, 1);
      aura.position.y = 0.04;
      root.add(aura);

      const bat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.05, 1.15, 8),
        getMat(spec.id === "boss_batter" ? 0xd97706 : 0x475569, { roughness: 0.5 })
      );
      bat.position.set(0.32, 1.05, 0.4);
      bat.rotation.x = 0.55;
      bat.rotation.z = -0.25;
      body.add(bat);
    }

    root.scale.setScalar(spec.scale);

    root.userData = {
      body,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      torso,
      head,
      baseSkinMat: skinMat,
      baseShirtMat: shirtMat,
      hitFlash: 0
    };

    return root;
  }

  function flashEnemyHit(enemyMesh) {
    const u = enemyMesh.userData;
    const flashMat = getMat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.75 });
    u.torso.material = flashMat;
    u.head.material = flashMat;
    u.hitFlash = 0.07;
  }

  function animateEnemy(enemyMesh, time, dt, phase) {
    const u = enemyMesh.userData;
    const w = Math.sin(time * 8.5 + phase);
    u.leftLeg.rotation.x = w * 0.52;
    u.rightLeg.rotation.x = -w * 0.52;
    u.body.rotation.z = w * 0.09;
    u.leftArm.rotation.x = -Math.PI * 0.45 + w * 0.16;
    u.rightArm.rotation.x = -Math.PI * 0.45 - w * 0.16;

    if (u.hitFlash > 0) {
      u.hitFlash -= dt;
      if (u.hitFlash <= 0) {
        u.torso.material = u.baseShirtMat;
        u.head.material = u.baseSkinMat;
      }
    }
  }

  /* --------------------------------------------------------------------------
     5. SHOOTABLE GATES (Red -> Green for +/-, Red -> Gold for X0.50 -> X1.28!)
     -------------------------------------------------------------------------- */
  function formatGateText(gate) {
    if (gate.op === "mul") {
      const str = gate.isDecimal ? gate.value.toFixed(2) : String(gate.value);
      return {
        main: `X${str}`,
        sub: gate.value >= 1 ? "MULTIPLY!" : "SHOOT ▲"
      };
    }
    if (gate.op === "weapon") return { main: `GUN +${gate.value}`, sub: "UPGRADE" };
    if (gate.op === "rate") return { main: `+${gate.value}%`, sub: "FIRE RATE" };
    return {
      main: gate.value >= 0 ? `+${gate.value}` : `${gate.value}`,
      sub: gate.value < 0 ? "SHOOT ▲" : "SQUAD"
    };
  }

  function getGatePalette(gate) {
    if (gate.op === "mul") {
      if (gate.value >= 1.0) {
        // Golden Multiplier Gate (Like X1.10 / X1.28 in the video!)
        return { fill: 0xf59e0b, frame: 0xfef08a, text: "#fef08a" };
      }
      return { fill: 0xef4444, frame: 0xfca5a5, text: "#ffffff" };
    }
    if (gate.op === "weapon") return { fill: 0x0ea5e9, frame: 0x7dd3fc, text: "#fef08a" };
    if (gate.op === "rate") return { fill: 0xa855f7, frame: 0xe9d5ff, text: "#f3e8ff" };
    // Add/Sub Gate: Red when negative, Vibrant Green when >= 0 (Just like the video!)
    if (gate.value >= 0) return { fill: 0x22c55e, frame: 0x86efac, text: "#ffffff" };
    return { fill: 0xef4444, frame: 0xfca5a5, text: "#ffffff" };
  }

  function createGateMesh(spec) {
    const group = new THREE.Group();
    const w = spec.width || 4.8;
    const h = 3.0;
    const palette = getGatePalette(spec);

    const panelMat = new THREE.MeshStandardMaterial({
      color: palette.fill,
      emissive: palette.fill,
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.68,
      roughness: 0.25
    });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w - 0.34, h - 0.24, 0.16), panelMat);
    panel.position.y = h / 2;

    const postMat = new THREE.MeshStandardMaterial({ color: palette.frame, roughness: 0.35, metalness: 0.22 });
    const postGeo = new THREE.CylinderGeometry(0.18, 0.2, h + 0.12, 10);
    const pL = new THREE.Mesh(postGeo, postMat);
    pL.position.set(-w / 2 + 0.14, h / 2, 0);
    const pR = new THREE.Mesh(postGeo, postMat);
    pR.position.set(w / 2 - 0.14, h / 2, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, 0.32), postMat);
    topBar.position.set(0, h, 0);

    const txt = formatGateText(spec);
    const labelObj = makeLabelCanvas(txt.main, {
      width: 380,
      height: 180,
      fontSize: txt.main.length > 4 ? 76 : 98,
      color: palette.text,
      subText: txt.sub,
      subSize: 30
    });
    const labelMat = new THREE.MeshBasicMaterial({ map: labelObj.tex, transparent: true });
    const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.45, h - 0.55), labelMat);
    labelPlane.position.set(0, h / 2, 0.12);

    group.add(panel, pL, pR, topBar, labelPlane);

    group.userData = {
      panelMat,
      postMat,
      labelObj,
      bounce: 0
    };
    return group;
  }

  function updateGateVisual(gate) {
    const u = gate.mesh.userData;
    const palette = getGatePalette(gate);
    u.panelMat.color.setHex(palette.fill);
    u.panelMat.emissive.setHex(palette.fill);
    u.postMat.color.setHex(palette.frame);

    const txt = formatGateText(gate);
    drawLabelOnCanvas(u.labelObj.ctx, u.labelObj.canvas.width, u.labelObj.canvas.height, txt.main, {
      fontSize: txt.main.length > 4 ? 76 : 98,
      color: palette.text,
      subText: txt.sub,
      subSize: 30
    });
    u.labelObj.tex.needsUpdate = true;
    u.bounce = 0.2;
  }

  /* --------------------------------------------------------------------------
     6. TREASURE CHEST ROW (Pre-Boss Loot Chests from the Video!)
     -------------------------------------------------------------------------- */
  function createChestMesh(spec) {
    initSharedGeometries();
    const group = new THREE.Group();

    const woodMat = getMat(0x92400e, { roughness: 0.72 });
    const goldMat = getMat(0xfacc15, { emissive: 0xd97706, emissiveIntensity: 0.3, metalness: 0.55, roughness: 0.25 });

    const base = new THREE.Mesh(Geo.chestBase, woodMat);
    base.position.y = 0.44;
    base.castShadow = true;

    const lid = new THREE.Mesh(Geo.chestLid, woodMat);
    lid.position.y = 0.85;

    const bandL = new THREE.Mesh(Geo.chestBand, goldMat);
    bandL.position.set(-0.56, 0.46, 0);
    const bandR = new THREE.Mesh(Geo.chestBand, goldMat);
    bandR.position.set(0.56, 0.46, 0);
    const lock = new THREE.Mesh(Geo.chestLock, goldMat);
    lock.position.set(0, 0.78, 0.54);

    // Golden shimmer ring underneath
    const ring = new THREE.Mesh(
      Geo.ring,
      getMat(spec.givesWeapon ? 0x38bdf8 : 0xfacc15, {
        emissive: spec.givesWeapon ? 0x0284c7 : 0xf59e0b,
        emissiveIntensity: 0.75,
        transparent: true,
        opacity: 0.65
      })
    );
    ring.scale.set(1.25, 1.25, 1);
    ring.position.y = 0.03;

    group.add(base, lid, bandL, bandR, lock, ring);

    // HP Badge above chest
    const hpLabel = makeLabelCanvas(String(Math.ceil(spec.hp)), {
      width: 220,
      height: 110,
      fontSize: 56,
      color: "#fef08a",
      subText: spec.givesWeapon ? "GUN + $$$" : "TREASURE",
      subSize: 24,
      subColor: spec.givesWeapon ? "#7dd3fc" : "#fde047",
      bg: "rgba(15, 23, 42, 0.78)",
      border: spec.givesWeapon ? "#38bdf8" : "#facc15",
      radius: 20
    });
    const hpSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: hpLabel.tex, transparent: true }));
    hpSprite.scale.set(1.85, 0.92, 1);
    hpSprite.position.set(0, 1.95, 0);
    group.add(hpSprite);

    group.userData = {
      hpLabel,
      givesWeapon: Boolean(spec.givesWeapon),
      bounce: 0
    };
    return group;
  }

  /* --------------------------------------------------------------------------
     7. TIRE TOWER / WEAPON CRATE STACK
     -------------------------------------------------------------------------- */
  function createTireTowerMesh(spec) {
    initSharedGeometries();
    const group = new THREE.Group();

    const tireMat = getMat(0x1e293b, { roughness: 0.85 });
    const hubMat = getMat(0x475569, { roughness: 0.5, metalness: 0.3 });
    const tiers = spec.tiers || 2;

    for (let i = 0; i < tiers; i++) {
      const tire = new THREE.Mesh(Geo.tire, tireMat);
      tire.position.y = 0.26 + i * 0.46;
      const hub = new THREE.Mesh(Geo.tireHub, hubMat);
      hub.position.y = 0.26 + i * 0.46;
      group.add(tire, hub);
    }

    const crateY = 0.45 + tiers * 0.46 + 0.45;
    const isWeapon = spec.rewardType === "weapon";
    const crateMat = getMat(isWeapon ? 0x38bdf8 : 0xfacc15, {
      emissive: isWeapon ? 0x0284c7 : 0xd97706,
      emissiveIntensity: 0.38,
      roughness: 0.35
    });
    const crate = new THREE.Mesh(Geo.crate, crateMat);
    crate.position.y = crateY;
    group.add(crate);

    const rewardText = isWeapon ? "GUN UP" : `+${spec.rewardValue}`;
    const topLabel = makeLabelCanvas(rewardText, {
      width: 256,
      height: 110,
      fontSize: isWeapon ? 52 : 76,
      color: isWeapon ? "#7dd3fc" : "#fef08a"
    });
    const topSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: topLabel.tex, transparent: true }));
    topSprite.scale.set(2.1, 0.9, 1);
    topSprite.position.set(0, crateY + 0.95, 0);
    group.add(topSprite);

    const hpLabel = makeLabelCanvas(String(Math.ceil(spec.hp)), {
      width: 192,
      height: 96,
      fontSize: 64,
      color: "#ffffff",
      bg: "rgba(15, 23, 42, 0.72)",
      border: "#ef4444",
      radius: 20
    });
    const hpSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: hpLabel.tex, transparent: true }));
    hpSprite.scale.set(1.45, 0.72, 1);
    hpSprite.position.set(0, 0.65, 0.85);
    group.add(hpSprite);

    group.userData = {
      crate,
      crateBaseY: crateY,
      hpLabel,
      bounce: 0
    };
    return group;
  }

  function updateHpLabel(labelObj, hp, customOpts) {
    const o = Object.assign(
      {
        fontSize: 64,
        color: "#ffffff",
        bg: "rgba(15, 23, 42, 0.72)",
        border: "#ef4444",
        radius: 20
      },
      customOpts || {}
    );
    drawLabelOnCanvas(labelObj.ctx, labelObj.canvas.width, labelObj.canvas.height, String(Math.max(0, Math.ceil(hp))), o);
    labelObj.tex.needsUpdate = true;
  }

  /* --------------------------------------------------------------------------
     8. EXPLOSIVE BARREL
     -------------------------------------------------------------------------- */
  function createBarrelMesh(hp) {
    initSharedGeometries();
    const group = new THREE.Group();

    const body = new THREE.Mesh(Geo.barrel, getMat(0xdc2626, { roughness: 0.45, metalness: 0.2 }));
    body.position.y = 0.65;
    const band1 = new THREE.Mesh(Geo.barrelBand, getMat(0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.25 }));
    band1.position.y = 0.36;
    const band2 = new THREE.Mesh(Geo.barrelBand, getMat(0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.25 }));
    band2.position.y = 0.94;
    group.add(body, band1, band2);

    const hpLabel = makeLabelCanvas(String(Math.ceil(hp)), {
      width: 192,
      height: 96,
      fontSize: 60,
      color: "#fef08a",
      bg: "rgba(127, 29, 29, 0.82)",
      border: "#facc15",
      radius: 20
    });
    const hpSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: hpLabel.tex, transparent: true }));
    hpSprite.scale.set(1.3, 0.65, 1);
    hpSprite.position.set(0, 1.65, 0);
    group.add(hpSprite);

    group.userData = { hpLabel, bounce: 0 };
    return group;
  }

  /* --------------------------------------------------------------------------
     9. BULLETS (Bright Dense White Tracer River), COINS & PARTICLES
     -------------------------------------------------------------------------- */
  function createBulletMesh(color, scale) {
    initSharedGeometries();
    const mat = getMat(color, { emissive: color, emissiveIntensity: 0.95, roughness: 0.1 });
    const mesh = new THREE.Mesh(Geo.bullet, mat);
    mesh.scale.set(scale, scale, scale * 3.1);
    return mesh;
  }

  function createParticleMesh(color) {
    initSharedGeometries();
    const mat = getMat(color, { emissive: color, emissiveIntensity: 0.45 });
    return new THREE.Mesh(Geo.particle, mat);
  }

  function createCoinMesh() {
    initSharedGeometries();
    const mat = getMat(0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.45, metalness: 0.5, roughness: 0.25 });
    return new THREE.Mesh(Geo.coin, mat);
  }

  /* --------------------------------------------------------------------------
     EXPORT GLOBAL NAMESPACE
     -------------------------------------------------------------------------- */
  global.GameModels = {
    createEnvironment,
    applyTheme,
    updateEnvironment,
    createSoldier,
    updateSoldierWeapon,
    applySkinToSoldier,
    animateSoldier,
    createEnemyMesh,
    flashEnemyHit,
    animateEnemy,
    createGateMesh,
    updateGateVisual,
    createChestMesh,
    createTireTowerMesh,
    createBarrelMesh,
    updateHpLabel,
    createBulletMesh,
    createParticleMesh,
    createCoinMesh
  };
})(window);
