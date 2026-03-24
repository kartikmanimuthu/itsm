import { describe, it, expect } from 'vitest';

type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

interface Approval {
  id: string;
  approverId: string;
  status: ApprovalStatus;
}

/**
 * Quorum-based approval: a change is approved when the number of APPROVED
 * votes meets or exceeds the quorum threshold.
 */
function checkQuorum(approvals: Approval[], quorum: number): 'approved' | 'rejected' | 'pending' {
  const approved = approvals.filter((a) => a.status === 'APPROVED').length;
  const rejected = approvals.filter((a) => a.status === 'REJECTED').length;
  if (approved >= quorum) return 'approved';
  // If enough people rejected that quorum can never be met
  const remaining = approvals.filter((a) => a.status === 'PENDING').length;
  if (approved + remaining < quorum) return 'rejected';
  if (rejected > 0 && remaining === 0) return 'rejected';
  return 'pending';
}

/**
 * Standard changes are auto-approved (no CAB review needed).
 */
function shouldAutoApprove(changeType: string): boolean {
  return changeType === 'STANDARD';
}

describe('Change approval — quorum logic', () => {
  it('approves when quorum is met', () => {
    const approvals: Approval[] = [
      { id: '1', approverId: 'u1', status: 'APPROVED' },
      { id: '2', approverId: 'u2', status: 'APPROVED' },
      { id: '3', approverId: 'u3', status: 'PENDING' },
    ];
    expect(checkQuorum(approvals, 2)).toBe('approved');
  });

  it('stays pending when quorum not yet met but still possible', () => {
    const approvals: Approval[] = [
      { id: '1', approverId: 'u1', status: 'APPROVED' },
      { id: '2', approverId: 'u2', status: 'PENDING' },
      { id: '3', approverId: 'u3', status: 'PENDING' },
    ];
    expect(checkQuorum(approvals, 2)).toBe('pending');
  });

  it('rejects when quorum can no longer be met', () => {
    const approvals: Approval[] = [
      { id: '1', approverId: 'u1', status: 'REJECTED' },
      { id: '2', approverId: 'u2', status: 'REJECTED' },
      { id: '3', approverId: 'u3', status: 'APPROVED' },
    ];
    expect(checkQuorum(approvals, 2)).toBe('rejected');
  });

  it('rejects when all votes are in and quorum not met', () => {
    const approvals: Approval[] = [
      { id: '1', approverId: 'u1', status: 'APPROVED' },
      { id: '2', approverId: 'u2', status: 'REJECTED' },
    ];
    expect(checkQuorum(approvals, 2)).toBe('rejected');
  });

  it('approves with quorum of 1', () => {
    const approvals: Approval[] = [
      { id: '1', approverId: 'u1', status: 'APPROVED' },
    ];
    expect(checkQuorum(approvals, 1)).toBe('approved');
  });

  it('handles empty approvals list as rejected (no one to approve)', () => {
    expect(checkQuorum([], 1)).toBe('rejected');
  });

  it('handles unanimous approval', () => {
    const approvals: Approval[] = [
      { id: '1', approverId: 'u1', status: 'APPROVED' },
      { id: '2', approverId: 'u2', status: 'APPROVED' },
      { id: '3', approverId: 'u3', status: 'APPROVED' },
    ];
    expect(checkQuorum(approvals, 3)).toBe('approved');
  });
});

describe('Change approval — auto-approve for standard changes', () => {
  it('auto-approves STANDARD changes', () => {
    expect(shouldAutoApprove('STANDARD')).toBe(true);
  });

  it('does not auto-approve NORMAL changes', () => {
    expect(shouldAutoApprove('NORMAL')).toBe(false);
  });

  it('does not auto-approve EMERGENCY changes', () => {
    expect(shouldAutoApprove('EMERGENCY')).toBe(false);
  });
});
