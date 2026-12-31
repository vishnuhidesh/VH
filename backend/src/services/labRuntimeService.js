import { AppError } from '../utils/errors.js';

/**
 * Lab Runtime Provisioning Interface.
 *
 * SECURITY BOUNDARY:
 * Never execute untrusted code, user commands, or Docker CLI calls directly
 * inside the primary Express API container. When disposable container labs are
 * enabled in a future milestone, this service will delegate over mTLS/signed
 * RPC to an isolated orchestrator worker on a segregated lab VLAN/host.
 */
export class LabRuntimeService {
  async getCapabilities() {
    return {
      containerProvisioningEnabled: false,
      mode: 'guided-tasks',
      message:
        'Task-based guided labs are active. Isolated disposable container provisioning is architected for a dedicated sandbox worker.'
    };
  }

  async requestSandboxSession({ labId, userId }) {
    throw new AppError(
      'Disposable container provisioning is not enabled on this deployment. Complete the guided tasks below.',
      501,
      { labId: String(labId), userId: String(userId) }
    );
  }
}

export const labRuntimeService = new LabRuntimeService();
