import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { key } from "../fixtures";

test("application routes keep readable layouts across desktop and phone", async ({
  page,
}) => {
  test.setTimeout(120000);
  const routes = [
    "/observatory",
    "/markets",
    "/dex",
    "/investigations",
    "/event-replay",
    "/flows",
    "/tokens",
    "/research",
    "/studio",
    "/reports",
    "/guide",
    "/updates",
    "/workspace",
    "/settings",
    "/integrity",
    "/methodology",
    "/status",
    "/help",
  ];
  for (const width of [320, 390, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), route).toBe(200);
      await expect(page.locator("main h1").first()).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 2,
        ),
        `${route} at ${width}px`,
      ).toBe(true);
    }
  }
});

test("sidebar sections and icon rail remain usable without crowding", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/markets");
  const sidebar = page.locator(".shell > aside");
  await expect(sidebar.getByRole("link", { name: "Markets" })).toBeVisible();
  await sidebar.getByRole("button", { name: "Reference" }).click();
  await expect(
    sidebar.getByRole("link", { name: "Methodology" }),
  ).toBeVisible();
  await sidebar.getByRole("button", { name: "Workspace" }).click();
  await expect(sidebar.getByRole("link", { name: "Markets" })).toBeHidden();
  await sidebar.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(sidebar.getByRole("link", { name: "Markets" })).toBeVisible();
  await expect(
    sidebar.getByRole("link", { name: "Methodology" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 2,
    ),
  ).toBe(true);
  await sidebar.getByRole("button", { name: "Expand sidebar" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(
    page.getByRole("dialog").getByRole("link", { name: "Markets" }),
  ).toBeHidden();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Workspace" })
    .click();
  await expect(
    page.getByRole("dialog").getByRole("link", { name: "Markets" }),
  ).toBeVisible();
});

test("Observatory summary keeps separate readable metrics at desktop and phone widths", async ({
  page,
}) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/observatory");
    const links = page.locator(".sample-strip a");
    await expect(links).toHaveCount(5);
    await expect(page.getByText(/of \d+ pools · within 1h of/)).toBeVisible();
    const boxes = await links.evaluateAll((nodes) =>
      nodes.map((node) => {
        const r = node.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      }),
    );
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++)
        expect(
          boxes[i].left < boxes[j].right &&
            boxes[i].right > boxes[j].left &&
            boxes[i].top < boxes[j].bottom &&
            boxes[i].bottom > boxes[j].top,
        ).toBe(false);
    if (width === 390) {
      expect(boxes[2].left).toBeLessThanOrEqual(boxes[0].left + 1);
      expect(boxes[2].right).toBeGreaterThanOrEqual(boxes[1].right - 1);
    }
  }
});

test("system status explains monitored market coverage on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/status");
  await expect(
    page.getByText("Pools with seven-day price candles"),
  ).toBeVisible();
  await expect(
    page.getByText("Base mints with a reported holder count"),
  ).toBeVisible();
  await expect(
    page.getByText("Event receipt pairs awaiting scheduling"),
  ).toBeVisible();
  await expect(
    page.getByText(/they include events without a stored successful receipt/i),
  ).toBeVisible();
  await expect(
    page.getByText("Missing coverage is not a zero market value."),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 2,
    ),
  ).toBe(true);
});

test("public reader builds a source-linked working study without signing in", async ({
  page,
}) => {
  await page.goto("/studio");
  await page.getByLabel("Research question").selectOption("activity");
  await page.getByRole("button", { name: "Analyze stored evidence" }).click();
  await expect(page).toHaveURL(/question=activity/);
  await expect(
    page.getByText("Working analysis · current stored cohort"),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Source coverage" }),
  ).toBeVisible();
  await expect(page.locator('a[href^="/pools/"]').first()).toBeVisible();
  await expect(
    page.getByText(
      /not a reviewed publication or a permanent historical snapshot/,
    ),
  ).toBeVisible();
  await page.getByLabel("Research question").selectOption("fragmentation");
  await page.getByRole("button", { name: "Analyze stored evidence" }).click();
  await expect(page).toHaveURL(/question=fragmentation/);
  await expect(
    page.getByRole("columnheader", { name: "Base mint" }),
  ).toBeVisible();
});

