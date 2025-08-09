# whole-hog-messaging-frontend

A webpack-based React application intended for embedding inside the [`whole-hog-messaging`](https://github.com/smplejohn/whole-hog-messaging) WordPress plugin. This repository builds the app and automates copying the output into the plugin repo.

---

## Prerequisites

* **Node.js** v18.18.0
  I recommend using [nvm](https://github.com/nvm-sh/nvm) to manage and switch Node versions.
  This version is enforced via the `engines.node` field in `package.json`. To bump it, update that field.

---

## Environment Variables

1. Copy or rename the sample:

   ```bash
   cp .env-sample .env
   ```
2. Edit `.env` and set:

   * `WHOLE_HOG_MESSAGING_PLUGIN_DIRPATH`
     Absolute path to the **root** of the **whole-hog-messaging** plugin repository. Used by the deploy script to locate and copy built assets.
   * `WHOLE_HOG_API_SERVER_PROXY_ADDRESS`
     URL of a running WordPress installation (local or remote) for REST API proxying during development.

---

## Development

Install dependencies:

```bash
npm install
```

Start the development server and API proxy:

```bash
npm run dev
```

* **App** served at: `http://localhost:3000`
* **API proxy** on port: `5045`
  Make sure both ports are available.

---

## Deployment

Build the app and copy it into the plugin repo in one step:

```bash
npm run deploy
```

No separate build command is needed—`npm run deploy` handles it all.

---

## Plugin Configuration (in `whole-hog-messaging` repo)

In your plugin repository (`whole-hog-messaging`), edit the file `includes/config.php` to define your categories:

```php
// Define available categories
define('WH_CATEGORIES', [
    'general' => 'General Inquiry|GEN',
    'sales'   => 'Sales Question|SLS',
    'support' => 'Support Request|SUP',
    'urgent'  => 'Urgent Issue|URG',
]);
```

* **Only** real categories go here. Special categories like `ALL` are managed by the app.
* Use the `Long Name|SHORT` format.
  If you omit `|SHORT`, the app will default to uppercase initials of the long name—though explicit codes are recommended.
