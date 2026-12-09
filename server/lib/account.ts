import { ConflictError, getObject, putObject } from './store';

/**
 * Compte administrateur : stocké dans le store PRIVÉ, jamais dans le code,
 * jamais dans le navigateur. Le mot de passe n'est conservé que sous forme de hash.
 */
const ACCOUNT_PATH = 'admin/account.json';

export interface AdminAccount {
  username: string;
  passwordHash: string;
  createdAt: string;
}

export async function getAccount(): Promise<AdminAccount | null> {
  const obj = await getObject('private', ACCOUNT_PATH, true);
  if (!obj) return null;
  try {
    return JSON.parse(obj.body.toString('utf8')) as AdminAccount;
  } catch {
    throw new Error('Fichier de compte administrateur illisible.');
  }
}

/** Écriture conditionnelle : échoue si un compte existe déjà (protection contre les courses). */
export async function createAccount(account: AdminAccount): Promise<void> {
  try {
    await putObject('private', ACCOUNT_PATH, Buffer.from(JSON.stringify(account), 'utf8'), {
      contentType: 'application/json',
      allowOverwrite: false,
    });
  } catch (err) {
    if (err instanceof ConflictError) throw err;
    throw err;
  }
}