test("compact Research Studio keeps its question and header controls readable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/studio");
  const question = page.getByLabel("Research question");
  await expect(question).toBeVisible();
  expect((await question.boundingBox())!.width).toBeGreaterThan(230);
  expect((await page.locator(".topbar b").boundingBox())!.height).toBeLessThan(
    22,
  );
  await page.getByRole("button", { name: "Search workspace" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("public Studio discloses insufficient resilience and lifecycle coverage", async ({
  page,
}) => {
  await page.goto("/studio");
  await page.getByLabel("Research question").selectOption("resilience");
  await page.getByRole("button", { name: "Analyze stored evidence" }).click();
  await expect(
    page.getByRole("heading", { name: "Post-withdrawal resilience" }),
  ).toBeVisible();
  await expect(
    page.getByText(/no protocol ranking is inferred/i),
  ).toBeVisible();
  await expect(
    page.getByText(/Only one protocol has retained events/),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Why a comparison may be unavailable" }),
  ).toBeVisible();
  await expect(
    page.getByText("All matching inputs", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Research question").selectOption("lifecycle");
  await page.getByLabel("Canonical Solana mint").fill(key(11));
  await page.getByRole("button", { name: "Analyze stored evidence" }).click();
  await expect(page).toHaveURL(/question=lifecycle/);
  await expect(
    page.getByRole("heading", { name: "Analysis coverage unavailable" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open the token profile" }),
  ).toHaveAttribute("href", "/tokens/" + key(11));
});

test("desktop navigation fits a tall viewport and keeps compact views accessible", async ({
  page,
}) => {
  await page.goto("/markets?page=2");
  for (const height of [900, 768]) {
    await page.setViewportSize({ width: 1440, height });
    const fit = await page.locator(".shell > aside").evaluate((aside) => {
      const last = aside.querySelector('.nav-link[href="/help"]')!;
      return {
        fits:
          aside.querySelector("nav")!.scrollHeight <=
          aside.querySelector("nav")!.clientHeight,
        labels: [...aside.querySelectorAll(".nav-link span")].every(
          (label) => label.getBoundingClientRect().height < 22,
        ),
        last: last.getBoundingClientRect().bottom,
      };
    });
    expect(fit.labels).toBe(true);
    if (height === 900) expect(fit.fits).toBe(true);
    else await expect(page.locator('aside a[href="/help"]')).toBeAttached();
    await expect(
      page
        .locator(".shell > aside")
        .getByRole("button", { name: "Collapse sidebar" }),
    ).toBeInViewport();
  }
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(page.locator(".shell")).toHaveClass(/collapsed/);
  await page.reload();
  await expect(page.locator(".shell")).toHaveClass(/collapsed/);
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await expect(page.locator(".shell")).not.toHaveClass(/collapsed/);
  const position = page.locator(".pagination > .muted");
  const previous = page.getByRole("link", { name: "← Previous page" });
  expect(
    (await previous.boundingBox())!.x + (await previous.boundingBox())!.width,
  ).toBeLessThan((await position.boundingBox())!.x);
});

test("phone navigation reaches core and reference destinations", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/markets");
  await page.getByRole("button", { name: "Open navigation" }).click();
  const menu = page.locator(".menu-dialog");
  await expect(
    menu.getByRole("link", { name: "Research Studio" }),
  ).toBeVisible();
  await expect(
    menu.getByRole("link", { name: "Help and support" }),
  ).toBeHidden();
  await menu.getByRole("button", { name: "Reference" }).click();
  const help = menu.getByRole("link", { name: "Help and support" });
  await help.scrollIntoViewIfNeeded();
  await expect(help).toBeInViewport();
  await help.click();
  await expect(page).toHaveURL(/\/help$/);
});

test("mobile market cards show real pool evidence without overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/markets");
  await expect(page.locator(".market-result-table")).toBeHidden();
  const cards = page.locator(".market-result-card");
  await expect(cards).toHaveCount(5);
  await expect(
    page.getByRole("status").filter({ hasText: "Showing 5 of 5" }),
  ).toBeVisible();
  await expect(cards.first().getByText("Reserve USD")).toBeVisible();
  await expect(cards.first().getByText("24h volume")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBe(0);
});

test("phone DEX cards keep protocol reserve and activity visible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dex");
  await expect(page.locator(".protocol-table")).toBeHidden();
  const cards = page.locator(".protocol-card");
  expect(await cards.count()).toBeGreaterThan(0);
  await expect(cards.first().getByText("Reported reserve")).toBeVisible();
  await expect(cards.first().getByText("Sample share")).toBeVisible();
  await expect(cards.first().getByText("Volume · 24h")).toBeVisible();
  await expect(cards.first().getByText(/Reserve coverage/)).toBeVisible();
  const protocol = cards.first().getByRole("link");
  const href = await protocol.getAttribute("href");
  await protocol.click();
  await expect(page).toHaveURL(new RegExp("/markets\\?dex="));
  expect(href).toContain("/markets?dex=");
});

test("token lifecycle distinguishes provider additions and removals with evidence", async ({
  page,
}) => {
  await page.goto("/tokens/" + key(11));
  const price = page.getByRole("heading", {
    name: "Cross-DEX observed price marks",
  });
  const reserve = page.getByRole("heading", {
    name: "Observed pool reserve distribution",
  });
  expect((await price.boundingBox())!.y).toBeLessThan(
    (await reserve.boundingBox())!.y,
  );
  await expect(page.getByText("Observed liquidity addition")).toBeVisible();
  await expect(
    page.getByText("Observed liquidity removal").first(),
  ).toBeVisible();
  await expect(page.getByText(/not the mint creation time/)).toBeVisible();
  await expect(
    page.locator('a[href^="https://explorer.solana.com/tx/"]').first(),
  ).toBeVisible();
});

test("token directory searches mint identities and explains an exhausted page", async ({
  page,
}) => {
  await page.goto("/tokens");
  await expect(page.locator('a[href^="/tokens/"]').first()).toBeVisible();
  await page.getByLabel("Mint address or symbol").fill("no-matching-symbol");
  await page.getByRole("button", { name: "Find token" }).click();
  await expect(
    page.getByRole("heading", { name: "No matching mint" }),
  ).toBeVisible();
  await page.goto("/tokens?page=999");
  await expect(
    page.getByRole("heading", { name: "No mints on this page" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Return to the previous page" }),
  ).toHaveAttribute("href", "/tokens?page=998");
});

test("mobile mint directory shows pool and DEX coverage in visible rows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tokens");
  await expect(page.locator(".token-directory-table")).toBeHidden();
  const cards = page.locator(".token-directory-card");
  await expect(cards.first()).toBeVisible();
  await expect(cards.first()).toContainText(/\d+ pools? · \d+ DEX(?:es)?/);
  await expect(cards.first().getByRole("link")).toHaveAttribute(
    "href",
    /^\/tokens\//,
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBe(0);
});

test("market filters reveal results promptly and retain advanced deep-link state", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/markets");
  const advanced = page.locator(".market-more-filters");
  await expect(advanced).not.toHaveAttribute("open");
  const firstCard = page.locator(".market-result-card").first();
  await expect(firstCard).toBeVisible();
  expect((await firstCard.boundingBox())!.y).toBeLessThan(844);
  await advanced.locator("summary").click();
  await expect(advanced).toHaveAttribute("open");
  await page.getByLabel("Minimum reserve USD").fill("1000");
  await page.getByLabel("Coverage").selectOption("yes");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/reserve=1000/);
  await expect(page).toHaveURL(/active=yes/);
  await expect(advanced).toHaveAttribute("open");
  await expect(page.getByLabel("Minimum reserve USD")).toHaveValue("1000");
  await page.getByRole("link", { name: "Reset" }).click();
  await expect(advanced).not.toHaveAttribute("open");
});

test("event replay selector filters real cases and clears its scope", async ({
  page,
}) => {
  await page.goto("/event-replay");
  await expect(
    page.getByRole("heading", { name: "Event replay" }),
  ).toBeVisible();
  await expect(page.locator("a.instrument").first()).toHaveAttribute(
    "href",
    /^\/investigations\//,
  );
  await page.getByLabel("Pool or mint").fill("no-matching-symbol");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/event-replay\?q=no-matching-symbol/);
  await expect(page.getByText("No matching investigations")).toBeVisible();
  await page.getByRole("link", { name: "Clear" }).click();
  await expect(page.locator("a.instrument").first()).toBeVisible();
});

