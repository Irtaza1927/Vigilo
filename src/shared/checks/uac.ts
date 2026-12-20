// check: is user account control on and set to prompt before admin actions?

import type { CheckDefinition, CheckResult, Evidence } from '../types';
import { num, probeData, probeError, show } from '../engine/read';

/** decides the uac status from raw probe output. */
function evaluate(raw: Parameters<CheckDefinition['evaluate']>[0]): CheckResult {
  const d = probeData(raw, 'uac');
  if (!d) {
    return { status: 'unknown', confidence: 'low', summary: 'Could not read User Account Control settings.', evidence: [{ source: 'Probe', key: 'Error', value: probeError(raw, 'uac') }] };
  }
  const lua = num(d.enableLua);
  const consent = num(d.consentPromptAdmin);
  const secure = num(d.secureDesktop);
  const evidence: Evidence[] = [
    { source: 'Registry Policies\\System', key: 'EnableLUA', value: show(d.enableLua) },
    { source: 'Registry Policies\\System', key: 'ConsentPromptBehaviorAdmin', value: show(d.consentPromptAdmin) },
    { source: 'Registry Policies\\System', key: 'PromptOnSecureDesktop', value: show(d.secureDesktop) },
  ];

  if (lua === 0) return { status: 'fail', severity: 'critical', confidence: 'high', summary: 'User Account Control is off. Every program runs with full admin power.', evidence };
  if (lua === null) return { status: 'unknown', confidence: 'low', summary: 'User Account Control state could not be verified.', evidence };
  if (consent === 0) return { status: 'fail', severity: 'high', confidence: 'high', summary: 'Admin actions are approved silently, with no prompt.', evidence };
  if (secure === 0) return { status: 'warn', severity: 'low', confidence: 'high', summary: 'UAC prompts do not use the secure desktop, so other programs could interfere with them.', evidence };
  return { status: 'pass', confidence: 'high', summary: 'User Account Control is on and prompts before admin actions.', evidence };
}

export const uacCheck: CheckDefinition = {
  id: 'uac',
  title: 'User Account Control',
  category: 'protection',
  severity: 'critical',
  probeIds: ['uac'],
  plain: 'UAC is the "Do you want to allow this app to make changes?" box. It stops a program from silently taking full control of your PC. Turning it off removes that last checkpoint.',
  technical: 'EnableLUA 0 disables Admin Approval Mode entirely. ConsentPromptBehaviorAdmin 0 elevates without prompting. PromptOnSecureDesktop 0 shows prompts on the interactive desktop, where other processes can spoof or interact with them.',
  remediation: {
    fix: "$k = 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\System'\nSet-ItemProperty -Path $k -Name EnableLUA -Value 1\nSet-ItemProperty -Path $k -Name ConsentPromptBehaviorAdmin -Value 5\nSet-ItemProperty -Path $k -Name PromptOnSecureDesktop -Value 1",
    rollback: "$k = 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\System'\nSet-ItemProperty -Path $k -Name ConsentPromptBehaviorAdmin -Value 0\nSet-ItemProperty -Path $k -Name PromptOnSecureDesktop -Value 0",
    mayBreak: 'You will see a confirmation prompt when apps need admin rights. Changing EnableLUA needs a restart.',
    needsAdmin: true,
  },
  references: ['CIS Microsoft Windows Benchmark: User Account Control settings', 'Microsoft Learn: User Account Control settings and configuration'],
  techniques: [{ id: 'T1548.002', name: 'Abuse Elevation Control Mechanism: Bypass User Account Control' }],
  kevCves: [],
  evaluate,
};
