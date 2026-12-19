# Playwright Locators Cheat Sheet

For Playwright 1.66 with TypeScript. Details are in `README.md`, and runnable examples are in `playwright-locators.spec.ts`.

**How to read the tables**

| Column | Meaning |
| --- | --- |
| Locator name | What people call it |
| Syntax | The general form. `?` means optional |
| Locator example | A typical example from any website |
| HTML DOM example | Sample HTML to practise on |
| Locator created from this DOM | The answer for that HTML. Cover this column to test yourself |

Each created locator matches **one** element, unless it says `// matches N`.

**Jump to:** [1 Built-in](#1-beginner-built-in-locators) · [2 Roles](#2-beginner-getbyrole-for-common-elements) · [3 Role states](#3-intermediate-getbyrole-states) · [4 CSS](#4-intermediate-css-locators) · [5 XPath](#5-intermediate-xpath-locators) · [6 Filter and position](#6-intermediate-chaining-filtering-and-position) · [7 Advanced](#7-advanced-combining-visibility-shadow-dom-and-iframes) · [8 Text matching](#8-text-matching) · [9 Actions](#9-actions) · [10 Assertions](#10-assertions) · [11 One-minute rules](#11-one-minute-rules)

## 1. Beginner: built-in locators

Listed in the order you should try them.

| # | Locator name | Syntax | Locator example | HTML DOM example | Locator created from this DOM |
| --- | --- | --- | --- | --- | --- |
| 1 | Role | `page.getByRole(role, { name? })` | `page.getByRole('link', { name: 'Home' })` | `<button>Sign in</button>` | `page.getByRole('button', { name: 'Sign in' })` |
| 2 | Label | `page.getByLabel(text)` | `page.getByLabel('Username')` | `<label>Email <input type="email"></label>` | `page.getByLabel('Email')` |
| 3 | Placeholder | `page.getByPlaceholder(text)` | `page.getByPlaceholder('Search')` | `<input placeholder="name@example.com">` | `page.getByPlaceholder('name@example.com')` |
| 4 | Text | `page.getByText(text)` | `page.getByText('Thank you')` | `<p>Order confirmed</p>` | `page.getByText('Order confirmed')` |
| 5 | Alt text | `page.getByAltText(text)` | `page.getByAltText('Profile photo')` | `<img alt="Company logo" src="logo.png">` | `page.getByAltText('Company logo')` |
| 6 | Title | `page.getByTitle(text)` | `page.getByTitle('Help')` | `<span title="Issues count">25</span>` | `page.getByTitle('Issues count')` |
| 7 | Test id | `page.getByTestId(id)` | `page.getByTestId('login-form')` | `<div data-testid="cart-total">Rs. 499</div>` | `page.getByTestId('cart-total')` |

## 2. Beginner: getByRole for common elements

| # | Locator name | Syntax | Locator example | HTML DOM example | Locator created from this DOM |
| --- | --- | --- | --- | --- | --- |
| 8 | Button | `page.getByRole('button', { name })` | `page.getByRole('button', { name: 'Save' })` | `<button aria-label="Close">X</button>` | `page.getByRole('button', { name: 'Close' })` |
| 9 | Link | `page.getByRole('link', { name })` | `page.getByRole('link', { name: 'Home' })` | `<a href="/docs">Docs</a>` | `page.getByRole('link', { name: 'Docs' })` |
| 10 | Heading | `page.getByRole('heading', { name, level? })` | `page.getByRole('heading', { level: 1 })` | `<h2>Pricing</h2>` | `page.getByRole('heading', { name: 'Pricing', level: 2 })` |
| 11 | Text box | `page.getByRole('textbox', { name })` | `page.getByRole('textbox', { name: 'City' })` | `<label>Full name <input type="text"></label>` | `page.getByRole('textbox', { name: 'Full name' })` |
| 12 | Search box | `page.getByRole('searchbox', { name })` | `page.getByRole('searchbox')` | `<input type="search" aria-label="Find books">` | `page.getByRole('searchbox', { name: 'Find books' })` |
| 13 | Number box | `page.getByRole('spinbutton', { name })` | `page.getByRole('spinbutton', { name: 'Age' })` | `<label>Quantity <input type="number"></label>` | `page.getByRole('spinbutton', { name: 'Quantity' })` |
| 14 | Checkbox | `page.getByRole('checkbox', { name })` | `page.getByRole('checkbox', { name: 'Remember me' })` | `<label><input type="checkbox"> I agree</label>` | `page.getByRole('checkbox', { name: 'I agree' })` |
| 15 | Radio button | `page.getByRole('radio', { name })` | `page.getByRole('radio', { name: 'Yes' })` | `<label><input type="radio" name="pay"> UPI</label>` | `page.getByRole('radio', { name: 'UPI' })` |
| 16 | Dropdown | `page.getByRole('combobox', { name })` | `page.getByRole('combobox', { name: 'Country' })` | `<label>State <select><option>Goa</option></select></label>` | `page.getByRole('combobox', { name: 'State' })` |
| 17 | List item | `page.getByRole('listitem')` | `page.getByRole('listitem').first()` | `<ul><li>Red</li><li>Blue</li></ul>` | `page.getByRole('listitem')  // matches 2` |
| 18 | Table row | `page.getByRole('row', { name })` | `page.getByRole('row', { name: 'Total' })` | `<table><tr><td>Asha</td><td>Admin</td></tr><tr><td>Ravi</td><td>User</td></tr></table>` | `page.getByRole('row', { name: 'Ravi' })` |
| 19 | Table cell | `page.getByRole('cell', { name })` | `page.getByRole('cell', { name: 'Paid' })` | `<table><tr><td>Asha</td><td>Admin</td></tr></table>` | `page.getByRole('cell', { name: 'Admin' })` |
| 20 | Navigation | `page.getByRole('navigation', { name? })` | `page.getByRole('navigation')` | `<nav aria-label="Main"><a href="/">Home</a></nav>` | `page.getByRole('navigation', { name: 'Main' })` |
| 21 | Dialog | `page.getByRole('dialog', { name? })` | `page.getByRole('dialog')` | `<div role="dialog" aria-label="Delete file">Sure?</div>` | `page.getByRole('dialog', { name: 'Delete file' })` |
| 22 | Alert message | `page.getByRole('alert')` | `page.getByRole('alert')` | `<div role="alert">Wrong password</div>` | `page.getByRole('alert')` |

## 3. Intermediate: getByRole states

| # | Locator name | Syntax | Locator example | HTML DOM example | Locator created from this DOM |
| --- | --- | --- | --- | --- | --- |
| 23 | Checked | `getByRole(role, { checked })` | `page.getByRole('radio', { checked: true })` | `<input type="checkbox" checked><input type="checkbox">` | `page.getByRole('checkbox', { checked: true })` |
| 24 | Disabled | `getByRole(role, { disabled })` | `page.getByRole('textbox', { disabled: true })` | `<button disabled>Pay</button><button>Back</button>` | `page.getByRole('button', { disabled: true })` |
| 25 | Expanded | `getByRole(role, { expanded })` | `page.getByRole('button', { expanded: true })` | `<button aria-expanded="false">Menu</button><button>Help</button>` | `page.getByRole('button', { expanded: false })` |
| 26 | Pressed | `getByRole(role, { pressed })` | `page.getByRole('button', { pressed: false })` | `<button aria-pressed="true">Bold</button><button aria-pressed="false">Italic</button>` | `page.getByRole('button', { pressed: true })` |
| 27 | Selected | `getByRole(role, { selected })` | `page.getByRole('option', { selected: true })` | `<div role="tablist"><button role="tab" aria-selected="true">Info</button><button role="tab">Reviews</button></div>` | `page.getByRole('tab', { selected: true })` |
| 28 | Hidden | `getByRole(role, { includeHidden })` | `page.getByRole('dialog', { includeHidden: true })` | `<button style="display:none">Admin</button>` | `page.getByRole('button', { includeHidden: true })` |

## 4. Intermediate: CSS locators

| # | Locator name | Syntax | Locator example | HTML DOM example | Locator created from this DOM |
| --- | --- | --- | --- | --- | --- |
| 29 | Id | `page.locator('#id')` | `page.locator('#email')` | `<div id="cart">2 items</div>` | `page.locator('#cart')` |
| 30 | Class | `page.locator('.class')` | `page.locator('.active')` | `<p class="error big">Required</p>` | `page.locator('.error')` |
| 31 | Tag and class | `page.locator('tag.class')` | `page.locator('li.active')` | `<p class="note">A</p><div class="note">B</div>` | `page.locator('div.note')` |
| 32 | Attribute, exact | `page.locator('[attr="value"]')` | `page.locator('[type="submit"]')` | `<input name="username"><input name="city">` | `page.locator('input[name="username"]')` |
| 33 | Attribute, starts with | `page.locator('[attr^="value"]')` | `page.locator('a[href^="https"]')` | `<div id="user-101">Asha</div><div id="admin-1">Ravi</div>` | `page.locator('[id^="user-"]')` |
| 34 | Attribute, ends with | `page.locator('[attr$="value"]')` | `page.locator('img[src$=".png"]')` | `<a href="/bill.pdf">Bill</a><a href="/home">Home</a>` | `page.locator('a[href$=".pdf"]')` |
| 35 | Attribute, contains | `page.locator('[attr*="value"]')` | `page.locator('[class*="btn"]')` | `<a href="/shop/cart/view">Cart</a><a href="/home">Home</a>` | `page.locator('a[href*="cart"]')` |
| 36 | Descendant | `page.locator('A B')` | `page.locator('form input')` | `<form><div><input></div></form><input>` | `page.locator('form input')` |
| 37 | Direct child | `page.locator('A > B')` | `page.locator('ul > li')` | `<div id="box"><p>One</p><section><p>Two</p></section></div>` | `page.locator('#box > p')` |
| 38 | Next sibling | `page.locator('A + B')` | `page.locator('label + input')` | `<h3>Price</h3><p>Rs. 99</p><p>Tax extra</p>` | `page.locator('h3 + p')` |
| 39 | Nth child (from 1) | `page.locator('tag:nth-child(n)')` | `page.locator('td:nth-child(3)')` | `<ul><li>One</li><li>Two</li></ul>` | `page.locator('li:nth-child(2)')` |
| 40 | Contains text | `page.locator('tag:has-text("text")')` | `page.locator('tr:has-text("Total")')` | `<article>Phone</article><article>Laptop</article>` | `page.locator('article:has-text("Laptop")')` |
| 41 | Exact text | `page.locator('tag:text-is("text")')` | `page.locator('span:text-is("New")')` | `<h3>Phone</h3><h3>Phone case</h3>` | `page.locator('h3:text-is("Phone")')` |
| 42 | Has a child | `page.locator('A:has(B)')` | `page.locator('div:has(> img)')` | `<article>A <b class="sale">Sale</b></article><article>B</article>` | `page.locator('article:has(.sale)')` |
| 43 | Either selector | `page.locator('A, B')` | `page.locator('h1, h2')` | `<button>Go</button><a class="btn" href="#">More</a>` | `page.locator('button, a.btn')  // matches 2` |

## 5. Intermediate: XPath locators

Last resort. XPath depends on page structure and can't see inside shadow DOM.

| # | Locator name | Syntax | Locator example | HTML DOM example | Locator created from this DOM |
| --- | --- | --- | --- | --- | --- |
| 44 | By attribute | `page.locator('//tag[@attr="value"]')` | `page.locator('//a[@href="/home"]')` | `<input id="phone"><input id="fax">` | `page.locator('//input[@id="phone"]')` |
| 45 | By exact text | `page.locator('//tag[text()="text"]')` | `page.locator('//span[text()="New"]')` | `<button>Save</button><button>Save as</button>` | `page.locator('//button[text()="Save"]')` |
| 46 | Contains text | `page.locator('//tag[contains(., "text")]')` | `page.locator('//li[contains(., "Sale")]')` | `<p>Total: Rs. 99</p><p>Tax: Rs. 5</p>` | `page.locator('//p[contains(., "Total")]')` |
| 47 | Parent | `locator.locator('..')` | `page.getByText('Price').locator('..')` | `<div class="field"><label>Phone</label></div>` | `page.getByText('Phone').locator('..')` |
| 48 | Ancestor | `locator.locator('xpath=ancestor::tag')` | `page.getByText('Asha').locator('xpath=ancestor::tr')` | `<form><div><input id="otp"></div></form>` | `page.locator('#otp').locator('xpath=ancestor::form')` |
| 49 | Following sibling | `page.locator('//A/following-sibling::B')` | `page.locator('//dt/following-sibling::dd')` | `<label>Age</label><input id="age">` | `page.locator('//label[text()="Age"]/following-sibling::input')` |

## 6. Intermediate: chaining, filtering and position

| # | Locator name | Syntax | Locator example | HTML DOM example | Locator created from this DOM |
| --- | --- | --- | --- | --- | --- |
| 50 | Chaining | `outer.getByRole(...)` | `page.getByRole('navigation').getByRole('link')` | `<header><button>Search</button></header><main><button>Search</button></main>` | `page.getByRole('main').getByRole('button', { name: 'Search' })` |
| 51 | Filter by text | `locator.filter({ hasText })` | `page.getByRole('row').filter({ hasText: 'Paid' })` | `<ul><li>Pen <button>Add</button></li><li>Book <button>Add</button></li></ul>` | `page.getByRole('listitem').filter({ hasText: 'Book' }).getByRole('button')` |
| 52 | Filter, without text | `locator.filter({ hasNotText })` | `page.getByRole('row').filter({ hasNotText: 'Paid' })` | `<ul><li>Pen</li><li>Book - Sold out</li></ul>` | `page.getByRole('listitem').filter({ hasNotText: 'Sold out' })` |
| 53 | Filter by child | `locator.filter({ has })` | `page.getByRole('row').filter({ has: page.getByRole('checkbox') })` | `<ul><li><h3>Pen</h3></li><li><h3>Book</h3></li></ul>` | `page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Book' }) })` |
| 54 | Filter, without child | `locator.filter({ hasNot })` | `page.getByRole('row').filter({ hasNot: page.getByRole('link') })` | `<ul><li>Pen <button>Add</button></li><li>Book</li></ul>` | `page.getByRole('listitem').filter({ hasNot: page.getByRole('button') })` |
| 55 | First | `locator.first()` | `page.getByRole('link').first()` | `<ol><li>Gold</li><li>Silver</li><li>Bronze</li></ol>` | `page.getByRole('listitem').first()` |
| 56 | Last | `locator.last()` | `page.getByRole('link').last()` | `<ol><li>Gold</li><li>Silver</li><li>Bronze</li></ol>` | `page.getByRole('listitem').last()` |
| 57 | Nth (from 0) | `locator.nth(index)` | `page.getByRole('link').nth(2)` | `<ol><li>Gold</li><li>Silver</li><li>Bronze</li></ol>` | `page.getByRole('listitem').nth(1)  // Silver` |
| 58 | Button in a table row | `rows.filter({ hasText }).getByRole(...)` | `page.getByRole('row').filter({ hasText: 'INV-7' }).getByRole('link')` | `<table><tr><td>Asha</td><td><button>Edit</button></td></tr><tr><td>Ravi</td><td><button>Edit</button></td></tr></table>` | `page.getByRole('row').filter({ hasText: 'Ravi' }).getByRole('button', { name: 'Edit' })` |

## 7. Advanced: combining, visibility, shadow DOM and iframes

| # | Locator name | Syntax | Locator example | HTML DOM example | Locator created from this DOM |
| --- | --- | --- | --- | --- | --- |
| 59 | And (same element) | `a.and(b)` | `page.getByRole('link').and(page.getByTitle('Help'))` | `<button title="Subscribe">Go</button><button title="Cancel">Go</button>` | `page.getByRole('button').and(page.getByTitle('Subscribe'))` |
| 60 | Or (either one) | `a.or(b)` | `page.getByText('Success').or(page.getByText('Failed'))` | `<button>Log out</button>` | `page.getByRole('button', { name: 'Log in' }).or(page.getByRole('button', { name: 'Log out' }))` |
| 61 | Visible only (v1.63+) | `locator.visible()` | `page.getByText('Menu').visible()` | `<button style="display:none">Login</button><button>Login</button>` | `page.locator('button').visible()` |
| 62 | Visible only (v1.51+) | `locator.filter({ visible })` | `page.getByTestId('menu').filter({ visible: true })` | `<button style="display:none">Login</button><button>Login</button>` | `page.locator('button').filter({ visible: true })` |
| 63 | Within each parent (v1.64+) | `inner.within(outer)` | `page.getByRole('cell').nth(0).within(page.getByRole('row'))` | `<table><tr><td>1</td><td>Pen</td></tr><tr><td>2</td><td>Book</td></tr></table>` | `page.getByRole('cell').nth(1).within(page.getByRole('row'))  // matches 2` |
| 64 | Shadow DOM | Same as normal, no extra code | `page.locator('my-app .title')` | `<user-card><template shadowrootmode="open"><button>Follow</button></template></user-card>` | `page.getByRole('button', { name: 'Follow' })` |
| 65 | Iframe | `page.frameLocator(css)` | `page.frameLocator('#chat').getByRole('textbox')` | `<iframe id="pay" srcdoc="<button>Pay now</button>"></iframe>` | `page.frameLocator('#pay').getByRole('button', { name: 'Pay now' })` |
| 66 | Iframe from a locator | `locator.contentFrame()` | `page.getByTitle('Chat').contentFrame().getByRole('textbox')` | `<iframe title="Payment" srcdoc="<button>Pay now</button>"></iframe>` | `page.getByTitle('Payment').contentFrame().getByRole('button')` |
| 67 | Any frame (v1.63+) | `page.frameLocator()` | `page.frameLocator().getByLabel('Card number')` | `<iframe srcdoc="<button>Pay now</button>"></iframe>` | `page.frameLocator().getByRole('button', { name: 'Pay now' })` |
| 68 | Description (v1.53+) | `locator.describe(text)` | `page.locator('.x1').describe('Cart icon')` | `<div class="x9f3"><button>OK</button></div>` | `page.locator('.x9f3 > button').describe('Confirm button')` |
| 69 | Custom test id | Config: `testIdAttribute: 'data-qa'` | `page.getByTestId('menu')` | `<button data-qa="save">Save</button>` | `page.getByTestId('save')  // needs the config` |

## 8. Text matching

| # | Match type | Syntax | Matches | Does not match |
| --- | --- | --- | --- | --- |
| 1 | Contains, ignores case (default) | `getByText('hello')` | `Hello`, `Say HELLO` | `Hi` |
| 2 | Exact, case-sensitive | `getByText('Hello', { exact: true })` | `Hello` | `hello`, `Hello world` |
| 3 | Regex, starts with | `getByText(/^hello/i)` | `Hello`, `hello world` | `Say hello` |
| 4 | Regex, number inside | `getByText(/Order #\d+/)` | `Order #1042` | `Order #` |
| 5 | Test id, always exact | `getByTestId('cart')` | `cart` | `cart-total`, `Cart` |

## 9. Actions

All of these wait for the element, and all need `await`.

| Action | Syntax |
| --- | --- |
| Click, double-click, right-click | `locator.click()`, `locator.dblclick()`, `locator.click({ button: 'right' })` |
| Type into a field | `locator.fill('text')` |
| Type key by key | `locator.pressSequentially('text')` |
| Press a key | `locator.press('Enter')` |
| Clear a field | `locator.clear()` |
| Tick or untick | `locator.check()`, `locator.uncheck()` |
| Choose in a `<select>` | `locator.selectOption('Goa')` |
| Upload a file | `locator.setInputFiles('photo.png')` |
| Hover | `locator.hover()` |
| Drag and drop | `source.dragTo(target)` |
| Read text, value or attribute | `locator.innerText()`, `locator.inputValue()`, `locator.getAttribute('href')` |

## 10. Assertions

These retry until they pass or time out (5 seconds by default).

| Check | Syntax |
| --- | --- |
| Is visible | `await expect(locator).toBeVisible()` |
| Is hidden or not on the page | `await expect(locator).toBeHidden()` |
| Is enabled, disabled or checked | `toBeEnabled()`, `toBeDisabled()`, `toBeChecked()` |
| Exact text, or part of it | `toHaveText('Done')`, `toContainText('Do')` |
| List text in order | `toHaveText(['A', 'B', 'C'])` |
| Number of matches | `toHaveCount(3)` |
| Field value | `toHaveValue('Asha')` |
| Attribute or class | `toHaveAttribute('href', '/home')`, `toContainClass('active')` |

## 11. One-minute rules

| Do | Don't |
| --- | --- |
| Start with `getByRole()` | Start with CSS or XPath |
| Use `filter()` to pick a card or row | Use `.nth(7)` to pick a card or row |
| Use `exact: true` to fix a strictness error | Use `.first()` to hide it |
| `await expect(locator).toBeVisible()` | `waitForTimeout(3000)` |
| Wait with `toHaveCount()` before `all()` | Call `all()` while the list is loading |
| Put `await` on actions and assertions | Put `await` on `page.getByRole(...)` itself |
