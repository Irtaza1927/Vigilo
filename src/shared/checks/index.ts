// the ordered registry of every check vigilo runs. adding a check means adding one file and one line here.

import type { CheckDefinition } from '../types';
import { updatesCheck } from './updates';
import { firewallCheck } from './firewall';
import { bitlockerCheck } from './bitlocker';
import { defenderCheck } from './defender';
import { smbCheck } from './smb';
import { accountsCheck } from './accounts';
import { startupCheck } from './startup';
import { rdpCheck } from './rdp';
import { uacCheck } from './uac';

export const CHECKS: readonly CheckDefinition[] = Object.freeze([
  updatesCheck,
  firewallCheck,
  bitlockerCheck,
  defenderCheck,
  smbCheck,
  accountsCheck,
  startupCheck,
  rdpCheck,
  uacCheck,
]);
