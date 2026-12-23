// 寝過ごしシミュレータ 全組み合わせ不変条件検証スクリプト
// 実行方法: node verify.js
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = __dirname;
const INDEX_HTML = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const DATA_JS = fs.readFileSync(path.join(ROOT, "js", "data.js"), "utf8");
const APP_JS = fs.readFileSync(path.join(ROOT, "js", "app.js"), "utf8");

function createStyleProxy(owner) {
  const target = Object.create(null);
  return new Proxy(target, {
    set(obj, prop, val) {
      owner._rawStyles[prop] = val;
      obj[prop] = val === undefined ? "undefined" : String(val);
      return true;
    },
    get(obj, prop) {
      return prop in obj ? obj[prop] : "";
    },
  });
}

class MockElement {
  constructor(tagName, elementsById, namespaceURI) {
    this.tagName = String(tagName).toUpperCase();
    this.namespaceURI = namespaceURI || "http://www.w3.org/1999/xhtml";
    this._elementsById = elementsById;
    this._id = "";
    this._text = "";
    this._rawText = "";
    this._className = "";
    this._rawClassName = "";
    this._value = "";
    this._rawValue = "";
    this._src = "";
    this._rawSrc = "";
    this.type = "";
    this.attributes = Object.create(null);
    this._rawAttributes = Object.create(null);
    this._rawStyles = Object.create(null);
    this.style = createStyleProxy(this);
    this.children = [];
    this.parentNode = null;
    this._listeners = Object.create(null);
  }

  get id() {
    return this._id;
  }
  set id(v) {
    const str = v === undefined ? "undefined" : String(v);
    this._id = str;
    this.attributes.id = str;
    this._rawAttributes.id = v;
    if (str) {
      this._elementsById[str] = this;
    }
  }

  get textContent() {
    return this._text;
  }
  set textContent(v) {
    this._rawText = v;
    this._text = v === undefined ? "undefined" : v === null ? "null" : String(v);
    this.children = [];
  }

  get className() {
    return this._className;
  }
  set className(v) {
    this._rawClassName = v;
    this._className = v === undefined ? "undefined" : String(v);
    this.attributes.class = this._className;
    this._rawAttributes.class = v;
  }

  get value() {
    return this._value;
  }
  set value(v) {
    this._rawValue = v;
    this._value = v === undefined ? "undefined" : String(v);
  }

  get src() {
    return this._src;
  }
  set src(v) {
    this._rawSrc = v;
    this._src = v === undefined ? "undefined" : String(v);
    this.attributes.src = this._src;
    this._rawAttributes.src = v;
  }

  get innerHTML() {
    return this._text;
  }
  set innerHTML(v) {
    if (v === "") {
      this.children = [];
      this._text = "";
      this._rawText = "";
    } else {
      this._rawText = v;
      this._text = String(v);
      this.children = [];
    }
  }

  setAttribute(name, val) {
    this._rawAttributes[name] = val;
    const str = val === undefined ? "undefined" : String(val);
    this.attributes[name] = str;
    if (name === "id") this.id = str;
    if (name === "class") this._className = str;
    if (name === "value") this._value = str;
    if (name === "src") this._src = str;
  }

  getAttribute(name) {
    return Object.prototype.hasOwnProperty.call(this.attributes, name)
      ? this.attributes[name]
      : null;
  }

  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  addEventListener(type, fn) {
    if (!this._listeners[type]) {
      this._listeners[type] = [];
    }
    this._listeners[type].push(fn);
  }

  dispatchEvent(type) {
    const list = this._listeners[type] || [];
    for (const fn of list) {
      fn.call(this, { type, target: this });
    }
  }

  click() {
    this.dispatchEvent("click");
  }
}

