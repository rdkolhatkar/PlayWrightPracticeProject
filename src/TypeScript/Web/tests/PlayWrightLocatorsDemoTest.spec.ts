/**
 * =============================================================================
 *  PLAYWRIGHT LOCATORS - THEORY + RUNNABLE EXAMPLES (BASIC -> ADVANCED)
 * =============================================================================
 *
 *  How to use this file
 *  --------------------
 *  - Read it top to bottom like a book: every section has theory in a comment,
 *    followed by a small test that proves the theory.
 *  - Every test builds its own HTML with page.setContent(), so you need no
 *    website and no internet connection.
 *
 *  Run everything : npx playwright test playwright-locators.spec.ts
 *  Run one part   : npx playwright test playwright-locators.spec.ts -g "PART 1"
 *  Watch it live  : npx playwright test playwright-locators.spec.ts --ui
 *
 *  CONTENTS
 *  --------
 *  PART 0  Core concepts      what a locator is, laziness, auto-wait, strictness
 *  PART 1  Basic              the 7 recommended getBy... locators
 *  PART 2  Intermediate       CSS, XPath, chaining, filter, lists, tables
 *  PART 3  Advanced           and/or, visible, within, shadow DOM, iframes
 *  PART 4  Expert             custom test ids, describe, normalize, Page Object
 *  PART 5  Anti-patterns      what to avoid, and what to write instead
 *
 *  Written for Playwright 1.66. Features that need a recent version are marked
 *  with [v1.xx+]. If a test fails with "is not a function", upgrade:
 *  npm i -D @playwright/test@latest && npx playwright install
 */

import { test, expect, type Locator, type Page } from '@playwright/test';

// =============================================================================
// PART 0 - CORE CONCEPTS
// =============================================================================

test.describe('PART 0 - Core concepts', () => {
  /**
   * 0.1 WHAT IS A LOCATOR?
   * ----------------------
   * A locator is a description of HOW TO FIND an element. It is not the element.
   *
   *   const save = page.getByRole('button', { name: 'Save' });
   *
   * That line does not touch the browser, which is why it has no `await`.
   * Playwright searches the page only when you act (click, fill...) or assert
   * (expect...). This is called LAZY evaluation.
   *
   * The search is repeated on every use. If React/Angular/Vue re-renders the
   * button between two steps, the locator finds the new one. This is why the
   * "stale element" errors known from Selenium do not happen with locators.
   */
  test('0.1 a locator is lazy and finds the element again on every use', async ({ page }) => {
    await page.setContent(`<main></main>`);

    // The button does not exist yet. Creating the locator is still fine.
    const save = page.getByRole('button', { name: 'Save' });
    await expect(save).toHaveCount(0);

    await page.evaluate(() => {
      document.querySelector('main')!.innerHTML = '<button class="old">Save</button>';
    });
    await expect(save).toHaveClass('old');

    // Replace the DOM node completely: the same locator finds the new node.
    await page.evaluate(() => {
      document.querySelector('main')!.innerHTML = '<button class="new">Save</button>';
    });
    await expect(save).toHaveClass('new');
  });

  /**
   * 0.2 AUTO-WAITING (ACTIONABILITY)
   * --------------------------------
   * Before click(), Playwright waits until the element:
   *   1. is found on the page  (two matches is an error, see 0.3)
   *   2. is Visible          (has a size and is not visibility:hidden)
   *   3. is Stable           (not animating)
   *   4. Receives events     (not covered by an overlay)
   *   5. is Enabled          (not disabled, and not inert [v1.65+])
   * fill() waits for Visible, Enabled and Editable.
   *
   * You therefore do not need sleep() or waitForTimeout().
   */
  test('0.2 actions wait until the element is ready', async ({ page }) => {
    await page.setContent(`
      <button disabled onclick="this.textContent = 'Paid'">Pay</button>
      <script>setTimeout(() => document.querySelector('button').disabled = false, 500)</script>
    `);

    // The button is disabled for 500 ms. click() simply waits for it.
    await page.getByRole('button', { name: 'Pay' }).click();
    await expect(page.getByRole('button')).toHaveText('Paid');
  });

  /**
   * 0.3 STRICTNESS
   * --------------
   * An operation that needs ONE element (click, fill, textContent...) throws
   * "strict mode violation" when the locator matches two or more. This protects
   * you from silently clicking the wrong one.
   *
   * Operations that work on many elements are not strict:
   * count(), all(), allTextContents(), expect().toHaveCount(), and
   * expect().toHaveText([...]) with an array.
   */
  test('0.3 two matches means an error, not a guess', async ({ page }) => {
    await page.setContent(`<button>Delete</button><button>Delete all</button>`);

    // 'Delete' is a substring match, so it finds both buttons.
    const loose = page.getByRole('button', { name: 'Delete' });
    await expect(loose).toHaveCount(2);
    await expect(loose.click()).rejects.toThrow(/strict mode violation/);

    // Fix: make the locator more specific.
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
  });

  /**
   * 0.4 TEXT MATCHING RULES
   * -----------------------
   * Shared by getByRole name, getByText, getByLabel, getByPlaceholder,
   * getByAltText and getByTitle:
   *
   *   'hello'                  substring, ignores case
   *   'Hello', { exact: true } whole string, case-sensitive
   *   /^hello$/i               regular expression: you control everything
   *
   * Leading and trailing spaces are trimmed even with exact: true.
   * getByTestId is different: a string is ALWAYS an exact, case-sensitive match.
   */
  test('0.4 substring, exact and regex', async ({ page }) => {
    await page.setContent(`<p>Hello</p><p>hello world</p><p>Say HELLO</p>`);

    await expect(page.getByText('hello')).toHaveCount(3);
    await expect(page.getByText('Hello', { exact: true })).toHaveCount(1);
    await expect(page.getByText(/^hello/i)).toHaveCount(2);
  });
});

