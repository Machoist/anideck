# Product rules

Read before changing the affected product behavior. These are existing requirements, not requests for additional features.

- AniDeck profiles and external trackers are optional. First-run tracking selection leads to AniDeck profile creation, existing-key sign-in, or Skip for now. A handle is public identity; the private account/recovery key authenticates the account.
- Customization belongs in Profile; account recovery and connections belong in Settings > Account. Preserve rich About me, avatar/banner guidance, optional time zone and the favorites shelf.
- Jellyfin connects only through Settings > Account. Keep library browsing, metadata, playback and progress scoped to Jellyfin. Catalog search, tracking, recommendations and Social do not read private Jellyfin titles or activity.
- Local-list import must preview changes and preserve the local list and existing destination entries by default. Explicit reviewed progress updates may advance episodes when rewatch state matches (list statuses may differ), without changing destination scores or statuses. Keep provider IDs/mapping exact; avoid silently overwriting destination progress or ratings.
- Social contains Messages, Friends, Requests and Settings. Preserve recipient consent, privacy, block rules and permission checks on the server as well as the client. Accepting a message request does not create a friendship or grant private watcher-card access.
- Watch invitations save a plan; do not describe them as synchronized playback. Notification preferences must affect actual delivery, not just toggle appearance.
- Home/Back controls belong to the page and scroll away naturally. Preserve responsive layouts, contained opaque shuffle cards, matching shuffle/reveal dimensions and reduced-motion behavior.
- TV branding uses the centered wordmark. Same-tab refresh must preserve valid pairing; closed pairing must not regenerate a code simply on refresh. Keep lifecycle/security checks intact.
- Preserve the compatibility app ID and existing settings/session storage names. Do not rename them as cosmetic cleanup.

- Release notifications check public stable GitHub releases. Installed Windows and signed macOS builds offer a user-initiated in-app download and restart when their platform’s update feed is available. Packaged test builds discover stable releases and can open the release page for manual installation. Development builds check manually. The upper-right notice defers during playback, dialogs and setup. Dismissal applies to the displayed version, and About still offers the update.

- Catalog presence does not establish streaming availability. Remote title pages show episode cards and Play only for episodes actually listed on the selected streaming server; distinguish checking, no match and service failure. Preserve metadata, tracking and discussions for unavailable titles. Do not fabricate episode grids or player drawers from catalog totals.

- Filler classification is optional metadata, separate from provider availability. Display a label only for verified pure filler; Hide filler preserves anime-canon, mixed, recap and unknown episodes. Keep preferences per title, original numbers, tracker totals/progress and Play Next unchanged. Binary catalog flags alone do not establish pure filler; require verified guide identity/numbering. Never infer filler from missing artwork or episode gaps.
- Discord playback sharing is opt-in/off by default, with native sender/configuration/privacy validation. Exclude private Jellyfin and TV receiver activity; never send account keys, media URLs or private server addresses. Clear/revoke on stop, sign-out, opt-out and lifecycle loss. Automated smoke profiles must never publish real activity; actual profile publication requires explicit opt-in acceptance.