function createAppContext() {
  const elementsById = Object.create(null);

  const tagRegex = /<([a-zA-Z0-9]+)\b([^>]*)\bid="([^"]+)"([^>]*)>/g;
  let match;
  while ((match = tagRegex.exec(INDEX_HTML)) !== null) {
    const [, tagName, beforeAttrs, id, afterAttrs] = match;
    const elem = new MockElement(tagName, elementsById);
    elem.id = id;
    const allAttrs = `${beforeAttrs} ${afterAttrs}`;
    const attrRegex = /([a-zA-Z0-9_:-]+)="([^"]*)"/g;
    let am;
    while ((am = attrRegex.exec(allAttrs)) !== null) {
      elem.setAttribute(am[1], am[2]);
    }
    const afterTagIdx = match.index + match[0].length;
    const closePattern = new RegExp(`^([^<]*)</${tagName}>`, "i");
    const closeMatch = closePattern.exec(INDEX_HTML.slice(afterTagIdx));
    if (closeMatch && closeMatch[1].length > 0) {
      elem.textContent = closeMatch[1];
    }
  }

  let lastOpenedUrl = null;
  const document = {
    getElementById(id) {
      return Object.prototype.hasOwnProperty.call(elementsById, id)
        ? elementsById[id]
        : null;
    },
    createElement(tag) {
      return new MockElement(tag, elementsById, "http://www.w3.org/1999/xhtml");
    },
    createElementNS(ns, tag) {
      return new MockElement(tag, elementsById, ns);
    },
  };

  const sandbox = {
    document,
    window: {
      open(url) {
        lastOpenedUrl = url;
      },
    },
    Math: Object.create(Math),
    Number,
    String,
    Array,
    Object,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    encodeURIComponent,
    decodeURIComponent,
  };
  sandbox.window.document = document;

  const context = vm.createContext(sandbox);
  vm.runInContext(DATA_JS, context, { filename: "js/data.js" });
  vm.runInContext(APP_JS, context, { filename: "js/app.js" });

  return {
    context,
    document,
    elementsById,
    getLastOpenedUrl() {
      return lastOpenedUrl;
    },
    resetLastOpenedUrl() {
      lastOpenedUrl = null;
    },
  };
}

function parseSliderSteps(elem) {
  const min = Number(elem.getAttribute("min"));
  const max = Number(elem.getAttribute("max"));
  const step = Number(elem.getAttribute("step"));
  const values = [];
  for (let v = min; v <= max; v += step) {
    values.push(v);
  }
  return values;
}

function hasBadValue(raw, str) {
  if (raw === undefined || raw === null) return true;
  if (typeof raw === "number" && !Number.isFinite(raw)) return true;
  if (typeof str !== "string") return true;
  return /undefined|NaN|\bnull\b/.test(str);
}

function inspectElementTree(elem, label, issues) {
  if (hasBadValue(elem._rawText, elem._text)) {
    issues.push(`${label}.textContent に不正値: ${JSON.stringify(elem._text)}`);
  }
  if (elem._className && hasBadValue(elem._rawClassName, elem._className)) {
    issues.push(`${label}.className に不正値: ${JSON.stringify(elem._className)}`);
  }
  for (const [attr, val] of Object.entries(elem.attributes)) {
    if (hasBadValue(elem._rawAttributes[attr], val)) {
      issues.push(`${label}[@${attr}] に不正値: ${JSON.stringify(val)}`);
    }
  }
  for (const [prop, rawVal] of Object.entries(elem._rawStyles)) {
    const val = elem.style[prop];
    if (hasBadValue(rawVal, val)) {
      issues.push(`${label}.style.${prop} に不正値: ${JSON.stringify(val)}`);
    }
  }
  elem.children.forEach((child, idx) => {
    inspectElementTree(child, `${label}>${child.tagName}[${idx}]`, issues);
  });
}

