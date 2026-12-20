// attack path engine: chains failed checks into realistic attacker stories mapped to mitre att&ck.
// a path only appears when every check it depends on is failing or warning, so it is never speculative.

import type { AttackPath, Finding } from '../types';

/** a rule describing one attack path and the checks that must be weak for it to apply. */
export interface PathRule extends AttackPath {
  requires: string[];
}

const RULES: PathRule[] = [
  {
    id: 'network-worm',
    title: 'Network Worm Outbreak',
    story: 'A worm on the same network finds your PC through the open firewall and breaks in over SMBv1, with no click from you, then copies itself onward.',
    impact: 'Ransomware can encrypt your files within minutes.',
    requires: ['smb', 'firewall'],
    checkIds: ['firewall', 'smb'],
    steps: [
      { id: 'T1046', name: 'Network Service Discovery', tactic: 'Discovery' },
      { id: 'T1210', name: 'Exploitation of Remote Services', tactic: 'Lateral Movement' },
      { id: 'T1570', name: 'Lateral Tool Transfer', tactic: 'Lateral Movement' },
      { id: 'T1486', name: 'Data Encrypted for Impact', tactic: 'Impact' },
    ],
  },
  {
    id: 'rdp-takeover',
    title: 'Remote Desktop Takeover',
    story: 'Bots find Remote Desktop open and guess passwords without limit because there is no lockout. Once in, they control the PC as if they were sitting at it.',
    impact: 'Full remote control of the machine and its accounts.',
    requires: ['rdp', 'accounts'],
    checkIds: ['rdp', 'accounts'],
    steps: [
      { id: 'T1046', name: 'Network Service Discovery', tactic: 'Discovery' },
      { id: 'T1110', name: 'Brute Force', tactic: 'Credential Access' },
      { id: 'T1021.001', name: 'Remote Services: Remote Desktop Protocol', tactic: 'Lateral Movement' },
      { id: 'T1078', name: 'Valid Accounts', tactic: 'Persistence' },
    ],
  },
  {
    id: 'silent-persistence',
    title: 'Silent Persistence',
    story: 'With antivirus off or blind, a malicious download is not stopped. It adds itself to your startup programs and comes back after every restart.',
    impact: 'Long term spying, password theft or a hidden crypto miner.',
    requires: ['defender', 'startup'],
    checkIds: ['defender', 'startup'],
    steps: [
      { id: 'T1204', name: 'User Execution', tactic: 'Execution' },
      { id: 'T1562.001', name: 'Impair Defenses: Disable or Modify Tools', tactic: 'Defense Evasion' },
      { id: 'T1547.001', name: 'Boot or Logon Autostart Execution: Registry Run Keys / Startup Folder', tactic: 'Persistence' },
    ],
  },
  {
    id: 'instant-admin',
    title: 'Instant Admin Takeover',
    story: 'Malware that slips past weak antivirus gets full admin rights straight away, because User Account Control does not ask before elevating.',
    impact: 'The attacker can disable every protection and hide deeply in the system.',
    requires: ['uac', 'defender'],
    checkIds: ['defender', 'uac'],
    steps: [
      { id: 'T1204', name: 'User Execution', tactic: 'Execution' },
      { id: 'T1548.002', name: 'Abuse Elevation Control Mechanism: Bypass User Account Control', tactic: 'Privilege Escalation' },
      { id: 'T1562.001', name: 'Impair Defenses: Disable or Modify Tools', tactic: 'Defense Evasion' },
    ],
  },
  {
    id: 'stolen-laptop',
    title: 'Stolen Laptop Data Grab',
    story: 'A thief removes the unencrypted drive and reads it on another computer. Weak local passwords make any saved credentials even easier to crack offline.',
    impact: 'Every document, photo and saved browser password is exposed.',
    requires: ['bitlocker'],
    checkIds: ['bitlocker', 'accounts'],
    steps: [
      { id: 'T1005', name: 'Data from Local System', tactic: 'Collection' },
      { id: 'T1003', name: 'OS Credential Dumping', tactic: 'Credential Access' },
    ],
  },
  {
    id: 'unpatched-exploit',
    title: 'Known Exploit, Known Victim',
    story: 'A booby-trapped document or web page uses a flaw Microsoft already fixed. Your PC never installed the fix, so the exploit works and then climbs to admin.',
    impact: 'Code execution and full system control from a single click.',
    requires: ['updates'],
    checkIds: ['updates', 'uac'],
    steps: [
      { id: 'T1203', name: 'Exploitation for Client Execution', tactic: 'Execution' },
      { id: 'T1068', name: 'Exploitation for Privilege Escalation', tactic: 'Privilege Escalation' },
    ],
  },
];

/** every attack path rule, read-only. used by the website's coverage map and fix simulator. */
export const ATTACK_PATH_RULES: readonly PathRule[] = RULES;

/** returns every attack path whose required checks are all failing or warning. */
export function buildAttackPaths(findings: Finding[]): AttackPath[] {
  const weak = new Set(findings.filter((f) => f.status === 'fail' || f.status === 'warn').map((f) => f.checkId));
  return RULES.filter((r) => r.requires.every((id) => weak.has(id))).map(({ requires: _requires, ...path }) => ({
    ...path,
    checkIds: path.checkIds.filter((id) => weak.has(id)),
  }));
}