// =============================================================================
// PART 1 - BASIC: THE 7 RECOMMENDED LOCATORS
// =============================================================================
//
//  Priority order - start at the top and go down only if it does not fit:
//
//    1. getByRole         anything interactive, headings, tables, landmarks
//    2. getByLabel        form fields
//    3. getByPlaceholder  form fields that have no label
//    4. getByText         non-interactive text (p, span, div)
//    5. getByAltText      images
//    6. getByTitle        elements with a title attribute
//    7. getByTestId       when nothing user-visible is stable or unique
//
//  They are preferred because they describe what the USER sees, and that
//  changes far less often than class names and DOM structure.

test.describe('PART 1 - Basic: built-in locators', () => {
  /**
   * 1.1 getByRole(role, options)
   * ----------------------------
   * Finds an element by its ARIA role and accessible name, the same information
   * a screen reader uses.
   *
   * You rarely write role="..." in HTML because tags have IMPLICIT roles:
   *   <button>               button      <a href>            link
   *   <h1>..<h6>             heading     <input type=text>   textbox
   *   <input type=checkbox>  checkbox    <input type=radio>  radio
   *   <select>               combobox    <ul>/<ol>           list
   *   <li>                   listitem    <table>/<tr>/<td>   table/row/cell
   *
   * The ACCESSIBLE NAME comes from (highest priority first) aria-labelledby,
   * aria-label, then a native source such as <label>, alt or the text content.
   *
   * Options: name, exact, checked, disabled, expanded, pressed, selected,
   * level (headings), includeHidden, description [v1.60+].
   */
  test('1.1 getByRole', async ({ page }) => {
    await page.setContent(`
      <h1>Sign up</h1>
      <h2>Your details</h2>
      <label><input type="checkbox"> Subscribe</label>
      <a href="#terms">Terms</a>
      <button aria-label="Close dialog">X</button>
      <button aria-expanded="false">Menu</button>
      <button disabled>Submit</button>
    `);

    await expect(page.getByRole('heading', { name: 'Sign up', level: 1 })).toBeVisible();
    await page.getByRole('checkbox', { name: 'Subscribe' }).check();
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(1);
    await page.getByRole('link', { name: 'Terms' }).click();

    // aria-label replaces the visible text "X" as the accessible name.
    await page.getByRole('button', { name: 'Close dialog' }).click();

    await expect(page.getByRole('button', { expanded: false })).toHaveText('Menu');
    await expect(page.getByRole('button', { disabled: true })).toHaveText('Submit');
  });

  /**
   * 1.1b ROLE GOTCHAS
   * -----------------
   * - <input type="password"> has no role in the ARIA specification. Playwright
   *   treats it as a textbox, but getByLabel() is the clearer choice.
   * - <a> without href is not a link.
   * - <div onclick> is not a button. Ask developers for a real <button>.
   * - Hidden elements are skipped unless you pass includeHidden: true.
   */
  test('1.1b getByRole gotchas', async ({ page }) => {
    await page.setContent(`
      <label>Password <input type="password"></label>
      <a>Not a link</a>
      <div onclick="">Not a button</div>
      <button style="display:none">Hidden</button>
    `);

    await expect(page.getByRole('textbox', { name: 'Password' })).toHaveCount(1);
    await page.getByLabel('Password').fill('demo'); // clearer
    await expect(page.getByRole('link')).toHaveCount(0);
    await expect(page.getByRole('button')).toHaveCount(0);
    await expect(page.getByRole('button', { includeHidden: true })).toHaveCount(1);
  });

  /**
   * 1.2 getByLabel(text, options)
   * -----------------------------
   * Finds a form control by its label. All of these work:
   *   <label for="id">, a <label> wrapping the input, aria-label,
   *   and aria-labelledby.
   */
  test('1.2 getByLabel', async ({ page }) => {
    await page.setContent(`
      <label for="email">Email address</label><input id="email">
      <label>Password <input type="password"></label>
      <input aria-label="Coupon code">
      <span id="c">City</span><input aria-labelledby="c">
    `);

    await page.getByLabel('Email address').fill('asha@example.com');
    await page.getByLabel('Password').fill('demo');
    await page.getByLabel('Coupon code').fill('SAVE10');
    await page.getByLabel('City').fill('Pune');

    await expect(page.locator('#email')).toHaveValue('asha@example.com');
  });

  /**
   * 1.3 getByPlaceholder(text, options)
   * -----------------------------------
   * Finds an input or textarea by its placeholder attribute. It still works
   * after the user has typed, because the attribute stays in the DOM.
   */
  test('1.3 getByPlaceholder', async ({ page }) => {
    await page.setContent(`<input type="search" placeholder="Search products...">`);

    const search = page.getByPlaceholder('Search products');
    await search.fill('laptop');
    await expect(search).toHaveValue('laptop');
  });

  /**
   * 1.4 getByText(text, options)
   * ----------------------------
   * Finds the SMALLEST element that contains the text. Whitespace is
   * normalised: line breaks and repeated spaces become one space.
   * <input type="submit|button"> is matched by its value attribute.
   *
   * Use it for messages and paragraphs. For buttons, links and headings prefer
   * getByRole, which also proves that the element really is a button.
   */
  test('1.4 getByText', async ({ page }) => {
    await page.setContent(`
      <div><p>Welcome,
          <b>Asha</b></p></div>
      <span>Order #1042 confirmed</span>
      <input type="submit" value="Log in">
    `);

    // Finds <p>, not the outer <div>, although both contain the text.
    const welcome = page.getByText('Welcome, Asha');
    await expect(welcome).toHaveCount(1);
    expect(await welcome.evaluate(el => el.tagName)).toBe('P');

    await expect(page.getByText(/Order #\d+ confirmed/)).toBeVisible();
    await page.getByText('Log in').click();
  });

  /**
   * 1.5 getByAltText(text, options)
   * -------------------------------
   * Finds elements by the alt attribute, in practice <img> and <area>.
   */
  test('1.5 getByAltText', async ({ page }) => {
    await page.setContent(`<img alt="Company logo" src="data:," width="50" height="50">`);
    await expect(page.getByAltText('Company logo')).toBeVisible();
  });

  /**
   * 1.6 getByTitle(text, options)
   * -----------------------------
   * Finds elements by the title attribute (the browser's native tooltip).
   */
  test('1.6 getByTitle', async ({ page }) => {
    await page.setContent(`<span title="Issues count">25 issues</span>`);
    await expect(page.getByTitle('Issues count')).toHaveText('25 issues');
  });

  /**
   * 1.7 getByTestId(id)
   * -------------------
   * Finds elements by data-testid. Very stable because the attribute exists only
   * for tests, but it does not check anything the user can see. A string must
   * match exactly and is case-sensitive; a RegExp is also allowed.
   */
  test('1.7 getByTestId', async ({ page }) => {
    await page.setContent(`
      <div data-testid="cart-total">Rs. 499</div>
      <div data-testid="item-1">Pen</div>
      <div data-testid="item-2">Book</div>
    `);

    await expect(page.getByTestId('cart-total')).toHaveText('Rs. 499');
    await expect(page.getByTestId('cart')).toHaveCount(0); // no partial match
    await expect(page.getByTestId(/^item-\d+$/)).toHaveCount(2);
  });
});

// =============================================================================
// PART 2 - INTERMEDIATE
// =============================================================================

test.describe('PART 2 - Intermediate', () => {
  /**
   * 2.1 page.locator(css)
   * ---------------------
   * Accepts any CSS selector. Use it when no getBy... locator fits.
   *
   *   #id            by id                 .class         by class
   *   [attr="v"]     exact attribute       [attr^="v"]    starts with
   *   [attr$="v"]    ends with             [attr*="v"]    contains
   *   A B            B anywhere inside A   A > B          B is a direct child
   *   A + B          B right after A       A ~ B          B somewhere after A
   */
  test('2.1 CSS selectors', async ({ page }) => {
    await page.setContent(`
      <form id="login" class="card primary">
        <input name="username" type="text">
        <input name="user-email" type="email">
        <p class="hint">Use your work email</p>
        <ul><li>One</li><li>Two</li><li>Three</li></ul>
      </form>
    `);

    await expect(page.locator('#login')).toHaveCount(1);
    await expect(page.locator('.card.primary')).toHaveCount(1);
    await expect(page.locator('input[name="username"]')).toHaveCount(1);
    await expect(page.locator('input[name^="user"]')).toHaveCount(2);
    await expect(page.locator('input[name$="email"]')).toHaveCount(1);
    await expect(page.locator('input[type="email"] + p.hint')).toHaveCount(1);
    await expect(page.locator('#login li:nth-child(2)')).toHaveText('Two');
  });

  /**
   * 2.2 PLAYWRIGHT'S OWN CSS EXTENSIONS
   * -----------------------------------
   *   :has-text("x")  element contains the text somewhere inside
   *   :text("x")      smallest element containing the text
   *   :text-is("x")   smallest element with exactly this text
   *   :has(css)       element contains a matching descendant (standard CSS)
   *
   * Always put a tag or class before :has-text(). On its own it also matches
   * <html> and <body>. New code usually reads better with .filter().
   */
  test('2.2 CSS text pseudo-classes', async ({ page }) => {
    await page.setContent(`
      <article><h3>Phone</h3><span class="sale">Sale</span></article>
      <article><h3>Phone case</h3></article>
    `);

    await expect(page.locator('article:has-text("case")')).toHaveCount(1);
    await expect(page.locator('h3:text("Phone")')).toHaveCount(2);
    await expect(page.locator('h3:text-is("Phone")')).toHaveCount(1);
    await expect(page.locator('article:has(.sale)')).toHaveCount(1);
  });

  /**
   * 2.3 XPATH
   * ---------
   * A string starting with // or .. is treated as XPath; xpath= is explicit.
   * XPath can move UP the tree, but it depends on DOM structure and does NOT
   * enter shadow DOM. Treat it as a last resort.
   */
  test('2.3 XPath', async ({ page }) => {
    await page.setContent(`
      <div class="field"><label>Phone</label><input id="phone"></div>
    `);

    await expect(page.locator('//input[@id="phone"]')).toHaveCount(1);
    await expect(page.locator('//label[text()="Phone"]/following-sibling::input')).toHaveCount(1);
    await expect(page.getByText('Phone').locator('..')).toHaveClass('field'); // parent
    await expect(page.locator('#phone').locator('xpath=ancestor::div')).toHaveClass('field');
  });

  /**
   * 2.4 CHAINING
   * ------------
   * Every locator method also exists on a locator. A chained locator searches
   * only INSIDE the previous one: first find the area, then the element.
   */
  test('2.4 chaining narrows the search area', async ({ page }) => {
    await page.setContent(`
      <header><button>Search</button></header>
      <main><button>Search</button></main>
    `);

    await expect(page.getByRole('button', { name: 'Search' })).toHaveCount(2);
    await page.getByRole('main').getByRole('button', { name: 'Search' }).click();
  });

  /**
   * 2.5 filter()
   * ------------
   * Keeps only some of the matched elements. Use it for repeated structures
   * such as cards, rows and list items.
   *
   *   hasText / hasNotText   contains / does not contain text
   *   has / hasNot           contains / does not contain another locator
   *   visible: true | false  visible / invisible only [v1.51+]
   *
   * The inner locator in `has` is searched starting FROM each outer element, so
   * it must not describe anything above that element.
   */
  test('2.5 filter: find the card, then the button inside it', async ({ page }) => {
    await page.setContent(`
      <ul>
        <li><h3>Keyboard</h3><button>Add to cart</button></li>
        <li><h3>Mouse</h3><button>Add to cart</button></li>
        <li><h3>Monitor</h3><span>Out of stock</span></li>
      </ul>
    `);
    const items = page.getByRole('listitem');

    await items.filter({ hasText: 'Mouse' }).getByRole('button').click();

    // More precise: match a heading, not just any text in the card.
    const mouse = items.filter({ has: page.getByRole('heading', { name: 'Mouse' }) });
    await expect(mouse).toHaveCount(1);

    await expect(items.filter({ hasNotText: 'Out of stock' })).toHaveCount(2);
    await expect(items.filter({ hasNot: page.getByRole('button') })).toHaveCount(1);

    // Filters can be stacked: all conditions must be true.
    await expect(
      items.filter({ has: page.getByRole('button') }).filter({ hasText: 'Keyboard' }),
    ).toHaveCount(1);
  });

  /**
   * 2.6 POSITION: first(), last(), nth()
   * ------------------------------------
   * nth() starts at 0, and nth(-1) is the last one. (CSS :nth-child starts at 1.)
   * Use position only when the order itself has meaning, such as "first search
   * result". Otherwise a new element on the page breaks your test.
   */
  test('2.6 first, last, nth', async ({ page }) => {
    await page.setContent(`<ol><li>Gold</li><li>Silver</li><li>Bronze</li></ol>`);
    const medals = page.getByRole('listitem');

    await expect(medals.first()).toHaveText('Gold');
    await expect(medals.nth(1)).toHaveText('Silver');
    await expect(medals.last()).toHaveText('Bronze');
    await expect(medals.nth(-1)).toHaveText('Bronze');
  });

  /**
   * 2.7 WORKING WITH LISTS
   * ----------------------
   * count(), all() and allTextContents() return IMMEDIATELY. They do not wait
   * for the list to load. First use an assertion that waits (toHaveCount), then
   * read the list.
   */
  test('2.7 lists: wait first, then loop', async ({ page }) => {
    await page.setContent(`
      <ul></ul>
      <script>
        setTimeout(() => {
          document.querySelector('ul').innerHTML = '<li>A</li><li>B</li><li>C</li>';
        }, 300);
      </script>
    `);
    const rows = page.getByRole('listitem');

    await expect(rows).toHaveCount(3); // waits for the list to load
    await expect(rows).toHaveText(['A', 'B', 'C']); // checks text and order

    const texts: string[] = [];
    for (const row of await rows.all()) texts.push(await row.innerText());
    expect(texts).toEqual(['A', 'B', 'C']);
  });

  /**
   * 2.8 TABLES
   * ----------
   * Pattern: find the ROW by something unique in it, then the CELL or button.
   * A row's accessible name is made from the text of its cells.
   */
  test('2.8 tables', async ({ page }) => {
    await page.setContent(`
      <table>
        <tr><th>Name</th><th>Role</th><th>Action</th></tr>
        <tr><td>Asha</td><td>Admin</td><td><button>Edit</button></td></tr>
        <tr><td>Ravi</td><td>Viewer</td><td><button>Edit</button></td></tr>
      </table>
    `);

    const ravi = page
      .getByRole('row')
      .filter({ has: page.getByRole('cell', { name: 'Ravi', exact: true }) });

    await expect(ravi.getByRole('cell').nth(1)).toHaveText('Viewer');
    await ravi.getByRole('button', { name: 'Edit' }).click();

    // Short form, using the row's accessible name.
    await expect(page.getByRole('row', { name: 'Ravi' })).toHaveCount(1);
  });
});

// =============================================================================
// PART 3 - ADVANCED
// =============================================================================

test.describe('PART 3 - Advanced', () => {
  /**
   * 3.1 and() - BOTH conditions on the SAME element
   * -----------------------------------------------
   * Compare with chaining: a.locator(b) means "b INSIDE a".
   *                        a.and(b)     means "one element that is a AND b".
   */
  test('3.1 and()', async ({ page }) => {
    await page.setContent(`
      <button title="Subscribe">Go</button>
      <button title="Cancel">Go</button>
    `);

    const subscribe = page.getByRole('button').and(page.getByTitle('Subscribe'));
    await expect(subscribe).toHaveCount(1);
    await subscribe.click();
  });

  /**
   * 3.2 or() - EITHER of two elements
   * ---------------------------------
   * For pages that can show one thing or another. If both are present, or()
   * matches both and strictness applies, so add .first() when you only want to
   * wait for "whichever appears".
   */
  test('3.2 or(): an optional dialog', async ({ page }) => {
    await page.setContent(`
      <div role="dialog" aria-label="Cookies">
        <button onclick="this.parentElement.remove()">Dismiss</button>
      </div>
      <button>New email</button>
    `);
    const newEmail = page.getByRole('button', { name: 'New email' });
    const dialog = page.getByRole('dialog', { name: 'Cookies' });

    await expect(newEmail.or(dialog).first()).toBeVisible();
    if (await dialog.isVisible()) await dialog.getByRole('button', { name: 'Dismiss' }).click();
    await newEmail.click();
  });

  /**
   * 3.3 VISIBILITY
   * --------------
   * Responsive pages often contain a hidden mobile copy of the same element.
   *   .visible()                  [v1.63+] recommended
   *   .filter({ visible: true })  [v1.51+] same result on older versions
   *   .filter({ visible: false }) only invisible elements
   */
  test('3.3 visible()', async ({ page }) => {
    await page.setContent(`
      <button class="mobile" style="display:none">Login</button>
      <button class="desktop">Login</button>
    `);

    await expect(page.locator('button')).toHaveCount(2);
    await expect(page.locator('button').visible()).toHaveClass('desktop');
    await expect(page.locator('button').filter({ visible: true })).toHaveClass('desktop');
    await expect(page.locator('button').filter({ visible: false })).toHaveClass('mobile');
  });

  /**
   * 3.4 within() [v1.64+] - search inside EACH parent
   * -------------------------------------------------
   * cell.nth(1).within(row) means "the 2nd cell OF EVERY ROW", i.e. a column.
   * row.getByRole('cell').nth(1) means "the 2nd cell in the combined result",
   * which is one single cell.
   */
  test('3.4 within(): select a table column', async ({ page }) => {
    await page.setContent(`
      <table>
        <tr><td>1</td><td>Apple</td></tr>
        <tr><td>2</td><td>Banana</td></tr>
        <tr><td>3</td><td>Cherry</td></tr>
      </table>
    `);

    const secondColumn = page.getByRole('cell').nth(1).within(page.getByRole('row'));
    await expect(secondColumn).toHaveText(['Apple', 'Banana', 'Cherry']);

    await expect(page.getByRole('row').getByRole('cell').nth(1)).toHaveText('Apple');
  });

  /**
   * 3.5 SHADOW DOM
   * --------------
   * Web components hide their HTML in a shadow root. getBy... and CSS locators
   * go through OPEN shadow roots automatically, with no special code.
   * XPath does not, and closed shadow roots are not supported.
   */
  test('3.5 shadow DOM is pierced automatically', async ({ page }) => {
    await page.setContent(`<user-card></user-card>`);
    await page.evaluate(() => {
      const root = document.querySelector('user-card')!.attachShadow({ mode: 'open' });
      root.innerHTML = '<button class="follow">Follow</button>';
    });

    await page.getByRole('button', { name: 'Follow' }).click();
    await expect(page.locator('user-card .follow')).toHaveCount(1);
    await expect(page.locator('//button')).toHaveCount(0); // XPath cannot see it
  });

  /**
   * 3.6 IFRAMES
   * -----------
   * An iframe is a separate document, so normal locators do not look inside.
   *   page.frameLocator(css)          enter by selector
   *   locator.contentFrame()          enter from a locator you already have
   *   frameLocator.owner()            go back to the <iframe> element
   *   page.frameLocator()             [v1.63+] search in any frame
   * For nested iframes, chain frameLocator().
   */
  test('3.6 iframes', async ({ page }) => {
    await page.setContent(`
      <iframe title="Payment" srcdoc="<label>Card holder <input></label><button>Pay</button>"></iframe>
    `);

    await expect(page.getByRole('button', { name: 'Pay' })).toHaveCount(0);

    const payment = page.frameLocator('iframe[title="Payment"]');
    await payment.getByLabel('Card holder').fill('Asha');

    await page.getByTitle('Payment').contentFrame().getByRole('button', { name: 'Pay' }).click();
    await expect(payment.owner()).toHaveAttribute('title', 'Payment');
    await expect(page.frameLocator().getByRole('button', { name: 'Pay' })).toBeVisible();
  });

  /**
   * 3.7 DYNAMIC LOCATORS
   * --------------------
   * A locator is a normal value, so you can build it from variables. Escape
   * user data before putting it into a RegExp.
   */
  test('3.7 locators built from data', async ({ page }) => {
    await page.setContent(`
      <ul>
        <li>C++ (basic) <button>Enrol</button></li>
        <li>C++ (advanced) <button>Enrol</button></li>
      </ul>
    `);
    const course = (name: string): Locator => page.getByRole('listitem').filter({ hasText: name });

    for (const name of ['C++ (basic)', 'C++ (advanced)']) {
      await course(name).getByRole('button', { name: 'Enrol' }).click();
    }

    const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const startsWith = new RegExp('^' + escapeRegExp('C++ (basic)'));
    await expect(page.getByRole('listitem').filter({ hasText: startsWith })).toHaveCount(1);
  });
});

// =============================================================================
// PART 4 - EXPERT
// =============================================================================

test.describe('PART 4 - Expert', () => {
  /**
   * 4.1 CUSTOM TEST ID ATTRIBUTE
   * ----------------------------
   * If your app uses data-qa, data-cy... set it once for the whole project in
   * playwright.config.ts:
   *
   *   use: { testIdAttribute: 'data-qa' }
   *
   * or per file/describe block with test.use(), as below.
   */
  test.describe('custom test id', () => {
    test.use({ testIdAttribute: 'data-qa' });

    test('4.1 getByTestId reads data-qa', async ({ page }) => {
      await page.setContent(`<button data-qa="save-btn">Save</button>`);
      await page.getByTestId('save-btn').click();
    });
  });

  /**
   * 4.2 describe() [v1.53+]
   * -----------------------
   * Gives a locator a readable name in the trace viewer and reports.
   * It does not change what the locator finds.
   */
  test('4.2 describe() for readable reports', async ({ page }) => {
    await page.setContent(`<div class="x9f3"><button>OK</button></div>`);

    const ok = page.locator('.x9f3 > button').describe('Confirm button');
    await ok.click();
    expect(ok.description()).toBe('Confirm button'); // [v1.57+]
  });

  /**
   * 4.3 normalize() [v1.59+]
   * ------------------------
   * Asks Playwright for a better locator for the same element. Handy when you
   * clean up old CSS/XPath tests: print the result and paste it into your code.
   */
  test('4.3 normalize() suggests a better locator', async ({ page }) => {
    await page.setContent(`<div><div><button class="btn-77">Submit</button></div></div>`);

    const better = await page.locator('div > div > .btn-77').normalize();
    expect(better.toString()).toBe("getByRole('button', { name: 'Submit' })");
  });

  /**
   * 4.4 ARIA SNAPSHOTS AND getByRef() [v1.64+]
   * ------------------------------------------
   * ariaSnapshot() prints the page as roles and names: the best way to see what
   * getByRole can find. In 'ai' mode each element has a ref such as e2, and
   * getByRef('e2') finds it. Refs belong to the latest snapshot only, so use
   * them in tools and agents, never in saved tests.
   */
  test('4.4 ariaSnapshot and getByRef', async ({ page }) => {
    await page.setContent(`<h1>Cart</h1><button>Checkout</button>`);

    await expect(page.locator('body')).toMatchAriaSnapshot(`
      - heading "Cart" [level=1]
      - button "Checkout"
    `);

    const snapshot = await page.ariaSnapshot({ mode: 'ai' });
    const ref = snapshot.match(/button "Checkout".*\[ref=(\w+)\]/)![1];
    await page.getByRef(ref).click();
  });

  /**
   * 4.5 LOCATORS IN A PAGE OBJECT
   * -----------------------------
   * Because locators are lazy, you can create them in a constructor, before the
   * page has any content. Give them names that describe their purpose.
   */
  class LoginPage {
    readonly email: Locator;
    readonly password: Locator;
    readonly submit: Locator;
    readonly error: Locator;

    constructor(readonly page: Page) {
      this.email = page.getByLabel('Email');
      this.password = page.getByLabel('Password');
      this.submit = page.getByRole('button', { name: 'Log in' });
      this.error = page.getByRole('alert');
    }

    async login(email: string, password: string) {
      await this.email.fill(email);
      await this.password.fill(password);
      await this.submit.click();
    }
  }

  test('4.5 Page Object Model', async ({ page }) => {
    const loginPage = new LoginPage(page); // created before the HTML exists
    await page.setContent(`
      <label>Email <input type="email"></label>
      <label>Password <input type="password"></label>
      <button onclick="document.querySelector('[role=alert]').textContent = 'Wrong password'">Log in</button>
      <div role="alert"></div>
    `);

    await loginPage.login('asha@example.com', 'wrong');
    await expect(loginPage.error).toHaveText('Wrong password');
  });

  /**
   * 4.6 DEBUGGING LOCATORS
   * ----------------------
   *   npx playwright codegen <url>    record actions and copy locators
   *   npx playwright test --ui        "Pick locator" button
   *   npx playwright test --debug     Playwright Inspector
   *   await page.pause()              stop here and try locators live
   *   await locator.highlight()       outline matches on the page
   *   await locator.count()           how many elements match right now?
   *   console.log(locator.toString()) print the locator
   */
  test('4.6 inspect what a locator matches', async ({ page }) => {
    await page.setContent(`<button>One</button><button>Two</button>`);
    const buttons = page.getByRole('button');

    expect(await buttons.count()).toBe(2);
    expect(await buttons.allTextContents()).toEqual(['One', 'Two']);
    expect(buttons.toString()).toBe("getByRole('button')");
  });
});

// =============================================================================
// PART 5 - ANTI-PATTERNS (avoid -> prefer)
// =============================================================================
//
//  AVOID                                           PREFER
//  ----------------------------------------------  ------------------------------------------
//  page.locator('div > div:nth-child(3) > span')   page.getByText('Total')
//  page.locator('.css-1x2y3z')  (generated class)  page.getByRole('button', { name: 'Save' })
//  page.locator('button').first() to hide a        a more specific name, filter() or chain
//    strict mode violation
//  await page.waitForTimeout(3000)                 await expect(locator).toBeVisible()
//  expect(await loc.isVisible()).toBe(true)        await expect(loc).toBeVisible()
//  expect(await loc.count()).toBe(3)               await expect(loc).toHaveCount(3)
//  await page.$('button')  (ElementHandle)         page.getByRole('button')
//  click({ force: true }) to "fix" a click         find out what covers the element
//  :right-of(), :near()...  (deprecated)           filter() or chaining
//  _react=, _vue=, :light   (removed in v1.58)     getByRole / getByTestId

test.describe('PART 5 - Anti-patterns', () => {
  /**
   * isVisible() answers "right now" and never waits.
   * expect(locator).toBeVisible() keeps checking until it is true or times out
   * (5 seconds by default).
   */
  test('5.1 prefer assertions that wait', async ({ page }) => {
    await page.setContent(`
      <script>setTimeout(() => document.body.innerHTML = '<p>Loaded</p>', 500)</script>
    `);
    const message = page.getByText('Loaded', { exact: true });

    expect(await message.isVisible()).toBe(false); // too early, no waiting
    await expect(message).toBeVisible(); // waits, so it passes
  });
});
