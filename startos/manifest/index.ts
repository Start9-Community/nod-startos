import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'nod',
  title: 'Nod',
  license: 'Apache-2.0',
  packageRepo: 'https://github.com/Start9-Community/nod-startos',
  upstreamRepo: 'https://github.com/n8n-io/nod',
  marketingUrl: 'https://nod.n8n.io',
  donationUrl: null,
  description: { short, long },
  volumes: ['main', 'postgres', 'startos'],
  images: {
    nod: {
      source: {
        dockerBuild: { workdir: '.', dockerfile: 'Dockerfile.server' },
      },
      arch: ['x86_64'],
    },
    browser: {
      source: {
        dockerBuild: { workdir: '.', dockerfile: 'Dockerfile.browser' },
      },
      arch: ['x86_64'],
    },
    workspace: {
      source: {
        dockerBuild: { workdir: '.', dockerfile: 'Dockerfile.workspace' },
      },
      arch: ['x86_64'],
    },
    postgres: {
      source: { dockerTag: 'postgres:17-alpine' },
      arch: ['x86_64'],
    },
  },
})
