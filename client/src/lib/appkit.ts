import { createAppKit } from '@reown/appkit/react'
import { SolanaAdapter } from '@reown/appkit-adapter-solana/react'
import { solanaDevnet, type AppKitNetwork } from '@reown/appkit/networks'

const projectId = import.meta.env.VITE_REOWN_PROJECT_ID as string | undefined

if (!projectId) {
  throw new Error('Missing VITE_REOWN_PROJECT_ID. Create a project at https://dashboard.reown.com and add the ID to .env')
}

const metadata = {
  name: 'Draft Duel',
  description: 'Draft real tokens against other players.',
  url: window.location.origin,
  icons: [`${window.location.origin}/favicon.svg`],
}

const solanaAdapter = new SolanaAdapter()

/** Reown AppKit singleton: Solana wallet + email/social login (embedded wallets). */
export const appKit = createAppKit({
  adapters: [solanaAdapter],
  // Cast works around a viem type mismatch between appkit and the installed viem version.
  networks: [solanaDevnet as unknown as AppKitNetwork],
  projectId,
  metadata,
  features: {
    analytics: true,
    email: true,
    socials: ['google', 'x', 'discord', 'apple', 'github', 'farcaster'],
    emailShowWallets: true,
  },
  allWallets: 'SHOW',
  themeMode: 'dark',
})
