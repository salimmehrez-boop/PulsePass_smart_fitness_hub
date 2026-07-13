import { create } from 'zustand';
import type { Wallet } from '@pulsepass/api-client';

interface WalletState {
  balance: number;
  employerBalance: number;
  employeeBalance: number;
  promotionalBalance: number;
  setBalance: (balance: number) => void;
  setWallet: (wallet: Wallet) => void;
}

export const useWalletStore = create<WalletState>(set => ({
  balance: 0,
  employerBalance: 0,
  employeeBalance: 0,
  promotionalBalance: 0,
  setBalance: balance => set({ balance }),
  setWallet: wallet => set(wallet),
}));
