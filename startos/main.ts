import { i18n } from './i18n'
import { sdk } from './sdk'
import { postgresContainer, postgresEnv, uiPort } from './utils'
import { primaryUrl } from './primaryUrl'
import { secrets } from './fileModels/secrets'
import { storeJson } from './fileModels/store'
import { engineAddress, isLocalAiEngine, readEngineKey } from './localAi'
import { localAiEngines } from './utils'

const waitForEngine = `
const { OPENAI_COMPATIBLE_BASE_URL: url, OPENAI_COMPATIBLE_API_KEY: key } = process.env
const deadline = Date.now() + 120_000
const ready = () =>
  fetch(url + '/models', {
    headers: key ? { authorization: 'Bearer ' + key } : {},
    signal: AbortSignal.timeout(5_000),
  }).then((r) => r.ok, () => false)
;(async () => {
  if (!url) return
  while (!(await ready())) {
    if (Date.now() > deadline) return console.info('The AI engine is not answering; starting Nod without it.')
    await new Promise((resolve) => setTimeout(resolve, 2_000))
  }
})()
`

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Nod!'))

  const publicUrl = await primaryUrl.bestUsable(effects).const()
  const store = (await secrets.read().const(effects))!
  if (!store.dbPassword)
    throw new Error('The database password is missing from secrets.json.')
  if (!store.authToken || store.authToken.length < 43)
    throw new Error(
      'The auth token is missing from secrets.json (must be at least 43 characters).',
    )

  // Connect Local Services: Nod's managed OpenAI-compatible model server. Absent
  // address or key means absent env (service-to-service.md), never a placeholder.
  const engine = await storeJson.read((s) => s.localAi).const(effects)
  const localAiEnv: Record<string, string> = {}
  if (engine && isLocalAiEngine(engine)) {
    const addr = await engineAddress(effects, engine).const()
    const key = localAiEngines[engine].keyed
      ? await readEngineKey(effects, engine, addr)
      : null
    if (addr && (key || !localAiEngines[engine].keyed)) {
      localAiEnv.LLM_PROVIDER = 'compatible'
      localAiEnv.OPENAI_COMPATIBLE_BASE_URL = `http://${addr}/v1`
      if (key) localAiEnv.OPENAI_COMPATIBLE_API_KEY = key
    }
  }

  // Holds the socket on which the workspace's exec agent takes Nod's
  // `docker exec` calls (docker-shim/).
  const execSocket = {
    volume: sdk.volumes['main'],
    subpath: 'exec',
    mountpoint: '/run/nod-exec',
    readonly: false,
  } as const

  const postgresSub = postgresContainer(effects)

  const browserSub = sdk.SubContainer.of(
    effects,
    { imageId: 'browser' },
    sdk.Mounts.of().mountVolume({
      volume: sdk.volumes['main'],
      subpath: 'browser-data',
      mountpoint: '/data',
      readonly: false,
    }),
    'browser-sub',
  )

  const workspaceSub = sdk.SubContainer.of(
    effects,
    { imageId: 'workspace' },
    sdk.Mounts.of()
      .mountVolume({
        volume: sdk.volumes['main'],
        // Must mirror NOD_DATA_ROOT (/nod-data -> main/app-data): the server's
        // workspace root is app-data/workspaces (validated in providers/docker).
        subpath: 'app-data/workspaces',
        mountpoint: '/workspace',
        readonly: false,
      })
      // Upstream promises the agent that its installs here survive restarts.
      .mountVolume({
        volume: sdk.volumes['main'],
        subpath: 'workspace-tools',
        mountpoint: '/home/node',
        readonly: false,
      })
      .mountVolume(execSocket),
    'workspace-sub',
  )

  const nodSub = sdk.SubContainer.of(
    effects,
    { imageId: 'nod' },
    sdk.Mounts.of()
      .mountVolume({
        volume: sdk.volumes['main'],
        subpath: 'app-data',
        mountpoint: '/nod-data',
        readonly: false,
      })
      .mountVolume({
        volume: sdk.volumes['main'],
        subpath: 'browser-data',
        mountpoint: '/data',
        readonly: false,
      })
      .mountVolume(execSocket),
    'nod-sub',
  )

  const dataSub = sdk.SubContainer.of(
    effects,
    { imageId: 'nod' },
    sdk.Mounts.of()
      .mountVolume({
        volume: sdk.volumes['main'],
        subpath: 'browser-data',
        mountpoint: '/data',
        readonly: false,
      })
      .mountVolume({
        volume: sdk.volumes['main'],
        subpath: 'app-data',
        mountpoint: '/nod-data',
        readonly: false,
      })
      .mountVolume({
        volume: sdk.volumes['main'],
        subpath: 'workspace-tools',
        mountpoint: '/home/node',
        readonly: false,
      }),
    'data-sub',
  )

  const workspaceUser = '1000:1000'

  return sdk.Daemons.of(effects)
    .addDaemon('postgres', {
      subcontainer: postgresSub,
      exec: {
        command: sdk.useEntrypoint(['--listen_addresses=127.0.0.1']),
        env: postgresEnv(store.dbPassword),
      },
      ready: {
        display: i18n('Database'),
        fn: () =>
          sdk.healthCheck.runHealthScript(
            ['pg_isready', '-U', 'nod'],
            postgresSub,
            {
              errorMessage: i18n('The database is not ready'),
            },
          ),
      },
      requires: [],
    })
    .addOneshot('data-ownership', {
      subcontainer: dataSub,
      // Root may chown the volume mountpoints, never their contents.
      exec: {
        fn: async (sub, abort) => {
          await sub.execFail(
            [
              '/usr/bin/chown',
              '-h',
              workspaceUser,
              '/data',
              '/nod-data',
              '/home/node',
            ],
            { user: 'root', abort },
          )
          return {
            command: ['/usr/bin/mkdir', '-p', '/nod-data/workspaces'],
            user: workspaceUser,
          }
        },
      },
      requires: [],
    })
    .addOneshot('workspace-tools', {
      subcontainer: workspaceSub,
      // Tool links that resolve to directories in the workspace survive restarts.
      exec: {
        command: [
          '/bin/sh',
          '-ec',
          `
            for path in /home/node/.local /home/node/.local/bin; do
              if [ -L "$path" ] && [ ! -d "$path" ]; then
                /usr/bin/rm -- "$path"
              fi
            done
            /usr/bin/mkdir -p /home/node/.local/bin
          `,
        ],
        user: workspaceUser,
      },
      requires: ['data-ownership'],
    })
    .addDaemon('workspace', {
      subcontainer: workspaceSub,
      // Root only to build the workspace's network and switch users; every
      // command it runs is unprivileged. A full path, because PATH there
      // includes a folder the AI can write to.
      exec: {
        command: ['/usr/local/bin/node', '/opt/nod-exec/agent.mjs', 'serve'],
        user: 'root',
      },
      ready: {
        display: i18n('Workspace'),
        // From Nod's side: workspace users may not open the exec socket.
        fn: () =>
          sdk.healthCheck.runHealthScript(
            [
              'docker',
              ...'exec -i --user node --workdir /var/tmp nod-workspace'.split(
                ' ',
              ),
              '/usr/bin/python3',
              '-c',
              'pass',
            ],
            nodSub,
            {
              errorMessage: i18n('The workspace is not ready'),
            },
          ),
      },
      requires: ['workspace-tools'],
    })
    .addDaemon('browser', {
      subcontainer: browserSub,
      exec: { command: ['node', '/app/worker.mjs'] },
      ready: {
        display: i18n('Browser'),
        fn: () =>
          sdk.healthCheck.runHealthScript(
            ['test', '-S', '/data/control.sock'],
            browserSub,
            {
              errorMessage: i18n('The browser is not ready'),
            },
          ),
      },
      // The workspace agent loads the firewall the browser runs behind.
      requires: ['data-ownership', 'workspace'],
    })
    .addOneshot('ai-engine', {
      subcontainer: dataSub,
      // Nod checks a managed model server only once, as it starts, so after a
      // server reboot it would miss an engine that is still loading. Bounded:
      // Nod starts without the engine when it stays away.
      exec: {
        command: ['node', '-e', waitForEngine],
        env: localAiEnv,
      },
      requires: [],
    })
    .addDaemon('nod', {
      subcontainer: nodSub,
      exec: {
        command: ['/app/node_modules/.bin/tsx', '/app/src/server/index.ts'],
        cwd: '/app',
        // Shares the workspace's uid, as upstream does, so both can use its
        // files. Group 1500 is Nod's alone: it opens the exec socket and passes
        // the browser's firewall (docker-shim/service.nft).
        user: '1000:1500',
        env: {
          PORT: String(uiPort),
          NOD_HOST: '0.0.0.0',
          NOD_DATA_ROOT: '/nod-data',
          DATABASE_URL: `postgresql://nod:${store.dbPassword}@127.0.0.1:5432/nod`,
          NOD_POSTGRES_PASSWORD: store.dbPassword,
          WORKSPACE_CONTAINER: 'nod-workspace',
          BROWSER_CONTAINER: 'nod-browser',
          NODE_ENV: 'production',
          NOD_ANALYTICS_ENABLED: 'false',
          NOD_AUTH_TOKEN: store.authToken,
          NOD_VAULT_KEY: store.vaultKey,
          ...(publicUrl ? { NOD_PUBLIC_URL: publicUrl } : {}),
          ...localAiEnv,
        },
      },
      ready: {
        display: i18n('Web Interface'),
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, uiPort, {
            successMessage: i18n('The web interface is ready'),
            errorMessage: i18n('The web interface is not ready'),
          }),
      },
      requires: ['postgres', 'browser', 'workspace', 'ai-engine'],
    })
})
