# Privacy policy: Hover Translate

Last updated: 26 November 2026

The Chrome Web Store requires a privacy policy at a public URL. This file's address in the
repository serves that purpose.

## What is sent, and when

Nothing leaves your browser until you press the trigger key. There is no background scanning, no
telemetry, no analytics and no crash reporting.

When you hover a block of text and press the trigger key, the text of that one block is sent to the
translation provider you have chosen, so that it can be translated. Nothing else about the page is
sent: not the URL, not the page title, not any other part of the page, and no identifier of you or
your browser.

The text is sent to whichever of these you have enabled, in your chosen order:

| Provider | Endpoint | Their privacy policy |
| --- | --- | --- |
| Google | `translate-pa.googleapis.com`, `translate.googleapis.com` | https://policies.google.com/privacy |
| Alibaba | `translate.alibaba.com` | https://rule.alibaba.com/rule/detail/2034.htm |
| MyMemory | `api.mymemory.translated.net` | https://mymemory.translated.net/doc/privacy.php |

If you add a provider of your own on the settings page (any OpenAI-compatible API), the text goes to
the URL you entered, along with the API key you entered for it. Which service that is, and its
policy, is your choice.

Once the text reaches a provider it is subject to that provider's own policy, which is linked above.
Note that MyMemory is a shared translation memory: text sent to it may be retained and reused in
their public corpus. It is last in the default order for that reason. You can remove any provider
from the list on the extension's settings page.

## What is stored

Two things, both local to your browser:

- **Your settings**, in Chrome's extension storage: target language, display mode, provider order,
  trigger key, notice position and the loading delay. These sync through your Chrome profile if you
  have Chrome Sync enabled, exactly like any other extension setting.
- **Providers you added yourself**, if any: their name, URL, model, parameters and API key. These are
  kept in the extension's local storage only, are never synced, and are not readable by web pages.
- **A short-lived cache** of recent translations, held in memory only so that repeating the same
  block does not send a second request. It is discarded when the page is closed.

## What is not done

- No personal data is collected.
- Nothing is sold or shared with anyone beyond the translation provider you selected.
- No advertising, profiling, tracking or fingerprinting.
- No account, no login, no server operated by this extension.
- Browsing history is never read, recorded or transmitted.

## Permissions

- `storage` holds your settings, nothing else.
- The host permissions are the translation endpoints listed above. Further hosts are only reachable
  if you grant them: all sites when you turn on image translation, or the one host of a provider you
  add yourself, asked for when you save it.
- The content script runs on the pages you visit because translation happens in place on the page you
  are reading. It stays inert until you press the trigger key.

## Contact

Questions about this policy can be raised on the extension's support page in the Chrome Web Store.
