# Bloop

A browser desktop built with Next.js App Router, React and strict TypeScript.

Use Node.js 22 (`nvm use`). Run `npm ci` and `npm run dev` from this directory. Use `npm run typecheck` and `npm run build` before releasing. Run `npm start` to preview a build. Both commands use http://127.0.0.1:3091/. Reuse the running development server for live updates. Stop it with Ctrl+C before switching modes.

## Styling and animation

Use Tailwind CSS 4 utility classes in the component that renders each element. The PostCSS plugin is configured in postcss.config.mjs. src/app/globals.css contains the Tailwind import, shared color tokens, base rules, responsive variants and reusable utilities such as `frosted`, `field` and `primary`.

- Use `bg-panel text-ink` for themed surfaces. Use `light:` and `solid:` for light mode and reduced transparency overrides.
- Use `compact:` for widths up to 680px or heights up to 510px. Use `short:` for heights up to 510px. Settings switches layouts using a container query so resizing a window also works.
- Keep CSS classes complete in the source so Tailwind can detect them. Coordinates, selected images and pointer-dependent transforms are calculated at runtime.
- Import Motion components from `motion/react`. The shared `useMotion()` hook in src/desktop/useMotion.ts returns `reveal` for panels and `instant` for custom animations. Both respect Bloop and OS motion preferences.

## Spotlight and Launchpad

Use the magnifying glass or ⌘K / Ctrl+K for Spotlight. Use the grid in the dock, Apps → Launchpad, or ⌘⇧K / Ctrl+Shift+K for Launchpad. Some browsers reserve shortcuts, so the buttons are always available.

Launchpad has Apps and Settings views. Typing in either view searches both. Use the arrow keys to navigate, Enter to open a result and Escape to dismiss. When editing a Launchpad query, Alt+Left and Alt+Right move between columns. Search is local. The catalog reads the app registry and the Settings sections. Add synonyms to src/desktop/catalog.ts.

## Adding an app

1. Create a component in src/apps. Keep its state local. Use the active prop to release hardware resources when minimized.
2. Put its SVG in public/assets and add its title, icon basename and Content component in src/apps/registry.tsx. The dock reads the registry automatically.
3. For a pinned desktop shortcut, add a shortcut call in src/desktop/Desktop.tsx.
4. Check narrow screens, keyboard controls, minimize and restore, and closing and reopening.

Desktop manages focus order. System owns per-user preferences including wallpaper. Window handles pointer dragging and the shared title bar. Minimizing retains component state. Closing unmounts the app. Window.tsx uses the compact variant to fit windows to the workspace on small screens.

Camera requires localhost or HTTPS and browser permission. Photos stay in memory until downloaded or discarded. Spotify and YouTube use external embeds.

## Bloop accounts

Without configuration the desktop starts as a guest. Profile name, avatar and desktop preferences are stored in this browser. Guest profiles are separate from accounts. After configuration, visitors can sign in or continue as guests. This is a public desktop, not an access gate for private resources.

1. Create a Supabase project. In the project Connect dialog, copy the project URL and **publishable** key. Copy .env.example to .env.local and fill in both NEXT_PUBLIC values. Never put a service role key or Google secret in Bloop.
2. In Authentication → URL Configuration, set Site URL to your app origin. Allow the exact callback URL including the trailing slash, e.g. http://127.0.0.1:3091/ for local development and preview. Add your production HTTPS URL when deploying.
3. Enable Email and new user signups. In Authentication → Email Templates → Magic Link, include the numeric token in the message body, e.g. “Your Bloop sign-in code is {{ .Token }}”. Use a code instead of a confirmation link. Configure custom SMTP before sending to public users. Check rate limits and OTP expiration.
4. In Google Cloud, configure the consent screen, add test users while testing, and create a Web application OAuth client. Add your app origin to authorized JavaScript origins. Use the exact callback URL shown by Supabase’s Google provider as the authorized redirect URI (normally https://PROJECT_REF.supabase.co/auth/v1/callback). Enable Google in Supabase and paste the Google client ID and secret there only.
5. Restart npm run dev, or rebuild with npm run build before npm start. Public environment variables are baked into the client bundle.
6. Test a new address, an incorrect code, a valid code, and a returning account. Test Google in the same browser that started the flow. Edit the name and avatar in System Settings → Account, reload, sign out and sign back in. Profile changes use Supabase Auth user metadata. Apply the preferences migration below before testing sync.

References: [Email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless) · [Google OAuth](https://supabase.com/docs/guides/auth/social-login/auth-google)


## Lock screen and preference sync

Run supabase/migrations/202612190001_preferences.sql once in the Supabase SQL editor for this project. The table uses row-level security and one row per setting per user. No Storage bucket, public file URL or service role key is required.

Open Bloop → Lock Screen. Guests unlock with Enter or a click. Signed-in users request a code by email, including users who originally signed in with Google. This feature relies on the email OTP template above. Locking hides the desktop and stops camera capture, but the browser still holds an authenticated session. Sign out on shared devices. The overlay is a privacy feature, not an OS security boundary.

In System Settings → Account choose a JPEG, PNG or WebP up to 10 MB. Check the centered square preview and save. Only the 320 × 320 JPEG thumbnail is retained. Removing a photo or choosing a preset and saving replaces it. Guest data stays in local browser storage.

Signed-in users sync the photo, wallpaper, brightness, appearance, motion, transparency, icons, magnification and clock preferences. Name and preset avatar use Auth metadata. The app queues pending edits in browser storage by user ID, uploads after a short delay, and refreshes on focus, reconnect and every 30 seconds while visible. The last successful write to each preference wins. Check the sync status in Account before switching devices. Window and dock positions remain session-local.

Test with two separate browser profiles. Sign into the same account in both, save a photo and change wallpaper in one, then refocus the other. Verify the sync status and lock screen. Sign out and use a different account to check isolation.

## Notification Center and widgets

Click the menu-bar clock to see notifications, or open Bloop → Edit Widgets. Toggle Clock, Calendar, Reminders and Focus Timer using the buttons under the previews. Choose Done and drag a widget’s top grip onto a free cell or another widget. With keyboard focus on the grip, the arrow keys move the widget. To remove a widget, use Edit Widgets again.

The calendar arrows change the month. Click its month label to return to today. Focus Timer offers 5, 15 and 25 minutes. Reminders use local time. Completed timers and due reminders generate in-app alerts. If Bloop is closed, missed alerts appear on return. Notifications are kept on this device, with up to 40 history items. Widget positions, pending reminders, and timer state are saved in browser storage per account or guest, independently of Supabase preferences.

## Netlify hosting

Netlify uses Node 22 and sets BLOOP_STATIC_EXPORT=true to export the browser app to out/. This includes index.html, Next.js bundles and public assets. Static hosting serves original images directly. Local development and npm start retain the normal Next.js server. Revisit the hosting configuration before adding server routes or server-only authentication.
