# Playwright Locators: Beginner to Advanced

A practical guide to finding elements in Playwright with TypeScript. Each locator has the same four parts:

1. **What it is** and when to use it
2. **HTML DOM**: the page we are testing
3. **Locator**: the code for that HTML
4. **How Playwright handles it**: what happens behind the scenes

| File | Use it for |
| --- | --- |
| `README.md` | Learning each locator in detail |
| `playwright-locators.spec.ts` | Theory in comments, with tests you can run |
| `CHEATSHEET.md` | Quick lookup in tables |

Written for **Playwright 1.66**. Features that need a recent version are marked, for example *(v1.63+)*.

## Contents

- [Setup](#setup)
- [Which locator should I use?](#which-locator-should-i-use)
- **Core concepts:** [What is a locator?](#what-is-a-locator) · [Auto-waiting](#auto-waiting) · [Strictness](#strictness) · [Text matching](#text-matching)
- **Basic:** [getByRole](#1-getbyrole) · [getByLabel](#2-getbylabel) · [getByPlaceholder](#3-getbyplaceholder) · [getByText](#4-getbytext) · [getByAltText](#5-getbyalttext) · [getByTitle](#6-getbytitle) · [getByTestId](#7-getbytestid)
- **Intermediate:** [CSS](#8-css-locators) · [XPath](#9-xpath-locators) · [Chaining](#10-chaining) · [filter](#11-filter) · [first, last, nth](#12-first-last-and-nth) · [Lists](#13-lists) · [Tables](#14-tables)
- **Advanced:** [and](#15-and) · [or](#16-or) · [visible](#17-visible) · [within](#18-within) · [Shadow DOM](#19-shadow-dom) · [iframes](#20-iframes)
- **Expert:** [describe](#21-describe) · [normalize](#22-normalize) · [Aria snapshots and getByRef](#23-aria-snapshots-and-getbyref) · [Page Object Model](#24-page-object-model)
- [Debugging](#debugging) · [Common errors](#common-errors) · [Bad and good practice](#bad-and-good-practice) · [Deprecated and removed](#deprecated-and-removed)

---

## Setup

```bash
npm init playwright@latest
# copy playwright-locators.spec.ts into your tests folder, then:
npx playwright test playwright-locators.spec.ts        # run all
npx playwright test playwright-locators.spec.ts --ui   # run and watch
npx playwright test -g "PART 1"                        # run one part
```

## Which locator should I use?

Start at the top and stop at the first "yes".

| Question | Use |
| --- | --- |
| Is it a button, link, heading, checkbox, table or other element with a role? | `getByRole()` |
| Is it a form field with a label? | `getByLabel()` |
| Is it a form field with only a placeholder? | `getByPlaceholder()` |
| Is it plain text? | `getByText()` |
| Is it an image? | `getByAltText()` |
| Does it have a `title` attribute? | `getByTitle()` |
| Can you add an attribute to the HTML? | `getByTestId()` |
| None of these? | `locator('css')`, and XPath last |

**Does it match several elements?** Narrow it with an exact name, chaining or `filter()`. Use `nth()` only when position has real meaning.

---

# Core concepts

## What is a locator?

A locator is a **description of how to find an element**, not the element itself.

```typescript
const save = page.getByRole('button', { name: 'Save' }); // nothing happens yet, so no await
await save.click();                                      // the search happens here
```

- **Lazy:** Playwright searches only when you act or assert.
- **Always fresh:** it searches again on every use. If the framework re-renders the button, the locator finds the new one, so you don't get "stale element" errors.

## Auto-waiting

Before `click()`, Playwright waits for the locator to find an element (finding two is an [error](#strictness)), and then for that element to be:

| Check | Meaning |
| --- | --- |
| Visible | Has a size and is not `visibility: hidden` |
| Stable | Not moving or animating |
| Receives events | Not covered by another element |
| Enabled | Not disabled |

`fill()` waits for visible, enabled and editable. Assertions such as `await expect(locator).toBeVisible()` also retry, for 5 seconds by default. You don't need `waitForTimeout()`.

**These do not wait:** `count()`, `all()`, `allTextContents()`, `allInnerTexts()`, `isVisible()`, `isHidden()`.

## Strictness

If an action needs one element and the locator matches two, Playwright throws an error instead of guessing.

```html
<button>Delete</button>
<button>Delete all</button>
```

```ts
// 'Delete' is part of both names, so clicking this would throw "strict mode violation".
await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(2);

// Fixed: only the exact name matches.
await page.getByRole('button', { name: 'Delete', exact: true }).click();
```

## Text matching

These rules apply to every text-based `getBy...` locator except `getByTestId()`.

| You write | It matches |
| --- | --- |
| `'hello'` | Any text containing "hello", ignoring case |
| `'Hello', { exact: true }` | The whole text, with the same case |
| `/^hello/i` | Whatever the regular expression says |

Spaces at the start and end are trimmed, even with `exact: true`.

---

# Basic locators

## 1. getByRole

**What it is:** finds an element by its ARIA **role** (what it is) and **accessible name** (what it is called). This is the same information a screen reader uses. It should be your first choice.

**HTML DOM**

```html
<h1>Sign up</h1>
<label><input type="checkbox"> Subscribe</label>
<a href="#terms">Terms</a>
<button aria-label="Close dialog">X</button>
<button>Submit</button>
```

**Locator**

```ts
await expect(page.getByRole('heading', { name: 'Sign up', level: 1 })).toBeVisible();
await page.getByRole('checkbox', { name: 'Subscribe' }).check();
await page.getByRole('link', { name: 'Terms' }).click();
await page.getByRole('button', { name: 'Close dialog' }).click();
await page.getByRole('button', { name: 'Submit' }).click();
```

**How Playwright handles it**

1. Works out the role of each element, from a `role` attribute or from the tag. A `<button>` already has the role `button`.
2. Skips elements hidden from assistive technology, unless you pass `includeHidden: true`.
3. Calculates the accessible name from `aria-labelledby`, then `aria-label`, then the label, `alt` or text content. This is why the "X" button is found as "Close dialog".
4. Compares the name using the [text matching](#text-matching) rules.

**Common roles**

| HTML | Role |
| --- | --- |
| `<button>`, `<input type="submit">` | `button` |
| `<a href="...">` | `link` |
| `<h1>` to `<h6>` | `heading` |
| `<input type="text">`, `<textarea>` | `textbox` |
| `<input type="search">` | `searchbox` |
| `<input type="number">` | `spinbutton` |
| `<input type="checkbox">` | `checkbox` |
| `<input type="radio">` | `radio` |
| `<select>` | `combobox` |
| `<ul>`, `<ol>` / `<li>` | `list` / `listitem` |
| `<table>` / `<tr>` / `<td>` / `<th>` | `table` / `row` / `cell` / `columnheader` |
| `<nav>` / `<main>` / `<dialog>` | `navigation` / `main` / `dialog` |

**Options**

| Option | Example use |
| --- | --- |
| `name`, `exact` | Match the accessible name |
| `level` | `heading` level 1 to 6 |
| `checked` | Ticked or unticked checkbox |
| `disabled` | Disabled or enabled control |
| `expanded` | Open or closed menu (`aria-expanded`) |
| `pressed` | Toggle button (`aria-pressed`) |
| `selected` | Active tab or option (`aria-selected`) |
| `includeHidden` | Also match hidden elements |
| `description` | Match the accessible description *(v1.60+)* |

**Watch out:** an `<a>` without `href` is not a link, and a clickable `<div>` is not a button.

## 2. getByLabel

**What it is:** finds a form field by its label. Best choice for forms.

**HTML DOM**

```html
<label for="email">Email address</label>
<input id="email">

<label>Password <input type="password"></label>

<input aria-label="Coupon code">
```

**Locator**

```ts
await page.getByLabel('Email address').fill('asha@example.com');
await page.getByLabel('Password').fill('demo');
await page.getByLabel('Coupon code').fill('SAVE10');
```

**How Playwright handles it:** it finds the label text, then returns the **field** the label belongs to, not the label. It understands `<label for>`, a label wrapped around the field, `aria-label` and `aria-labelledby`.

**Watch out:** 'Password' also matches "Confirm password". Add `exact: true` when both are on the page.

## 3. getByPlaceholder

**What it is:** finds a field by its placeholder text. Use it when there is no label.

**HTML DOM**

```html
<input type="email" placeholder="name@example.com">
```

**Locator**

```ts
await page.getByPlaceholder('name@example.com').fill('asha@example.com');
```

**How Playwright handles it:** it reads the `placeholder` attribute, not the text on screen. The locator still works after the user has typed something.

## 4. getByText

**What it is:** finds an element by the text inside it. Use it for messages, paragraphs and labels. For buttons, links and headings, prefer `getByRole()`.

**HTML DOM**

```html
<div>
  <p>Welcome, <b>Asha</b></p>
</div>
<span>Order #1042 confirmed</span>
<input type="submit" value="Log in">
```

**Locator**

```ts
await expect(page.getByText('Welcome, Asha')).toBeVisible();
await expect(page.getByText(/Order #\d+ confirmed/)).toBeVisible();
await page.getByText('Log in').click();
```

**How Playwright handles it**

- Returns the **smallest** element that contains the whole text. Here that is the `<p>`, not the `<div>`.
- Joins text from child elements, so `Welcome, <b>Asha</b>` reads as "Welcome, Asha".
- Turns line breaks and repeated spaces into one space.
- Matches `<input type="submit">` and `<input type="button">` by their `value`.

## 5. getByAltText

**What it is:** finds an image by its `alt` text.

**HTML DOM**

```html
<img alt="Company logo" src="logo.png" width="50" height="50">
```

**Locator**

```ts
await expect(page.getByAltText('Company logo')).toBeVisible();
```

**How Playwright handles it:** it compares the `alt` attribute. It does not check that the picture loaded. `getByRole('img', { name: 'Company logo' })` finds the same element.

## 6. getByTitle

**What it is:** finds an element by its `title` attribute, the small tooltip shown on hover.

**HTML DOM**

```html
<span title="Issues count">25 issues</span>
```

**Locator**

```ts
await expect(page.getByTitle('Issues count')).toHaveText('25 issues');
```

**How Playwright handles it:** it compares the `title` attribute. The tooltip doesn't need to be open. Tooltips built with CSS or JavaScript usually have no `title`, so check the HTML first.

## 7. getByTestId

**What it is:** finds an element by a special attribute added for testing. Use it when the text changes often or is translated.

**HTML DOM**

```html
<div data-testid="cart-total">Rs. 499</div>
<div data-testid="item-1">Pen</div>
<div data-testid="item-2">Book</div>
```

**Locator**

```ts
await expect(page.getByTestId('cart-total')).toHaveText('Rs. 499');
await expect(page.getByTestId(/^item-\d+$/)).toHaveCount(2);
```

**How Playwright handles it:** it compares the `data-testid` attribute. A string must match **exactly, including case**. `'cart'` does not find `cart-total`.

**Using another attribute**, such as `data-qa`:

```typescript
// playwright.config.ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  use: { testIdAttribute: 'data-qa' },
});
```

---

# Intermediate locators

## 8. CSS locators

**What it is:** `page.locator()` accepts any CSS selector. Use it when no `getBy...` locator fits.

**HTML DOM**

```html
<form id="login" class="card primary">
  <input name="username" type="text">
  <input name="user-email" type="email">
  <p class="hint">Use your work email</p>
  <button>Go</button>
</form>
```

**Locator**

```ts
await expect(page.locator('#login')).toBeVisible();                       // id
await expect(page.locator('.card.primary')).toBeVisible();                // two classes
await page.locator('input[name="username"]').fill('asha');                // exact attribute
await expect(page.locator('input[name^="user"]')).toHaveCount(2);         // starts with
await page.locator('input[name$="email"]').fill('asha@example.com');      // ends with
await expect(page.locator('#login > .hint')).toBeVisible();               // direct child
await expect(page.locator('form:has-text("work email")')).toHaveCount(1); // contains text
```

**How Playwright handles it**

- Uses standard CSS, and also searches inside open [shadow DOM](#19-shadow-dom).
- Adds its own text matchers: `:has-text()` (contains), `:text()` (smallest element containing) and `:text-is()` (exact).
- Put a tag or class before `:has-text()`. On its own it also matches `<html>` and `<body>`.

**Watch out:** avoid generated classes such as `.css-1x2y3z`. They change with each build.

## 9. XPath locators

**What it is:** finds elements by a path through the document. Its advantage is that it can move **up** to a parent.

**HTML DOM**

```html
<div class="field">
  <label>Phone</label>
  <input id="phone">
</div>
```

**Locator**

```ts
await page.locator('//input[@id="phone"]').fill('12345');
await page.locator('//label[text()="Phone"]/following-sibling::input').fill('67890');
await expect(page.getByText('Phone').locator('..')).toHaveClass('field'); // parent element
```

**How Playwright handles it:** a string starting with `//` or `..` is treated as XPath. You can also write `xpath=...`. XPath **does not** search inside shadow DOM. It also breaks easily when the page structure changes, so keep it as a last resort.

## 10. Chaining

**What it is:** calling a locator on another locator. The second one searches only **inside** the first.

**HTML DOM**

```html
<header><button>Search</button></header>
<main><button>Search</button></main>
```

**Locator**

```ts
await page.getByRole('main').getByRole('button', { name: 'Search' }).click();
```

**How Playwright handles it:** it finds `main` first, then looks for the button among its descendants. The whole chain is searched again each time you use it. You can chain as many steps as you need, but two or three are usually enough.

## 11. filter

**What it is:** keeps only the matched elements that meet a condition. It is ideal for cards, rows and list items.

**HTML DOM**

```html
<ul>
  <li><h3>Keyboard</h3><button>Add to cart</button></li>
  <li><h3>Mouse</h3><button>Add to cart</button></li>
  <li><h3>Monitor</h3><span>Out of stock</span></li>
</ul>
```

**Locator**

```ts
const items = page.getByRole('listitem');

// Find the Mouse card, then the button inside it
await items.filter({ hasText: 'Mouse' }).getByRole('button', { name: 'Add to cart' }).click();

// Filter by a child element
const mouse = items.filter({ has: page.getByRole('heading', { name: 'Mouse' }) });
await expect(mouse).toHaveCount(1);

// Opposite conditions
await expect(items.filter({ hasNotText: 'Out of stock' })).toHaveCount(2);
await expect(items.filter({ hasNot: page.getByRole('button') })).toHaveCount(1);
```

| Option | Keeps elements that |
| --- | --- |
| `hasText` | contain this text |
| `hasNotText` | do not contain this text |
| `has` | contain an element matching this locator |
| `hasNot` | contain no element matching this locator |
| `visible` | are visible (`true`) or not visible (`false`) *(v1.51+)* |

**How Playwright handles it:** it checks each matched element one by one. The locator in `has` is searched **inside** that element, so it can't refer to anything outside it. If you call `filter()` several times, every condition must be true.

## 12. first, last and nth

**What it is:** picks one element by its position.

**HTML DOM**

```html
<ol>
  <li>Gold</li>
  <li>Silver</li>
  <li>Bronze</li>
</ol>
```

**Locator**

```ts
const medals = page.getByRole('listitem');

await expect(medals.first()).toHaveText('Gold');
await expect(medals.nth(1)).toHaveText('Silver');  // counting starts at 0
await expect(medals.last()).toHaveText('Bronze');  // same as nth(-1)
```

**How Playwright handles it:** it collects the matches in page order and picks one. This also turns off the protection of [strictness](#strictness), so don't add `.first()` only to silence an error.

## 13. Lists

**HTML DOM**

```html
<ul>
  <li>Apple</li>
  <li>Banana</li>
  <li>Cherry</li>
</ul>
```

**Locator**

```ts
const fruits = page.getByRole('listitem');

await expect(fruits).toHaveCount(3);                          // 1. wait for the list
await expect(fruits).toHaveText(['Apple', 'Banana', 'Cherry']); // 2. check text and order

for (const fruit of await fruits.all()) {                     // 3. loop safely
  console.log(await fruit.innerText());
}
```

**How Playwright handles it:** `toHaveCount()` and `toHaveText()` keep retrying. `all()` and `count()` return what is on the page at that moment, so wait for the list first.

## 14. Tables

**HTML DOM**

```html
<table>
  <tr><th>Name</th><th>Role</th><th>Action</th></tr>
  <tr><td>Asha</td><td>Admin</td><td><button>Edit</button></td></tr>
  <tr><td>Ravi</td><td>Viewer</td><td><button>Edit</button></td></tr>
</table>
```

**Locator**

```ts
// 1. Find the row by something unique. 2. Find the cell or button inside it.
const ravi = page.getByRole('row')
  .filter({ has: page.getByRole('cell', { name: 'Ravi', exact: true }) });

await expect(ravi.getByRole('cell').nth(1)).toHaveText('Viewer');
await ravi.getByRole('button', { name: 'Edit' }).click();
```

**How Playwright handles it:** a row's accessible name is built from its cells. `getByRole('row', { name: 'Ravi' })` therefore also works, but the version above is safer because it checks one exact cell.

---

# Advanced locators

## 15. and

**What it is:** one element that matches **both** locators.

**HTML DOM**

```html
<button title="Subscribe">Go</button>
<button title="Cancel">Go</button>
```

**Locator**

```ts
await page.getByRole('button').and(page.getByTitle('Subscribe')).click();
```

**How Playwright handles it:** it keeps only elements found by both locators. Compare it with chaining: `a.locator(b)` means "b **inside** a", while `a.and(b)` means "the **same element** is a and b".

## 16. or

**What it is:** matches **either** locator. Useful when the page can show one thing or another.

**HTML DOM**

```html
<div role="dialog" aria-label="Cookies">
  <button onclick="this.parentElement.remove()">Dismiss</button>
</div>
<button>New email</button>
```

**Locator**

```ts
const newEmail = page.getByRole('button', { name: 'New email' });
const dialog = page.getByRole('dialog', { name: 'Cookies' });

await expect(newEmail.or(dialog).first()).toBeVisible(); // wait for whichever appears
if (await dialog.isVisible()) {
  await dialog.getByRole('button', { name: 'Dismiss' }).click();
}
await newEmail.click();
```

**How Playwright handles it:** it returns every element found by either locator. If both are on the page you get two matches and a strictness error, which is why `.first()` is there.

## 17. visible

**What it is:** keeps only visible elements *(v1.63+)*. Many responsive pages contain a hidden mobile copy of the same button.

**HTML DOM**

```html
<button class="mobile" style="display:none">Login</button>
<button class="desktop">Login</button>
```

**Locator**

```ts
await page.locator('button').visible().click();

// Same result in v1.51 and later
await page.locator('button').filter({ visible: true }).click();
```

**How Playwright handles it:** it checks visibility each time the locator is used, not when you create it. `getByRole()` already skips hidden elements, so this is mostly needed with `getByText()`, `getByTestId()` and CSS.

You can make this the default for the whole project with `use: { locateOnlyVisible: true }` *(v1.66+)*.

## 18. within

**What it is:** searches inside **each** parent separately *(v1.64+)*. The classic use is selecting a table column.

**HTML DOM**

```html
<table>
  <tr><td>1</td><td>Apple</td></tr>
  <tr><td>2</td><td>Banana</td></tr>
  <tr><td>3</td><td>Cherry</td></tr>
</table>
```

**Locator**

```ts
// The 2nd cell of EVERY row
const column = page.getByRole('cell').nth(1).within(page.getByRole('row'));
await expect(column).toHaveText(['Apple', 'Banana', 'Cherry']);

// Compare: the 2nd cell of all cells together
await expect(page.getByRole('row').getByRole('cell').nth(1)).toHaveText('Apple');
```

**How Playwright handles it:** `nth()`, `first()` and `last()` are applied inside each matched parent, instead of once to the combined result.

## 19. Shadow DOM

**What it is:** web components can keep their HTML in a separate "shadow" tree.

**HTML DOM**

```html
<user-card>
  <template shadowrootmode="open">
    <button class="follow">Follow</button>
  </template>
</user-card>
```

**Locator**

```ts
await page.getByRole('button', { name: 'Follow' }).click();
await page.locator('user-card .follow').click();
```

**How Playwright handles it:** `getBy...` and CSS locators search through **open** shadow roots automatically, so you need no special code. XPath does not enter shadow roots, and **closed** shadow roots are not supported.

## 20. iframes

**What it is:** an iframe is a separate page inside your page. You must enter it before you can find anything there.

**HTML DOM**

```html
<iframe title="Payment"
        srcdoc="<label>Card holder <input></label><button>Pay</button>"></iframe>
```

**Locator**

```ts
// Enter by selector
const payment = page.frameLocator('iframe[title="Payment"]');
await payment.getByLabel('Card holder').fill('Asha');

// Enter from a locator you already have
await page.getByTitle('Payment').contentFrame().getByRole('button', { name: 'Pay' }).click();

// Search in any frame (v1.63+)
await expect(page.frameLocator().getByRole('button', { name: 'Pay' })).toBeVisible();
```

**How Playwright handles it:** it waits for the iframe, then runs the rest of the locator inside its document. For nested iframes, chain them: `page.frameLocator('#outer').frameLocator('#inner')`. To go back to the `<iframe>` element, use `payment.owner()`.

---

# Expert topics

## 21. describe

**What it is:** gives a locator a readable name for traces and reports *(v1.53+)*.

**HTML DOM**

```html
<div class="x9f3"><button>OK</button></div>
```

**Locator**

```ts
const ok = page.locator('.x9f3 > button').describe('Confirm button');
await ok.click();
```

**How Playwright handles it:** the description is shown instead of the raw selector. It doesn't change which element is found.

## 22. normalize

**What it is:** asks Playwright for a better locator for the same element *(v1.59+)*. Useful for cleaning up old tests.

**HTML DOM**

```html
<div><div><button class="btn-77">Submit</button></div></div>
```

**Locator**

```ts
const better = await page.locator('div > div > .btn-77').normalize();
console.log(better.toString()); // getByRole('button', { name: 'Submit' })
```

**How Playwright handles it:** it finds the element and builds a new locator that prefers test ids, roles and other user-facing attributes over CSS.

## 23. Aria snapshots and getByRef

**What it is:** an aria snapshot prints the page as roles and names. It is the quickest way to see what `getByRole()` can find.

**HTML DOM**

```html
<h1>Cart</h1>
<button>Checkout</button>
```

**Locator**

```ts
console.log(await page.locator('body').ariaSnapshot());
// - heading "Cart" [level=1]
// - button "Checkout"

await expect(page.locator('body')).toMatchAriaSnapshot(`
  - heading "Cart" [level=1]
  - button "Checkout"
`);
```

**How Playwright handles it:** with `page.ariaSnapshot({ mode: 'ai' })`, each element also gets a reference such as `[ref=e2]`, and `page.getByRef('e2')` finds it *(v1.64+)*. A reference belongs to the latest snapshot only, so use it in tools and AI agents, not in saved tests.

## 24. Page Object Model

Keep locators in one class. When the page changes, you fix one place.

**HTML DOM**

```html
<label>Email <input type="email"></label>
<label>Password <input type="password"></label>
<button>Log in</button>
```

**Locator**

```typescript
import { type Locator, type Page } from '@playwright/test';

export class LoginPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;

  constructor(page: Page) {
    this.email = page.getByLabel('Email');
    this.password = page.getByLabel('Password');
    this.submit = page.getByRole('button', { name: 'Log in' });
  }

  async login(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
  }
}
```

**How Playwright handles it:** locators are lazy, so you can create them in the constructor before the page has loaded.

---

## Debugging

| Tool | What it does |
| --- | --- |
| `npx playwright codegen <url>` | Opens a browser and writes locators as you click |
| `npx playwright test --ui` | Runs tests in UI mode, with a "Pick locator" button |
| `npx playwright test --debug` | Steps through the test in the Inspector |
| `await page.pause()` | Stops the test so you can try locators |
| `await locator.highlight()` | Outlines the matching elements |
| `await locator.count()` | Shows how many elements match now |

## Common errors

| Error | Usual reason | Fix |
| --- | --- | --- |
| `strict mode violation: ... resolved to 2 elements` | The locator is too general | Use `exact: true`, chaining or `filter()` |
| `Timeout ... waiting for getByRole(...)` | Wrong role or name, or the element is in an iframe | Check with `ariaSnapshot()`, or use `frameLocator()` |
| `element is not visible` | You matched a hidden copy | Use `visible()` |
| `... intercepts pointer events` | A dialog, banner or loader covers it | Close it, or wait for it to disappear |
| `... is not a function` on a new method | Playwright is too old | `npm i -D @playwright/test@latest` |

## Bad and good practice

| Avoid | Prefer | Why |
| --- | --- | --- |
| `locator('div > div:nth-child(3) > span')` | `getByText('Total')` | Page structure changes often |
| `locator('.css-1x2y3z')` | `getByRole('button', { name: 'Save' })` | Generated classes change |
| `.first()` to hide a strictness error | `filter()` or an exact name | You may click the wrong element |
| `waitForTimeout(3000)` | `await expect(locator).toBeVisible()` | Slow and unreliable |
| `expect(await loc.isVisible()).toBe(true)` | `await expect(loc).toBeVisible()` | The first one does not wait |
| `click({ force: true })` | Find out what blocks the click | `force` hides real bugs |
| `page.$('button')` | `page.getByRole('button')` | Element handles can become stale |

## Deprecated and removed

| Feature | Status | Use instead |
| --- | --- | --- |
| `:right-of()`, `:left-of()`, `:above()`, `:below()`, `:near()` | Deprecated | `filter()` or chaining |
| `_react=`, `_vue=` | Removed in v1.58 | `getByRole()`, `getByTestId()` |
| `:light` | Removed in v1.58 | Standard CSS |
| `text=...`, `id=...`, `a >> b` | Old style, not recommended | `getByText()`, CSS, chaining |
| `:visible` | Not recommended | `visible()` |

## Official documentation

- [Locators](https://playwright.dev/docs/locators)
- [Other locators (CSS, XPath)](https://playwright.dev/docs/other-locators)
- [Locator API](https://playwright.dev/docs/api/class-locator)
- [Auto-waiting](https://playwright.dev/docs/actionability)
- [Release notes](https://playwright.dev/docs/release-notes)
