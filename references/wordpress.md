# WordPress

Detected by `wp-config.php`, `wp-content/` or a theme `style.css`, or by
`/wp-content/` in the served page. The WordPress plugin (wordpress.org) comes
later; **today the script goes in by hand**, and it works.

## Install

This creates or links the site and prints its `siteId` and the code:

```sh
node scripts/site.mjs --domain <host>
```

Preferred, if you can write files on the server (SSH, SFTP, a repo that deploys
`wp-content`): a must-use plugin that prints the script first in `wp_head`.
It survives theme changes and updates and cannot be deactivated from the
Plugins screen by accident.

`wp-content/mu-plugins/okconsent.php`:

```php
<?php
/** Plugin Name: OKConsent script */
add_action('wp_head', function () {
    echo '<script src="https://…/s/<site-id>.js"></script>' . "\n";
}, 0); // priority 0: before everything else printed in wp_head
```

Without file access: a "header scripts" plugin (WPCode and similar) with the
code as **site-wide header** at the lowest priority/number the plugin
allows; or, in a classic theme, `header.php` (child theme) directly after
`<head>`. A block theme has no `header.php`: use the plugin.

On WordPress.com the same plugin route applies: WordPress.com documents adding
header code with the free Insert Headers and Footers plugin by WPCode
(Code Snippets > Header & Footer, paste into the Header box, Save Changes) on its
Personal, Premium, Business and Commerce plans. Its page on custom code ties
JavaScript to plugin-enabled plans with hosting features activated; if the
owner is on another plan, say so and stop.

WordPress documentation:

- [`wp_head`](https://developer.wordpress.org/reference/functions/wp_head/)
  — "Prints scripts or data in the head tag on the front end."
- [`add_action`](https://developer.wordpress.org/reference/functions/add_action/)
  — priority: "Lower numbers correspond with earlier execution… Default: 10".
  WordPress does not guarantee a first position; the check below decides.
- [Adding code to headers (WordPress.com)](https://wordpress.com/support/adding-code-to-headers/)
  — the WPCode route and the plans above.

## Rules for WordPress

- Check the result: `node scripts/check-install.mjs https://<host>/ --site <id>`.
  Elements other than `meta`, `title` and `base` before the script mean a theme
  or plugin prints early (for example a theme that echoes before `wp_head()`).
- **Cache and optimization plugins** (WP Rocket, Autoptimize, LiteSpeed,
  W3 Total Cache, Perfmatters, Cloudflare Rocket Loader) combine, defer or delay
  scripts. Exclude the script URL from minify/combine/defer/"delay JS" and from
  Rocket Loader, then empty the page cache. This is the most common failure.
- Do not load the script through Google Tag Manager or a plugin that injects
  scripts from JavaScript.
- Multisite: one site per domain; add the code per site.
- Consent plugins that integrate with the WP Consent API come later with the
  official plugin; do not wire anything to it by hand now.

## Tags the plugin does not reach

The plugin rewrites the scripts WordPress enqueues, and the frames of the embeds
WordPress builds through oEmbed (the Embed block, an address on its own line, the
`[embed]` shortcode), into the explicit markup, so the browser requests nothing
for them before consent. Any other tag a theme template, a page builder, a
shortcode or a "header and footer scripts" plugin prints
(`<script src>`, `<iframe>`, `<img>`, `<link rel="stylesheet">` of a service that
needs consent) is plain page markup that the browser fetches early. In a theme in
a repository `init` converts it; otherwise convert it by hand (SKILL.md, "Tags
`init` cannot reach"). `verify` names each host still requested.

## Other cookie banners

Other cookie banners on WordPress are plugins: `cookie-law-info` (CookieYes),
`complianz-gdpr`, `complianz-gdpr-premium`, `borlabs-cookie`, `cookiebot`,
`consent-manager`, `iubenda-cookie-law-solution`, `uk-cookie-consent`
(Termly). `init` finds those under `wp-content/plugins` (also
`public/wp-content/plugins`, `web/app/plugins`) in a repository; on a live site
`scan` reports them as `consent-tool-installed`.

Order: our script live and verified on the page first, then removal, **with the
owner's approval**, no earlier:

1. Repository: `remove-tools` deletes the plugin folder after approval.
2. Live site, no repository: `wp plugin deactivate <slug>` then
   `wp plugin delete <slug>` or Plugins > Installed Plugins, after approval.
3. A banner added as code instead of a plugin sits in `header.php`, the
   theme options, or a "header and footer scripts" plugin.
4. Remove their shortcodes from pages (`[cmplz-cookies]`, `[cookie_declaration]`),
   switch off the cookie-blocker feature of the plugin (it rewrites scripts to
   `type="text/plain"`), empty all caches. A cookie banner's own cookie
   declaration or policy page disappears with it: tell the owner before removal.

## Verify

The change is live as soon as the file or the code is saved. `check-install.mjs`,
then `verify-report.mjs --url https://<host>/`, from outside any login or
maintenance page.
