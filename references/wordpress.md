# WordPress

Detected by `wp-config.php`, `wp-content/` or a theme `style.css`, or by
`/wp-content/` in the served page. The OKConsent plugin for WordPress is in
review at WordPress.org. Until it is listed, **the script goes in by hand**, as
below, and scripts and embeds that need consent need PHP filters (below).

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
}, PHP_INT_MIN); // the earliest priority: before everything else printed in wp_head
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
- The manual install sends no signal to the WP Consent API; do not wire
  anything to it by hand.

## Scripts and embeds WordPress prints

The manual install only prints our script. It changes nothing WordPress prints
on the server, so the browser requests these before consent, as plain page
markup, when their service needs consent:

- the scripts WordPress enqueues (`wp_enqueue_script`): add a
  `script_loader_tag` filter that writes their tags in the explicit markup;
- the frames of the embeds WordPress builds through oEmbed (the Embed block, an
  address on its own line, the `[embed]` shortcode): add an
  `embed_oembed_html` filter that writes their `<iframe>` in the explicit
  markup;
- any other tag a theme template, a page builder, a shortcode or a "header and
  footer scripts" plugin prints (`<script src>`, `<iframe>`, `<img>`,
  `<link rel="stylesheet">`): change it by hand where it is written, in the
  theme or in the plugin's or builder's settings (SKILL.md, step 5).

The explicit markup is the CLI page's table. The filters are PHP: put them in
the must-use plugin above, or in a code plugin that runs PHP; a plugin that
only adds header code cannot do it. `verify` names each host still requested.

## Other cookie banners

Other cookie banners on WordPress are plugins: `cookie-law-info` (CookieYes),
`complianz-gdpr`, `complianz-gdpr-premium`, `borlabs-cookie`, `cookiebot`,
`consent-manager`, `iubenda-cookie-law-solution`, `uk-cookie-consent`
(Termly). `scan` reports them as `consent-tool-installed`; in a repository they
sit under `wp-content/plugins` (also `public/wp-content/plugins`,
`web/app/plugins`).

Order: our script live and verified on the page first, then removal, **with the
owner's approval**, no earlier:

1. Before you deactivate it, see what it holds back: the scripts its cookie
   blocker rewrites to `type="text/plain"` in the served page, and its
   shortcodes on pages (`[cmplz-cookies]`, `[cookie_declaration]`). Once it is
   gone, those scripts run as written, before consent: write each one in the
   explicit markup where it is written (the filters and places above), or
   delete it if the site no longer needs it. Replace the shortcodes; the
   banner's own cookie declaration or policy page goes with it, so tell the
   owner first.
2. Deactivate it on the live site: Plugins > Installed Plugins, or
   `wp plugin deactivate <slug>`; then delete it there (`wp plugin delete
   <slug>`). In a repository, also delete its folder and put the change live:
   deleting the folder in the repository does not deactivate the plugin on the
   live site.
3. A banner added as code instead of a plugin sits in `header.php`, the
   theme options, or a "header and footer scripts" plugin.
4. Empty all caches, then verify again.

## Verify

The change is live as soon as the file or the code is saved. `check-install.mjs`,
then `verify-report.mjs --site <id> --url https://<host>/`, from outside any login or
maintenance page.