function verifyAll() {
  const app = createAppContext();
  const { context: ctx, document } = app;

  const sleepValues = parseSliderSteps(document.getElementById("sleep-slider"));
  const timeValues = parseSliderSteps(document.getElementById("time-slider"));

  const TEXT_OUTPUT_IDS = [
    "sleep-val",
    "time-val",
    "result-from",
    "result-arrow",
    "result-station",
    "result-route",
    "result-comment",
    "result-return",
    "result-first",
    "way-walk-main",
    "way-walk-sub",
    "way-first-main",
    "way-first-sub",
    "way-taxi-main",
    "way-taxi-sub",
    "way-cafe-main",
    "way-cafe-sub",
  ];

  const stationNameById = Object.create(null);
  for (const st of ctx.STATIONS) {
    stationNameById[st.id] = st.name;
  }

  const radialRoutes = [];
  for (const st of ctx.STATIONS) {
    if (ctx.ROUTES[st.id]) {
      ctx.ROUTES[st.id].forEach((route, routeIdx) => {
        radialRoutes.push({
          stationId: st.id,
          stationName: st.name,
          routeIdx,
          lineName: route.line,
          route,
        });
      });
    }
  }
  const hubStations = ctx.STATIONS.filter((st) => Boolean(ctx.ROUTES[st.id]));

  // =========================================================================
  // 不変条件1: 全路線 × 寝過ごし度5段階 × 時刻スライダーの全刻みで、
  //            例外・undefined・NaNが表示や計算結果に出ない
  // =========================================================================
  const inv1Failures = [];
  let inv1Checked = 0;

  function checkCurrentStateForBadOutput(caseLabel) {
    const issues = [];

    for (const id of TEXT_OUTPUT_IDS) {
      const elem = document.getElementById(id);
      if (!elem) {
        issues.push(`#${id} が存在しません`);
        continue;
      }
      if (elem.textContent.length === 0) {
        issues.push(`#${id}.textContent が空です`);
      } else if (hasBadValue(elem._rawText, elem.textContent)) {
        issues.push(`#${id}.textContent に不正値: ${JSON.stringify(elem.textContent)}`);
      }
    }

    const retElem = document.getElementById("result-return");
    if (retElem.className !== "ok" && retElem.className !== "ng") {
      issues.push(`#result-return.className が不正: ${JSON.stringify(retElem.className)}`);
    }

    const imgElem = document.getElementById("ojisan-img");
    if (!imgElem.src || hasBadValue(imgElem._rawSrc, imgElem.src)) {
      issues.push(`#ojisan-img.src に不正値: ${JSON.stringify(imgElem.src)}`);
    }

    const sleepValElem = document.getElementById("sleep-val");
    if (hasBadValue(sleepValElem._rawStyles.color ?? "", sleepValElem.style.color)) {
      issues.push(`#sleep-val.style.color に不正値: ${JSON.stringify(sleepValElem.style.color)}`);
    }

    inspectElementTree(document.getElementById("map"), "#map", issues);
    inspectElementTree(document.getElementById("z-layer"), "#z-layer", issues);

    // 計算結果の数値検証
    const sleep = parseInt(document.getElementById("sleep-slider").value, 10);
    const timeMin = parseInt(document.getElementById("time-slider").value, 10);
    const level = ctx.levelOf(sleep);
    let dest;
    if (ctx.loopMode) {
      const desired = [1, 1, 2, 2, 3][level];
      const lc = ctx.loopCount;
      const wake = timeMin + desired * 60;
      const ride =
        wake <= 210
          ? desired * 60
          : Math.max(lc * 60, Math.min(desired * 60, 250 - timeMin));
      dest = { dist: wake > 210 ? 5 : 0, ride, first: "4:30" };
      if (!Number.isFinite(lc)) {
        issues.push(`loopCount が非有限数: ${lc}`);
      }
    } else {
      dest = ctx.ROUTES[ctx.selectedId][ctx.selectedRoute].dests[level];
    }

    if (!dest || typeof dest !== "object") {
      issues.push(`dest が未定義です`);
    } else {
      const rideMin = dest.ride || Math.round((dest.dist / 40) * 60);
      const arriveMin = timeMin + rideMin;
      const firstMin = ctx.parseTime(dest.first);
      const waitMin = Math.max(0, firstMin - arriveMin);
      const taxiFare = dest.dist === 0 ? 0 : Math.ceil((500 + 400 * dest.dist) / 100) * 100;
      const taxiMin = Math.round(dest.dist * 2);
      const walkMin = Math.round((dest.dist / 4.5) * 60);
      const cafeHours = Math.max(1, Math.ceil(waitMin / 60));
      const cafeFare = cafeHours <= 3 ? 1500 : 1500 + (cafeHours - 3) * 300;
      const calcEntries = {
        dist: dest.dist,
        rideMin,
        arriveMin,
        firstMin,
        waitMin,
        taxiFare,
        taxiMin,
        walkMin,
        cafeHours,
        cafeFare,
      };
      if (!ctx.loopMode && ctx.LAST_RETURN[dest.name]) {
        calcEntries.lastReturnMin = ctx.parseTime(ctx.LAST_RETURN[dest.name]);
      }
      for (const [k, v] of Object.entries(calcEntries)) {
        if (typeof v !== "number" || !Number.isFinite(v)) {
          issues.push(`計算結果 ${k} が不正値: ${String(v)}`);
        }
      }
    }

    // commentIdx 全8パターン (0..7) でも表示に undefined / NaN が出ないことを確認
    const savedDestName = ctx.lastDestName;
    const savedCommentIdx = ctx.commentIdx;
    for (let cIdx = 0; cIdx < 8; cIdx++) {
      ctx.lastDestName = document.getElementById("result-station").textContent;
      ctx.commentIdx = cIdx;
      ctx.update();
      const cElem = document.getElementById("result-comment");
      if (!cElem.textContent || hasBadValue(cElem._rawText, cElem.textContent)) {
        issues.push(`commentIdx=${cIdx} で #result-comment に不正値: ${JSON.stringify(cElem.textContent)}`);
      }
    }
    ctx.lastDestName = savedDestName;
    ctx.commentIdx = savedCommentIdx;
    ctx.update();

    // X共有テキスト・URLにも undefined / NaN が出ないことを確認
    app.resetLastOpenedUrl();
    document.getElementById("share-btn").click();
    const shareUrl = app.getLastOpenedUrl();
    let decodedShare = "";
    try {
      decodedShare = shareUrl ? decodeURIComponent(shareUrl) : "";
    } catch (err) {
      issues.push(`共有URLデコード例外: ${err.message}`);
    }
    if (!shareUrl || /undefined|NaN/.test(shareUrl) || /undefined|NaN/.test(decodedShare)) {
      issues.push(`共有URLに不正値: ${JSON.stringify(decodedShare || shareUrl)}`);
    }

    if (issues.length > 0) {
      inv1Failures.push(`${caseLabel}: ${issues.join("; ")}`);
    }
  }

  if (sleepValues.length !== 5) {
    inv1Failures.push(`寝過ごし度スライダーの刻み数が5段階ではありません (${sleepValues.length})`);
  }

  function getRouteHitLines() {
    const svg = document.getElementById("map").children[0];
    return svg.children.filter(
      (ch) => ch.tagName === "LINE" && ch.getAttribute("stroke-width") === "26"
    );
  }

  function getYamanoteHitLines() {
    const svg = document.getElementById("map").children[0];
    return svg.children.filter(
      (ch) => ch.tagName === "LINE" && ch.getAttribute("stroke-width") === "18"
    );
  }

  function getStationButton(stationName) {
    return document
      .getElementById("map")
      .children.find(
        (ch) => ch.tagName === "BUTTON" && ch.getAttribute("aria-label") === stationName
      );
  }

  // 通常路線 (11路線 × 5段階 × 13刻み = 715通り)
  radialRoutes.forEach((r, globalRouteIdx) => {
    for (const sleep of sleepValues) {
      for (const timeMin of timeValues) {
        inv1Checked++;
        const label = `${r.stationName}→${r.lineName} / sleep=${sleep} / time=${ctx.fmtTime(timeMin)}(${timeMin})`;
        try {
          ctx.lastDestName = "";
          document.getElementById("sleep-slider").value = sleep;
          document.getElementById("time-slider").value = timeMin;
          getRouteHitLines()[globalRouteIdx].click();
          document.getElementById("sleep-slider").dispatchEvent("input");
          document.getElementById("time-slider").dispatchEvent("input");
          checkCurrentStateForBadOutput(label);
        } catch (err) {
          inv1Failures.push(`${label}: 例外発生 (${err && err.stack ? err.message : String(err)})`);
        }
      }
    }
  });

  // 山手線周回 (6出発駅 × 5段階 × 13刻み = 390通り)
  for (const st of hubStations) {
    for (const sleep of sleepValues) {
      for (const timeMin of timeValues) {
        inv1Checked++;
        const label = `${st.name}→山手線周回 / sleep=${sleep} / time=${ctx.fmtTime(timeMin)}(${timeMin})`;
        try {
          ctx.loopMode = true;
          getStationButton(st.name).click();
          getYamanoteHitLines()[0].click();
          ctx.lastDestName = "";
          document.getElementById("sleep-slider").value = sleep;
          document.getElementById("time-slider").value = timeMin;
          document.getElementById("sleep-slider").dispatchEvent("input");
          document.getElementById("time-slider").dispatchEvent("input");
          checkCurrentStateForBadOutput(label);
        } catch (err) {
          inv1Failures.push(`${label}: 例外発生 (${err && err.stack ? err.message : String(err)})`);
        }
      }
    }
  }

  // =========================================================================
  // 不変条件2: 寝過ごし度が深くなるほど、目覚める駅までの距離が単調に増える（逆転しない）
  // =========================================================================
  const inv2Failures = [];
  let inv2Checked = 0;

  for (const r of radialRoutes) {
    for (const timeMin of timeValues) {
      const observedDists = [];
      for (const sleep of sleepValues) {
        ctx.selectedId = r.stationId;
        ctx.selectedRoute = r.routeIdx;
        ctx.loopMode = false;
        document.getElementById("sleep-slider").value = sleep;
        document.getElementById("time-slider").value = timeMin;
        ctx.update();

        const dataDist = r.route.dests[ctx.levelOf(sleep)].dist;
        const taxiSub = document.getElementById("way-taxi-sub").textContent;
        const distMatch = /距離 約(\d+(?:\.\d+)?)km/.exec(taxiSub);
        const uiDist = distMatch ? Number(distMatch[1]) : NaN;
        observedDists.push({
          sleep,
          station: document.getElementById("result-station").textContent,
          dataDist,
          uiDist,
        });
      }

      for (let i = 0; i < observedDists.length - 1; i++) {
        inv2Checked++;
        const prev = observedDists[i];
        const next = observedDists[i + 1];
        if (prev.dataDist !== prev.uiDist || next.dataDist !== next.uiDist) {
          inv2Failures.push(
            `${r.stationName}→${r.lineName} (time=${ctx.fmtTime(timeMin)}): データ距離と表示距離が不一致`
          );
        } else if (!(prev.dataDist < next.dataDist)) {
          inv2Failures.push(
            `${r.stationName}→${r.lineName} (time=${ctx.fmtTime(timeMin)}): ` +
              `sleep ${prev.sleep}(${prev.station}:${prev.dataDist}km) → ` +
              `sleep ${next.sleep}(${next.station}:${next.dataDist}km) で単調増加していません`
          );
        }
      }
    }
  }

  // =========================================================================
  // 不変条件3: 全ての行き先駅に場所別コメントが存在する（欠落がない）
  // =========================================================================
  const inv3Failures = [];
  const destAppearances = new Map();
  let totalDestSlots = 0;
  let missingDestSlots = 0;

  for (const r of radialRoutes) {
    r.route.dests.forEach((d, levelIdx) => {
      totalDestSlots++;
      const effectiveLine = d.line || r.lineName;
      const where = `${r.stationName}→${effectiveLine}[${ctx.SLEEP_LABELS[levelIdx]}]`;
      if (!destAppearances.has(d.name)) {
        destAppearances.set(d.name, []);
      }
      destAppearances.get(d.name).push(where);
    });
  }

  let inv3Checked = 0;
  for (const [destName, appearances] of destAppearances.entries()) {
    inv3Checked++;
    const hasKey = Object.prototype.hasOwnProperty.call(ctx.DESPAIR_BY_PLACE, destName);
    const list = hasKey ? ctx.DESPAIR_BY_PLACE[destName] : null;
    const validList =
      Array.isArray(list) &&
      list.length > 0 &&
      list.every((c) => typeof c === "string" && c.trim().length > 0 && !/undefined|NaN/.test(c));

    if (!validList) {
      missingDestSlots += appearances.length;
      const reason = !hasKey
        ? "DESPAIR_BY_PLACE に未定義"
        : "DESPAIR_BY_PLACE のコメント配列が空または不正";
      inv3Failures.push(`${destName} (${reason}) — 出現路線: ${appearances.join(", ")}`);
    }
  }

  // =========================================================================
  // 不変条件4: 山手線周回は1〜3周の範囲に収まり、寝過ごし度・時刻に対して結末が逆転しない
  // =========================================================================
  const inv4Failures = [];
  let inv4Checked = 0;

  // 路線図上の山手線クリック領域（東京―品川間以外の5区間）から周回モードに入れることの確認
  ctx.selectedId = "shinjuku";
  ctx.selectedRoute = 0;
  ctx.loopMode = false;
  ctx.buildMap();
  const svgElem = document.getElementById("map").children[0];
  const clickableLines = svgElem.children.filter(
    (ch) => ch.tagName === "LINE" && Array.isArray(ch._listeners.click) && ch._listeners.click.length > 0
  );
  // NETのクリック可能区間は stroke-width="18"（路線矢印は stroke-width="26"）
  const yamanoteHitLines = clickableLines.filter((ch) => ch.getAttribute("stroke-width") === "18");
  for (let idx = 0; idx < yamanoteHitLines.length; idx++) {
    inv4Checked++;
    ctx.loopMode = false;
    yamanoteHitLines[idx].click();
    if (!ctx.loopMode) {
      inv4Failures.push(`山手線クリック領域[${idx}] をクリックしても loopMode=true になりません`);
    }
  }

  function classifyLoopOutcome(stName) {
    const destStation = document.getElementById("result-station").textContent;
    const comment = document.getElementById("result-comment").textContent;
    const retText = document.getElementById("result-return").textContent;
    const retClass = document.getElementById("result-return").className;
    const firstSub = document.getElementById("way-first-sub").textContent;
    const taxiSub = document.getElementById("way-taxi-sub").textContent;
    const dist = taxiSub.startsWith("距離0km")
      ? 0
      : Number((/距離 約(\d+(?:\.\d+)?)km/.exec(taxiSub) || [])[1]);

    // 結末ランク:
    // 0: 元の駅・まだ帰れます (ok)
    // 1: 大崎・終電は、もうありません (ng)
    // 2: 大崎・接続は、もうありません (ng)
    let severity = -1;
    if (
      destStation === stName &&
      retClass === "ok" &&
      retText === "まだ帰れます" &&
      comment.includes("元の駅です。まだ帰れます。") &&
      firstSub === "ここが元の駅です" &&
      dist === 0
    ) {
      severity = 0;
    } else if (
      destStation === "大崎" &&
      retClass === "ng" &&
      retText === "終電は、もうありません" &&
      comment.includes("大崎で駅員に起こされました。") &&
      dist === 5
    ) {
      severity = 1;
    } else if (
      destStation === "大崎" &&
      retClass === "ng" &&
      retText === "接続は、もうありません" &&
      comment.includes("大崎") &&
      dist === 5
    ) {
      severity = 2;
    }

    const lapMatch = /^山手線を(\d+)周して、/.exec(comment);
    const commentLap = lapMatch ? Number(lapMatch[1]) : NaN;

    return {
      loopCount: ctx.loopCount,
      commentLap,
      destStation,
      retText,
      retClass,
      dist,
      severity,
    };
  }

  for (const st of hubStations) {
    // grid[sleepIdx][timeIdx]
    const grid = [];
    for (let sIdx = 0; sIdx < sleepValues.length; sIdx++) {
      const sleep = sleepValues[sIdx];
      const row = [];
      for (let tIdx = 0; tIdx < timeValues.length; tIdx++) {
        const timeMin = timeValues[tIdx];
        inv4Checked++;
        ctx.selectedId = st.id;
        ctx.selectedRoute = 0;
        ctx.loopMode = true;
        document.getElementById("sleep-slider").value = sleep;
        document.getElementById("time-slider").value = timeMin;
        ctx.update();

        const out = classifyLoopOutcome(st.name);
        row.push(out);

        if (
          !Number.isInteger(out.loopCount) ||
          out.loopCount < 1 ||
          out.loopCount > 3 ||
          out.commentLap !== out.loopCount
        ) {
          inv4Failures.push(
            `${st.name}→山手線 (sleep=${sleep}, time=${ctx.fmtTime(timeMin)}): ` +
              `周回数が1〜3周の範囲外または表示不一致 (loopCount=${out.loopCount}, commentLap=${out.commentLap})`
          );
        }
        if (out.severity < 0) {
          inv4Failures.push(
            `${st.name}→山手線 (sleep=${sleep}, time=${ctx.fmtTime(timeMin)}): ` +
              `結末表示が不整合 (駅=${out.destStation}, 判定=${out.retText}[${out.retClass}], dist=${out.dist})`
          );
        }
      }
      grid.push(row);
    }

    // 寝過ごし度が深くなる方向 (sleep: 0 -> 4) で結末・距離・周回数が逆転しない
    for (let tIdx = 0; tIdx < timeValues.length; tIdx++) {
      const timeMin = timeValues[tIdx];
      for (let sIdx = 0; sIdx < sleepValues.length - 1; sIdx++) {
        inv4Checked++;
        const a = grid[sIdx][tIdx];
        const b = grid[sIdx + 1][tIdx];
        if (a.severity > b.severity || a.dist > b.dist || a.loopCount > b.loopCount) {
          inv4Failures.push(
            `${st.name}→山手線 (time=${ctx.fmtTime(timeMin)}): ` +
              `sleep ${sleepValues[sIdx]}→${sleepValues[sIdx + 1]} で結末が逆転 ` +
              `(severity ${a.severity}→${b.severity}, loop ${a.loopCount}→${b.loopCount})`
          );
        }
      }
    }

    // 出発時刻が遅くなる方向 (time: 21:00 -> 1:00) で結末・距離が逆転しない
    for (let sIdx = 0; sIdx < sleepValues.length; sIdx++) {
      const sleep = sleepValues[sIdx];
      for (let tIdx = 0; tIdx < timeValues.length - 1; tIdx++) {
        inv4Checked++;
        const a = grid[sIdx][tIdx];
        const b = grid[sIdx][tIdx + 1];
        if (a.severity > b.severity || a.dist > b.dist) {
          inv4Failures.push(
            `${st.name}→山手線 (sleep=${sleep}): ` +
              `time ${ctx.fmtTime(timeValues[tIdx])}→${ctx.fmtTime(timeValues[tIdx + 1])} で結末が逆転 ` +
              `(${a.destStation}/${a.retText} → ${b.destStation}/${b.retText})`
          );
        }
      }
    }
  }

  // =========================================================================
  // 不変条件5: 「寝直す」では周回が発生しない
  // =========================================================================
  const inv5Failures = [];
  let inv5Checked = 0;
  const origRandom = ctx.Math.random;

  function checkWakeButtonTrial(trialLabel, initialLoopMode, randomSeqFn) {
    inv5Checked++;
    ctx.selectedId = "shinjuku";
    ctx.selectedRoute = 0;
    ctx.loopMode = initialLoopMode;
    ctx.buildMap();
    ctx.update();

    ctx.Math.random = randomSeqFn;
    try {
      document.getElementById("wake-btn").click();
    } finally {
      ctx.Math.random = origRandom;
    }

    const routeText = document.getElementById("result-route").textContent;
    const commentText = document.getElementById("result-comment").textContent;
    if (ctx.loopMode !== false || routeText === "（山手線）" || /^山手線を\d+周/.test(commentText)) {
      inv5Failures.push(
        `${trialLabel}: 周回が発生しました (loopMode=${ctx.loopMode}, route=${routeText}, comment=${commentText})`
      );
    }
  }

  // (a) 周回中状態(loopMode=true)から「寝直す」を押して全選択候補(11路線×5段階×13刻み=715通り)を網羅
  hubStations.forEach((st, stIdx) => {
    const routesForSt = ctx.ROUTES[st.id];
    routesForSt.forEach((rt, rtIdx) => {
      sleepValues.forEach((sleep, sIdx) => {
        timeValues.forEach((timeMin, tIdx) => {
          const seq = [
            (stIdx + 0.5) / hubStations.length,
            (rtIdx + 0.5) / routesForSt.length,
            (rtIdx + 0.5) / routesForSt.length,
            (sIdx + 0.5) / sleepValues.length,
            (tIdx + 0.5) / timeValues.length,
            0.5,
          ];
          let callIdx = 0;
          checkWakeButtonTrial(
            `全候補網羅(${st.name}→${rt.line}, sleep=${sleep}, time=${ctx.fmtTime(timeMin)})`,
            true,
            () => seq[Math.min(callIdx++, seq.length - 1)]
          );
        });
      });
    });
  });

  // (b) Math.random() 境界・一様スイープ (0.00〜0.99 × 非周回/周回の2初期状態 = 200通り)
  for (const initialLoop of [false, true]) {
    for (let k = 0; k < 100; k++) {
      const rVal = k / 100;
      checkWakeButtonTrial(
        `乱数境界スイープ(initialLoop=${initialLoop}, r=${rVal.toFixed(2)})`,
        initialLoop,
        () => rVal
      );
    }
  }

  // =========================================================================
  // 結果出力
  // =========================================================================
  const results = [
    {
      id: 1,
      title: "全路線 × 寝過ごし度5段階 × 時刻全刻みで例外・undefined・NaNが出ない",
      checked: inv1Checked,
      detail: `通常11路線×5段階×13刻み=715 + 山手線6駅×5段階×13刻み=390`,
      failures: inv1Failures,
    },
    {
      id: 2,
      title: "寝過ごし度が深くなるほど目覚める駅までの距離が単調に増える（逆転しない）",
      checked: inv2Checked,
      detail: `通常11路線×13刻み×隣接4区間`,
      failures: inv2Failures,
    },
    {
      id: 3,
      title: "全ての行き先駅に場所別コメントが存在する（欠落がない）",
      checked: inv3Checked,
      detail: `ユニーク行き先48駅（延べ${totalDestSlots}枠中${missingDestSlots}枠欠落）`,
      failures: inv3Failures,
    },
    {
      id: 4,
      title: "山手線周回は1〜3周の範囲に収まり、寝過ごし度・時刻に対して結末が逆転しない",
      checked: inv4Checked,
      detail: `地図クリック5区間 + 周回数・整合性390 + 寝過ごし度単調性312 + 時刻単調性360`,
      failures: inv4Failures,
    },
    {
      id: 5,
      title: "「寝直す」では周回が発生しない",
      checked: inv5Checked,
      detail: `全候補網羅715 + 乱数境界スイープ200`,
      failures: inv5Failures,
    },
  ];

  const totalChecked = results.reduce((acc, r) => acc + r.checked, 0);
  const totalFailures = results.reduce((acc, r) => acc + r.failures.length, 0);

  console.log("=== 寝過ごしシミュレータ 全組み合わせ不変条件検証 ===");
  for (const r of results) {
    const status = r.failures.length === 0 ? "PASS" : "FAIL";
    console.log(
      `[${status}] 不変条件${r.id}: ${r.title} ` +
        `(検証: ${r.checked}件 [${r.detail}] / 失敗: ${r.failures.length}件)`
    );
    for (const f of r.failures) {
      console.log(`  - ${f}`);
    }
  }
  console.log("-----------------------------------------------------");
  console.log(
    `組み合わせ総数: ${totalChecked}件 (状態空間: 通常路線715通り + 山手線周回390通り = 1105通り)`
  );
  console.log(`失敗件数: ${totalFailures}件`);

  process.exitCode = totalFailures > 0 ? 1 : 0;
}

verifyAll();
