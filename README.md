# Chess Reborn Online (first version)
Online Grand Battle with a server that validates every action.

## 1. Supabase
1. Create a project at supabase.com.
2. SQL Editor: paste and run `supabase/schema.sql` once.
3. Authentication > URL Configuration: set Site URL to your game's address.
4. Authentication > Providers: keep Email on. For Google, add a Google OAuth client ID and secret (optional).
5. Copy the project URL, the anon (publishable) key and the service_role (secret) key from the API settings.

Supabase's built-in email sender is tightly rate-limited; add your own SMTP provider before inviting the public.

## 2. GitHub
Create a repository and upload this folder.

## 3. Host (Render or Railway)
The server keeps live matches in memory, so it needs an always-running process, one instance only.
New Web Service from the repository. Build: `npm install`. Start: `npm start`.
Environment variables: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
Never put the service_role key in the repository or the browser. Pushes to GitHub redeploy automatically.

## 4. Check before sharing
- Two accounts on two devices: create a room, join it, make moves on both.
- Turn off one device's network and restore it.
- Finish a match of 20+ moves and check the profile and history.

## Limits
- A server restart or redeploy ends live matches.
- Turn limit 90 s; it keeps running while a player is disconnected.
- Not built yet: rematch, avatars, achievements, level rewards, spending coins, favourites, level-up animation, opponent profile and VS screen, custom room settings beyond formation and battlefield, online classic mode.
