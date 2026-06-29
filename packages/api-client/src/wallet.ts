import { api } from './client';
import type { Wallet, Transaction, CreditPackage, PurchaseIntent } from './types';

export async function getWallet(): Promise<Wallet> {
  return (await api.get('/wallet')) as Wallet;
}

export async function getCreditPackages(): Promise<CreditPackage[]> {
  return (await api.get('/wallet/packages')) as CreditPackage[];
}

export async function getTransactions(): Promise<Transaction[]> {
  return (await api.get('/wallet/transactions')) as Transaction[];
}

export async function createPurchaseIntent(
  packageId: string,
): Promise<PurchaseIntent> {
  return (await api.post('/wallet/purchase', { packageId })) as PurchaseIntent;
}

export async function simulatePurchase(packageId: string): Promise<Wallet> {
  return (await api.post('/wallet/simulate', { packageId })) as Wallet;
}
