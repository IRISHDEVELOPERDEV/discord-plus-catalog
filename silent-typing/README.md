# Silent Typing (Discord+)

Original MIT plugin for classic Revenge 1.12.x (vendetta-style API).

- Stops your typing indicator from reaching other people: patches the typing action (`startTyping`), drops the local `TYPING_START_LOCAL` flux event, and blocks any raw `POST /channels/{id}/typing` at the REST client.
- Settings: **Hide typing indicator** switch (default ON, saved in plugin storage). Turning it off restores normal behaviour immediately.
- Unloading the plugin removes all patches.

Install URL: `https://raw.githubusercontent.com/IRISHDEVELOPERDEV/discord-plus-catalog/main/silent-typing/`
