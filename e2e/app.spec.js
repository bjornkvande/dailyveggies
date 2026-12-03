import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("./");
});

test("should show a grid of nine everyday items", async ({ page }) => {
  await expect(page.locator("#grid .tile")).toHaveCount(9);
  await expect(page.locator("#grid .tile").first()).toContainText("Apple");
  await expect(page.locator("#today .count")).toHaveText("0 / 5 today");
});

test("should tick items as eaten, keep them after a reload and untick them", async ({ page }) => {
  // tick apple and carrot in the corners of their tiles
  const apple = page.getByRole("button", { name: "Eaten: Apple" });
  await apple.click();
  await page.getByRole("button", { name: "Eaten: Carrot" }).click();
  await expect(apple).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#today .count")).toHaveText("2 / 5 today");
  // they move from the list to the eaten section below it
  await expect(page.locator("#grid .tile")).toHaveCount(7);
  await expect(page.locator("#eaten .tile")).toHaveText(["Apple", "Carrot"]);

  // still ticked after a reload
  await page.reload();
  await expect(apple).toHaveAttribute("aria-pressed", "true");

  // ticking again unticks
  await apple.click();
  await expect(apple).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#today .count")).toHaveText("1 / 5 today");
  await expect(page.locator("#grid .tile").first()).toContainText("Apple");
  await expect(page.locator("#eaten .tile")).toHaveText(["Carrot"]);
});

test("should grow a tile into a card with the details further down", async ({ page }) => {
  await page.getByRole("button", { name: "Show Banana" }).click();
  const card = page.locator("#zoom .card");
  await expect(card.locator(".name")).toHaveText("Banana");
  await expect(card.locator(".rich")).toContainText("Rich in");

  // the details are below the first view, and come into view on scrolling
  await expect(card.locator(".card-details")).not.toBeInViewport();
  await page.getByRole("button", { name: /Details/ }).click();
  await expect(card.locator(".card-details")).toBeInViewport();
  await expect(card.locator(".card-details")).toContainText("Vitamin C");
  await expect(card.locator(".card-details")).toContainText("one banana");

  // tick it from the card, then close it
  await card.getByRole("button", { name: "Eaten: Banana" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("#zoom")).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Eaten: Banana" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("should remove and add items on the grid, and remember it", async ({ page }) => {
  // a long press on a tile starts editing
  const banana = await page.getByRole("button", { name: "Show Banana" }).boundingBox();
  await page.mouse.move(banana.x + banana.width / 2, banana.y + banana.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  await expect(page.locator(".board.editing")).toBeVisible();
  await expect(page.locator("#zoom")).not.toBeVisible();

  await page.getByRole("button", { name: "Remove Red bell pepper from the grid" }).click();
  await expect(page.locator("#grid .tile[data-id]")).toHaveCount(8);

  // add cloudberries by their Norwegian name
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("searchbox", { name: "Add to my grid" }).fill("molter");
  await page.getByRole("button", { name: "Cloudberries: add to my grid" }).click();
  // added, it stays in the list with a minus to take it off again
  await expect(
    page.getByRole("button", { name: "Cloudberries: remove from my grid" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.locator("#grid .tile[data-id]").last()).toContainText("Cloudberries");

  await page.reload();
  await expect(page.locator("#grid .tile[data-id]")).toHaveCount(9);
  await expect(page.locator("#grid")).not.toContainText("Red bell pepper");
});

test("should find any item, star it and tick it as eaten, in the list or on its card", async ({
  page,
}) => {
  // the nine on the grid come first, as favourites
  await page.getByRole("button", { name: "Find an item" }).click();
  await expect(page.locator("#finder h3")).toHaveText(["Favourites", "All items"]);
  await expect(page.locator("#finder .results").first().locator("li")).toHaveCount(9);

  // tick blueberries with the plus at the end of their row in the list
  await page.getByRole("searchbox", { name: "Find an item" }).fill("blueb");
  const blueberries = page.locator("#finder").getByRole("button", { name: "Eaten: Blueberries" });
  await blueberries.click();
  await expect(blueberries).toHaveAttribute("aria-pressed", "true");

  // star cloudberries, which puts them on the grid
  await page.getByRole("searchbox", { name: "Find an item" }).fill("molter");
  const cloudberries = page.getByRole("button", { name: "Favourite: Cloudberries" });
  await expect(cloudberries).toHaveAttribute("aria-pressed", "false");
  await cloudberries.click();
  await expect(cloudberries).toHaveAttribute("aria-pressed", "true");

  // tick kale on its card
  await page.getByRole("searchbox", { name: "Find an item" }).fill("kale");
  await page.getByRole("button", { name: /Kale/ }).first().click();
  await page.locator("#zoom").getByRole("button", { name: "Eaten: Kale" }).click();
  await page.getByRole("button", { name: "Close" }).click();

  // eaten, though not on the grid: shown with the others eaten
  await expect(page.locator("#eaten .tile")).toHaveText(["Blueberries", "Kale"]);
  await expect(page.locator("#today .count")).toHaveText("2 / 5 today");
  await expect(page.locator("#grid .tile").last()).toContainText("Cloudberries");
});

test("should show the week, what to eat more of and a sortable table", async ({ page }) => {
  await page.getByRole("button", { name: "Eaten: Apple" }).click();
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page.getByRole("heading", { name: "This week" })).toBeVisible();
  await expect(page.locator(".more")).toHaveCount(3);

  // sort by vitamin C, highest first, and open the top one as a card
  await page.getByRole("button", { name: /Vitamin C/ }).click();
  await expect(page.locator("tbody tr").first()).toContainText("Rose hips");
  await page.locator("tbody tr").first().click();
  await expect(page.locator("#zoom .name")).toHaveText("Rose hips");
});

test("should change the goal when the profile changes", async ({ page }) => {
  await page.getByRole("button", { name: "Profile" }).click();
  const sheet = page.getByRole("dialog", { name: "Profile" });
  await expect(sheet.locator("#targets")).toContainText("5 a day");
  // a big energy need gives one more a day
  await sheet.getByLabel("Weight, kg").fill("130");
  await sheet.getByLabel("Weight, kg").blur();
  await expect(sheet.locator("#targets")).toContainText("6 a day");
  await sheet.getByLabel("Names of items").selectOption("nb");
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("#today .count")).toHaveText("0 / 6 today");
  await expect(page.locator("#grid .tile").first()).toContainText("Eple");
});
