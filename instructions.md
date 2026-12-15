# Nod

Nod is a personal AI agent you chat with in your browser, using the AI model you choose.
It can run commands, work with files and browse the web for you.

## Documentation

- [Nod documentation](https://nod.n8n.io/docs/) — using Nod, connecting models and apps.

## What you get on StartOS

- A **Web Interface** that you sign in to with a link or token from the **Connect to Nod**
  action.
- Nod's database, settings and files, kept on your server and included in StartOS backups.
- A private workspace and web browser for Nod. They can reach the internet, but not your home
  network or the other services on your server.

## Getting set up

1. After install, run the **Connect to Nod** task. Nod won't start until you do.
2. Run the **Set Primary URL** task and choose the address you will use for Nod. Nod only
   answers on that address; other addresses show "This host is not permitted." To connect
   apps like Gmail or Google Calendar, pick a `.local` or domain address, not an IP.
3. Run **Connect to Nod** again whenever you need the link. Open the **Sign-in Link** (or scan
   its QR code on your phone) to sign in. If the link doesn't work, paste the
   **Authentication Token** on Nod's sign-in page.
4. In Nod, open **Settings → Models** and connect an AI provider or key, or use an AI engine
   on this server (below).

## Use an AI engine on this server

Run **Connect Local Services** and pick Ollama, llama.cpp or Strata. Nod restarts, and the engine's
models show up in **Settings → Models**. The engine must be installed and running; StartOS
tells you if it isn't. Pick **None** to stop using it.

When Nod starts, it waits up to two minutes for the engine. If the model still shows as
disconnected, restart Nod once the engine is running.

## Connect n8n on this server

Run **Connect n8n** to get n8n's address. In Nod, open **Apps → n8n**, paste that address,
and add a token from **Settings → Instance-level MCP** in n8n.

## Good to know

- Running **Connect to Nod** again shows the same link and doesn't sign anyone out.
- **Reset Auth Token** makes a new token and signs out every browser. Use it if the link
  or token may have leaked.
- Changing the primary URL restarts Nod; sign in again at the new address.
- The sites Nod browses and downloads from see your server's address. If you publish Nod
  through a tunnel to keep your home IP private, send its outbound traffic through that
  tunnel too. If you use the tunnel for another reason, there is nothing to change.