test("out-of-range market pages explain the missing page and offer a way back", async ({
  page,
}) => {
  await page.goto("/markets?page=999");
  await expect(
    page.getByRole("heading", { name: "No markets on this page" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Return to the previous page" }),
  ).toHaveAttribute("href", "/markets?page=998");
});
test("discover, filter, scrub historical evidence and inspect a versioned report", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/observatory");
  await expect(
    page.getByRole("heading", { name: "Market Observatory" }),
  ).toBeVisible();
  await expect(
    page.getByText("setup required", { exact: false }).first(),
  ).toBeVisible();
  await page.getByRole("link", { name: "7 days" }).click();
  await expect(page).toHaveURL(/period=7d/);
  await page.getByLabel("Event USD values").selectOption("reported");
  await page.getByRole("button", { name: "Apply scope" }).click();
  const scale = page.getByRole("combobox", { name: "Scale", exact: true });
  await scale.selectOption("log");
  await expect(scale).toHaveValue("log");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page
      .locator(".chart-legend")
      .first()
      .evaluate((legend) => {
        const edge = legend.closest(".panel")!.getBoundingClientRect().right;
        return [...legend.children].every(
          (child) => child.getBoundingClientRect().right <= edge - 8,
        );
      }),
  ).toBe(true);
  await page.getByRole("link", { name: "View all" }).click();
  await page.getByLabel("Pool or mint").fill("no-matching-symbol");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("No matching investigations")).toBeVisible();
  await page.getByRole("link", { name: "Clear", exact: true }).click();
  await page.locator(".feed-card-head a").first().click();
  const crossChart = page.locator(".cross-chart-scroll");
  await expect(crossChart).toBeVisible();
  expect(
    await crossChart.evaluate((el) => el.scrollWidth > el.clientWidth),
  ).toBe(true);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 2,
    ),
  ).toBe(true);
  const slider = page.getByRole("slider");
  await expect(slider).toBeVisible();
  const before = await slider.inputValue();
  await page.getByRole("button", { name: "Next observation" }).click();
  expect(Number(await slider.inputValue())).toBeGreaterThanOrEqual(+before);
  await page.getByRole("button", { name: "Restart replay" }).click();
  expect(await slider.inputValue()).toBe(await slider.getAttribute("min"));
  await expect(
    page.getByText(/Observations through the replay playhead/),
  ).toContainText("UTC");
  await page.getByText(/Measured pool responses through playhead/).click();
  await expect(
    page.getByText(
      /Shared timing or token exposure does not establish causation/,
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "RPC", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Solana Explorer" }),
  ).toHaveAttribute("href", /^https:\/\/explorer.solana.com\/tx\//);
  await page
    .getByRole("combobox", { name: "Comparison", exact: true })
    .selectOption("reserve");
  await expect(page).toHaveURL(/compare=reserve/);
  await page.getByText(/Select pools \(/).click();
  const poolCheckbox = page
    .locator(".registry-list input[type=checkbox]")
    .first();
  await poolCheckbox.click();
  await expect(poolCheckbox).not.toBeChecked();
  await expect(page).toHaveURL(/peers=/);
  await page.reload();
  await expect(
    page.getByRole("combobox", { name: "Comparison", exact: true }),
  ).toHaveValue("reserve");
  await page.getByText(/Select pools \(/).click();
  await expect(
    page.locator(".registry-list input[type=checkbox]").first(),
  ).not.toBeChecked();
  await page.getByRole("link", { name: "30m", exact: true }).click();
  await expect(page).toHaveURL(/window=30m/);
  await expect(
    page.getByRole("combobox", { name: "Comparison", exact: true }),
  ).toHaveValue("reserve");
  await page.goto("/reports");
  await page.getByRole("link", { name: "Open report" }).click();
  await expect(
    page.getByRole("heading", { name: "Executive summary" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 360, height: 900 });
  const reportTable = page.locator(".table-scroll").first();
  await reportTable.focus();
  await expect(reportTable).toBeFocused();
  const tableScan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(tableScan.violations).toEqual([]);
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.getByRole("link", { name: "Exact revision permalink" }).click();
  await expect(page).toHaveURL(/\/1$/);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy revision link" }).click();
  await expect(page.getByText("Copied", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    page.url(),
  );
  await page.getByRole("link", { name: "Inspect the frozen study" }).click();
  await expect(
    page.getByRole("heading", { name: "Retained observations" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("operator can review and publish a correction and revoke the session", async ({
  page,
  request,
}) => {
  const denied = await request.post("/api/v1/admin/jobs", {
    headers: {
      origin: "http://127.0.0.1:3289",
      "x-aftershock-action": "operator",
    },
    data: { kind: "snapshot" },
  });
  expect(denied.status()).toBe(401);
  expect((await request.post("/api/internal/tick")).status()).toBe(401);
  await page.goto("/admin");
  await page.getByLabel("Operator password").fill("synthetic-e2e-operator");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Operator console" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Queue snapshot" }).click();
  await expect(page.getByRole("status")).toContainText(/Queued|queued/);
  await page
    .getByRole("button", { name: "Create review draft" })
    .first()
    .click();
  await page
    .getByLabel("Editorial introduction")
    .fill("Synthetic correction approved by test operator.");
  await page.getByRole("button", { name: "Save introduction" }).click();
  await expect(page.getByRole("status")).toContainText("saved");
  await page.getByRole("link", { name: "Review exact report layout" }).click();
  await expect(
    page.getByText("Synthetic correction approved by test operator."),
  ).toBeVisible();
  await page.goto("/admin");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Publish revision" }).click();
  await expect(
    page.getByRole("link", { name: "Open published revision" }),
  ).toHaveAttribute("href", /\/2$/);
  const csrf = await page.request.post("/api/v1/admin/jobs", {
    data: { kind: "snapshot" },
  });
  expect(csrf.status()).toBe(403);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByLabel("Operator password")).toBeVisible();
});
test("keyboard search, responsive layouts, accessibility and API input checks", async ({
  page,
  request,
}) => {
  for (const width of [320, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/observatory");
    await expect(
      page.getByRole("heading", { name: "Market Observatory" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const scan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      scan.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
  }
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByLabel("Token, pool address or report title")
    .fill("Synthetic");
  await page.getByRole("button", { name: "Search records" }).click();
  await expect(
    page.getByRole("heading", { name: "Pool directory" }),
  ).toBeVisible();
  await page.locator("td .data-link").first().click();
  await expect(
    page.getByRole("heading", { name: "Identity and coverage" }),
  ).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 720, height: 500 });
  await page.evaluate(() => {
    document.body.style.zoom = "200%";
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  for (const ref of [
    "/api/v1/events?limit=51",
    "/api/v1/pools/invalid",
    "/api/v1/events?from=invalid",
  ])
    expect((await request.get(ref)).status()).toBe(400);
  expect((await request.get("/api/health/ready")).status()).toBe(503);
});

test("pool coverage and flow controls fit the mobile viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/flows");
  await expect(
    page.getByRole("heading", { name: "Observed activity by protocol" }),
  ).toBeVisible();
  await expect(page.locator(".flow-ledger-cards")).toBeVisible();
  await expect(page.locator(".flow-ledger-table")).toBeHidden();
  const initialCards = await page.locator(".flow-ledger-cards article").count();
  if (await page.getByRole("button", { name: "Show 12 more events" }).count()) {
    await page.getByRole("button", { name: "Show 12 more events" }).click();
    expect(
      await page.locator(".flow-ledger-cards article").count(),
    ).toBeGreaterThan(initialCards);
  }
  const metric = page.getByRole("combobox", {
    name: "Protocol flow comparison metric",
  });
  const firstValue = page
    .locator(".protocol-flow-line")
    .first()
    .locator("strong");
  const countValue = await firstValue.textContent();
  await metric.selectOption("usd");
  await expect(metric).toHaveValue("usd");
  await expect(page.locator(".protocol-flow-row").first()).toBeVisible();
  await expect(firstValue).not.toHaveText(countValue || "");
  await metric.selectOption("count");
  await expect(firstValue).toHaveText(countValue || "");
  await page.getByLabel("Event type").selectOption("remove");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page).toHaveURL(/kind=remove/);
  await expect(page.locator(".protocol-flow-line").first()).toContainText(
    "Withdrawals",
  );
  const withinViewport = () =>
    document.documentElement.scrollWidth <= innerWidth;
  expect(await page.evaluate(withinViewport)).toBe(true);
  await page.goto("/markets");
  await page.locator('.market-result-card a[href^="/pools/"]').first().click();
  await expect(
    page.getByRole("heading", { name: "Analytical capabilities" }),
  ).toBeVisible();
  await expect(
    page.getByText("Migration evidence", { exact: false }).first(),
  ).toBeVisible();
  await expect(page.locator(".capability-list")).not.toContainText(
    "Awaiting ingestion",
  );
  expect(await page.evaluate(withinViewport)).toBe(true);
});

test("new readers can follow the guide and reach real support routes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/guide");
  await expect(
    page.getByRole("heading", { name: "Start investigating" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open the ALM case" }),
  ).toHaveAttribute("href", /\/investigations\//);
  await page.getByRole("link", { name: "Get help with coverage" }).click();
  await expect(page).toHaveURL(/\/help$/);
  await expect(
    page.getByRole("link", { name: "Check live collection status" }),
  ).toHaveAttribute("href", "/status");
  await expect(
    page.getByRole("link", { name: "Open a public GitHub issue" }),
  ).toHaveAttribute(
    "href",
    "https://github.com/zoefunds/Aftershock/issues/new",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("research studio edition links wrap and open on phones", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio");
  await expect(
    page.getByRole("heading", { name: "Research Studio" }),
  ).toBeVisible();
  const defects = await page.evaluate(() => {
    const edge = document.querySelector("main")!.getBoundingClientRect().right;
    return [...document.querySelectorAll(".studio-editions a")]
      .filter((link) => link.getBoundingClientRect().right > edge - 8)
      .map((link) => link.textContent?.slice(0, 40));
  });
  expect(defects).toEqual([]);
  const editions = page.locator(".studio-editions a[href^='/reports/market/']");
  if (await editions.count()) {
    await editions.first().click();
    await expect(page).toHaveURL(/\/reports\/market\//);
  } else {
    await page.getByRole("link", { name: "Read revision" }).first().click();
    await expect(page).toHaveURL(/\/reports\//);
  }
});

test("public updates filter real investigations and reviewed research", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/updates");
  await expect(
    page.getByRole("heading", { name: "Research updates" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Recent investigations" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Reviewed publications" }),
  ).toBeVisible();
  const clipped = await page.evaluate(() => {
    const defects: string[] = [];
    for (const panel of document.querySelectorAll("section.panel")) {
      const edge = panel.getBoundingClientRect().right;
      for (const item of panel.querySelectorAll(
        ".evidence-row a,.update-controls",
      )) {
        if (item.getBoundingClientRect().right > edge - 8)
          defects.push(item.textContent?.trim().slice(0, 50) || "control");
      }
    }
    return defects;
  });
  expect(clipped).toEqual([]);
  const recent = page.locator("section.panel").filter({
    has: page.getByRole("heading", { name: "Recent investigations" }),
  });
  await recent.getByRole("button", { name: "Mark shown as read" }).click();
  await expect(recent.getByRole("status")).toContainText("0 unread");
  await recent.getByLabel("Unread only").check();
  await expect(
    recent.getByText("All shown updates have been read on this device."),
  ).toBeVisible();
  await page.reload();
  await expect(
    page
      .locator("section.panel")
      .filter({
        has: page.getByRole("heading", { name: "Recent investigations" }),
      })
      .getByRole("status"),
  ).toContainText("0 unread");
  await page.getByRole("link", { name: "Publications", exact: true }).click();
  await expect(page).toHaveURL(/view=research/);
  await expect(
    page.getByRole("heading", { name: "Recent investigations" }),
  ).toHaveCount(0);
  await page
    .getByLabel("Update type")
    .getByRole("link", { name: "Investigations", exact: true })
    .click();
  await expect(page).toHaveURL(/view=events/);
  await expect(
    page.getByRole("heading", { name: "Reviewed publications" }),
  ).toHaveCount(0);
});

test("mobile Observatory keeps investigation evidence visible without a wide table", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/observatory");
  const ledger = page.locator("section.panel").filter({
    has: page.getByRole("heading", { name: "Recent investigations" }),
  });
  await expect(ledger.locator(".feed-table")).toBeHidden();
  const card = ledger.locator(".feed-card").first();
  await expect(card).toBeVisible();
  await expect(card.getByText("Withdrawal")).toBeVisible();
  await expect(card.getByText("30m return")).toBeVisible();
  await expect(card.getByRole("link", { name: "Investigate" })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  expect(overflow).toBe(0);
});

test("reader can save and remove a real investigation on this device", async ({
  page,
}) => {
  await page.goto("/investigations");
  await page.locator("a.instrument").first().click();
  await page.getByRole("button", { name: "Save to reading list" }).click();
  await expect(
    page.getByRole("button", { name: "Saved · remove" }),
  ).toBeVisible();
  await page.goto("/workspace");
  await expect(
    page.getByRole("heading", { name: "Saved research" }),
  ).toBeVisible();
  await expect(
    page.locator(".evidence-row a[href^='/investigations/']"),
  ).toHaveCount(1);
  await page.reload();
  await expect(
    page.locator(".evidence-row a[href^='/investigations/']"),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(
    page.getByText("No saved research in this browser"),
  ).toBeVisible();
});

test("reader settings persist locally and reduce interface motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/settings");
  await expect(
    page.getByRole("heading", { name: "Reader settings" }),
  ).toBeVisible();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.getByRole("textbox", { name: "Reader label" }).fill("R");
  await page.getByRole("button", { name: "Save settings" }).click();
  expect(
    await page
      .getByRole("textbox", { name: "Reader label" })
      .evaluate((input) => (input as HTMLInputElement).validity.tooShort),
  ).toBe(true);
  await page
    .getByRole("textbox", { name: "Reader label" })
    .fill("Research desk");
  await page.getByRole("combobox", { name: "Motion" }).selectOption("reduced");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByRole("status").first()).toHaveText(
    "Saved in this browser.",
  );
  await expect(page.locator("html")).toHaveAttribute(
    "data-reader-motion",
    "reduced",
  );
  await page.goto("/workspace");
  await expect(page.getByText("Reader: Research desk.")).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute(
    "data-reader-motion",
    "reduced",
  );
  await page.goto("/settings");
  await page.getByRole("button", { name: "Clear device data…" }).click();
  await expect(
    page.getByRole("group", { name: "Confirm local data removal" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(
    page.getByRole("group", { name: "Confirm local data removal" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Clear device data…" }).click();
  await page.getByRole("button", { name: "Remove local data" }).click();
  await expect(page.getByRole("status").last()).toHaveText(
    "Local reader data removed from this browser.",
  );
  await expect(page.locator("html")).toHaveAttribute(
    "data-reader-motion",
    "system",
  );
  await page.goto("/workspace");
  await expect(page.getByText("Reader label not set.")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("public introduction reflows and leads to the dashboard and research", async ({
  page,
}) => {
  const renderingErrors: string[] = [];
  page.on("pageerror", (error) => renderingErrors.push(error.message));
  for (const [width, zoom] of [
    [320, 1],
    [390, 1],
    [768, 1],
    [1440, 1],
    [1440, 2],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Find the evidence.",
    );
    await page.evaluate(async (value) => {
      document.documentElement.style.zoom = String(value);
      await document.fonts.ready;
    }, zoom);
    const defects = await page.evaluate(() => {
      const issues: string[] = [];
      if (
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1
      )
        issues.push("document overflow");
      for (const group of document.querySelectorAll(
        ".lp-nav-inner,.lp-nav nav,.lp-hero,.lp-actions,.lp-coverage,.lp-coverage dl,.lp-work-grid,.lp-report,.lp-footer,.lp-chart-times",
      )) {
        const boxes = Array.from(group.children)
          .map((el) => el.getBoundingClientRect())
          .filter((box) => box.width > 0);
        for (let i = 0; i < boxes.length; i++)
          for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i],
              b = boxes[j];
            if (
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
            )
              issues.push(group.className);
          }
      }
      return issues;
    });
    expect(defects).toEqual([]);
  }
  await page.evaluate(() => (document.documentElement.style.zoom = "1"));
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations.map((v) => v.id),
  ).toEqual([]);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page
    .locator("main")
    .getByRole("link", { name: "Open dashboard" })
    .click();
  await expect(page).toHaveURL(/\/observatory$/);
  await expect(
    page.getByRole("heading", { name: "Market Observatory" }),
  ).toBeVisible();
  await page.goto("/?period=7d&dex=pumpswap");
  await expect(page).toHaveURL(/\/observatory\?period=7d&dex=pumpswap/);
  await page.goto("/");
  await page.getByRole("link", { name: "Read the full study" }).click();
  await expect(
    page.getByRole("heading", { name: "Executive summary" }),
  ).toBeVisible();
  expect(renderingErrors).toEqual([]);
});

test("integrity filters distinguish screened values from independent valuation", async ({
  page,
}) => {
  await page.goto("/integrity");
  await page.getByLabel("Validation status").selectOption("Validated");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(
    page.getByRole("heading", { name: "No matching observations" }),
  ).toBeVisible();
  await page.goto("/observatory");
  await expect(page.getByLabel("Event USD values")).toHaveValue("screened");
  await page.getByLabel("Event USD values").selectOption("validated");
  await page.getByRole("button", { name: "Apply scope" }).click();
  await expect(
    page.getByText("Validated withdrawals", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("No eligible liquidity history")).toBeVisible();
});
