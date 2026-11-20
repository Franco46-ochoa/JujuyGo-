// Reproducible review of the isolated prototype. No API or database writes.
const { chromium } = require("../../../frontend/node_modules/playwright-core");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const base = process.env.MAQUETAS_URL || "http://127.0.0.1:55810";
const out = path.join(__dirname, "evidence");
const routes = ["home","explorar","zonas","mapas","imperdibles","dormir","travesia"];
const chrome = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const auditPath = path.join(process.env.USERPROFILE || "", ".agents/skills/kero-audit/scripts/checks.js");
const auditScript = fs.existsSync(auditPath) ? fs.readFileSync(auditPath,"utf8") : null;
const report = { base, capturedAt: new Date().toISOString(), screens: [], flows: [], errors: [], auditAvailable: !!auditScript };

async function main() {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: chrome, headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("response", response => {
    if (response.url().startsWith(base) && response.status() >= 400) report.errors.push(`${response.status()} ${response.url()}`);
  });
  const go = async (route) => {
    await page.goto(`${base}/#${route}`);
    await page.locator("h1").waitFor();
    await page.evaluate(() => document.fonts.ready);
  };
  const capture = async (route, width) => {
    await page.setViewportSize({ width, height: width < 700 ? 844 : 1000 });
    await go(route);
    // Decode every content image, including lazy images below the viewport.
    await page.evaluate(async () => {
      for (const img of document.images) if (!img.closest(".leaflet-pane")) img.loading = "eager";
      await Promise.all([...document.images].filter(img => !img.closest(".leaflet-pane")).map(img => img.decode().catch(() => {})));
    });
    await page.locator("#map .leaflet-tile-loaded").first().waitFor({ timeout: 12000 }).catch(() => {});
    const info = await page.evaluate(() => ({
      title: document.title, headings: [...document.querySelectorAll("main h1,.home-hero h1")].map(e => e.textContent),
      overflow: document.documentElement.scrollWidth > innerWidth,
      badImages: [...document.images].filter(img => !img.closest(".leaflet-pane") && (!img.complete || !img.naturalWidth)).map(i => i.src),
      smallText: [...document.querySelectorAll("main p,main button,main label")].filter(e => parseFloat(getComputedStyle(e).fontSize) < 14).length,
    }));
    if (width !== 320) {
      await page.screenshot({ path: path.join(out,`${route}-${width}.png`), fullPage: true });
      if (auditScript) info.audit = await page.evaluate(auditScript);
    }
    report.screens.push({ route, width, ...info });
    assert(!info.overflow, `${route} overflows at ${width}`);
    assert.equal(info.badImages.length,0,`${route}: broken images`);
    assert.equal(info.smallText,0,`${route}: text under 14px`);
  };
  try {
    for (const width of [1440,390,320]) for (const route of routes) await capture(route,width);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await go("explorar");
    await page.locator("#search-places").fill("Purmámarca");
    assert.match(await page.locator(".result-count").innerText(),/^1 lugar/);
    await page.locator("#filter-zone").selectOption("yungas");
    assert.match(await page.locator("#explore-results").innerText(),/No encontramos/);
    await page.locator("[data-clear]").first().click();
    assert.match(await page.locator(".result-count").innerText(),/^17 lugares/);
    report.flows.push("Explorar: tildes, intersección, vacío y limpiar");

    await page.locator('[data-detail="cerro-siete-colores"]').click();
    await page.locator("#detail").waitFor({ state: "visible" });
    assert.match(await page.locator("#dialog-content").innerText(),/Cómo llegar/);
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(() => document.activeElement.dataset.detail),"cerro-siete-colores");
    report.flows.push("Ficha: datos completos, Escape y foco restaurado");

    await go("zonas");
    await page.locator('a.zone-band[href="#zonas?zona=puna"]').click();
    await page.waitForFunction(() => document.querySelectorAll("#region-detail .place-card").length === 4);
    await page.getByRole("link",{name:"Ver región en mapa"}).click();
    await page.locator(".map-list").waitFor();
    assert.equal(await page.locator(".map-row").count(),4);
    await page.locator('[data-map-place="salinas-grandes"]').click();
    assert.match(await page.locator("#map-selection").innerText(),/Salinas Grandes/);
    await page.locator("#show-places").uncheck();
    assert.equal(await page.locator(".map-pin").count(),0);
    await page.locator("#show-places").check();
    assert.equal(await page.locator(".map-pin").count(),4);
    report.flows.push("Zonas → mapa, selección y capa de lugares");

    await go("dormir");
    assert.equal(await page.locator(".hotel-row").count(),6);
    assert.equal(await page.locator(".hotel-row button:disabled").count(),6);
    await page.locator("#sleep-town").selectOption("Tilcara");
    assert.equal(await page.locator(".hotel-row").count(),3);
    await page.locator("#sleep-zone").selectOption("puna");
    assert.match(await page.locator("#sleep-results").innerText(),/No hay alojamientos/);
    report.flows.push("Dormir: seis registros, contacto ausente, filtros y vacío");

    await go("imperdibles");
    await page.locator('[data-add="salinas-grandes"]').click();
    await go("travesia");
    assert.equal(await page.locator(".trip-event").count(),3);
    await page.locator('[data-move="2"][data-direction="-1"]').click();
    assert.match(await page.locator(".trip-event h3").nth(1).innerText(),/Salinas/);
    await page.locator('[data-remove="1"]').click();
    assert.equal(await page.locator(".trip-event").count(),2);
    await page.locator("[data-undo]").click();
    assert.equal(await page.locator(".trip-event").count(),3);
    await page.locator('[data-day="1"]').click();
    assert.equal(await page.locator(".trip-event").count(),1);
    await page.locator("[data-check-plan]").click();
    assert.match(await page.locator("#plan-feedback").innerText(),/Conexiones pendientes/);
    await page.locator('[name="end"]').fill("2026-12-04");
    await page.locator("[data-save-plan]").click();
    assert.equal(await page.evaluate(() => localStorage.getItem("jujuygo-maqueta-v1")),null);
    await page.locator('[name="end"]').fill("2026-12-06");
    await page.locator("[data-save-plan]").click();
    assert.match(await page.locator("#plan-feedback").innerText(),/guardado/);
    await page.reload();
    await page.locator(".trip-event").first().waitFor();
    assert.equal(await page.locator(".trip-event").count(),3);
    report.flows.push("Imperdibles → travesía: agregar, ordenar, quitar/deshacer, día, fechas, guardado y reload");

    for (const route of routes) {
      await go(route);
      for (const state of ["loading","empty","error"]) {
        await page.locator("#review-state").selectOption(state);
        assert.equal(await page.locator(".state-panel").count(),1);
        if (state === "error") {
          await page.locator("[data-retry]").click();
          assert.equal(await page.locator("#review-state").inputValue(),"normal");
        }
      }
    }
    report.flows.push("21 estados de datos y siete reintentos");
    await page.setViewportSize({ width: 390, height: 844 });
    await go("home");
    await page.locator(".menu-toggle").click();
    assert.equal(await page.locator(".menu-toggle").getAttribute("aria-expanded"),"true");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".menu-toggle").getAttribute("aria-expanded"),"false");
    assert.equal(await page.evaluate(() => document.activeElement.className),"menu-toggle");
    await page.locator("#show-spec").click();
    await page.locator("#detail").waitFor({ state: "visible" });
    assert.match(await page.locator("#dialog-content").innerText(),/049/);
    await page.keyboard.press("Escape");
    await page.locator("#show-plan").click();
    await page.locator("#detail").waitFor({ state: "visible" });
    await page.locator('#detail [data-doc="pruebas.md"]').click();
    await page.waitForFunction(() => document.querySelector("#dialog-content").innerText.includes("Aplicación"));
    assert.match(await page.locator("#dialog-content").innerText(),/Aplicación/);
    report.flows.push("Menú móvil, Escape, SPEC y plan de pruebas");
    assert.equal(report.errors.length,0,report.errors.join("\n"));
    report.passed = true;
  } catch (error) {
    report.passed = false;
    report.failure = error.stack;
    await page.screenshot({ path: path.join(out,"failure.png"),fullPage:true });
    process.exitCode = 1;
  } finally {
    fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(report,null,2));
    console.log(JSON.stringify({ passed: report.passed, screens:report.screens.length, flows:report.flows, errors:report.errors, failure:report.failure },null,2));
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
