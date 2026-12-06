# Installation and update recovery

## Updating the installed Windows app

Close AniDeck, including any remaining AniDeck process shown in Task Manager, then run the downloaded AniDeck installer again. Reinstalling the app and launching the source Development app are different workflows; a source edit does not update an installed build.

Keep the installer file until the update succeeds. If Windows reports that a file is in use, finish closing AniDeck and retry the same installer. Do not delete the app-data directory to repair an installation.

## A command-line operation stops without changing the installation

AniDeck's guarded installers refuse the `--delete-app-data` option. That is intentional: the operation stops before its install/uninstall section rather than erasing local data. Remove that option and rerun the ordinary operation. Direct guarded execution returns code 2 for this refusal; the stock outer uninstaller relaunch can return 0 even when its child refuses, so an exit code alone does not prove uninstall completed.

For a normal uninstall, use Windows Settings → Apps → Installed apps → AniDeck → Uninstall. Guarded uninstallers retain app data for a later reinstall. This protection does not retrofit an older, already installed stock uninstaller; the engineering acceptance report records that limitation.

## Development app

Use the project's `Start-AniDeck-Development.cmd` or the AniDeck Development desktop shortcut. The project needs its Node/Electron dependencies; the released Windows application does not require Node.js. Exit and reopen Development after source changes. Its separate profile does not replace the installed app's profile.

## Support details

Record the exact error, installer filename, launch method (Windows Settings, downloaded installer, or Development), and version/build from Settings → About if the app opens. Do not include recovery keys, access tokens or private library addresses.

Engineering evidence and remaining interactive refusal/retry acceptance are in [the Windows VM report](audits/RETENTION-VM-ACCEPTANCE.md). The installer policy has no data-deletion or migration feature.

## Corrected installer failure handling

The source correction and unpublished 1.0.2 test installer now return exit 2 for failed previous-version removal without blocking silent installation on a dialog. Interactive failure explains that the previous installation could not be removed. Existing downloaded/installed builds are unchanged until a new installer is delivered. [Verification](audits/INSTALLER-FAILURE-RECOVERY.md).
